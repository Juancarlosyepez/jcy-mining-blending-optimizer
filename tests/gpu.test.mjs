import test from 'node:test';
import assert from 'node:assert/strict';
import {selectGPU,reserveGPU,runtimeAdapter,clearReservedGPU,gpuFailureKind,gpuDescription} from '../src/gpu-selection.js';
const adapter=(fp16=true)=>({features:new Set(fp16?['shader-f16']:[]),info:{vendor:'test vendor',architecture:'test architecture'}});
test('high-performance unavailable: negotiate default adapter without lowering model size',async()=>{
  const calls=[],ok=adapter();
  const gpu={requestAdapter:async opts=>{calls.push(opts);return opts.powerPreference==='high-performance'?null:ok}};
  const selected=await selectGPU(gpu);
  assert.deepEqual(calls,[{powerPreference:'high-performance'},{}]);
  assert.equal(selected.adapter,ok);assert.equal(selected.preference,'default');
  assert.match(gpuDescription(selected),/default · FP16/);
});
test('try low power if preferred and default adapters fail',async()=>{
  const calls=[],ok=adapter(false);const gpu={requestAdapter:async opts=>{calls.push(opts);if(opts.powerPreference==='high-performance')throw new TypeError('unsupported');return opts.powerPreference==='low-power'?ok:null}};
  let found=await selectGPU(gpu);
  assert.equal(found.adapter,ok);assert.equal(found.preference,'low-power');assert.match(gpuDescription(found),/FP32/);assert.equal(calls.length,3);
});
test('WebLLM runtime consumes the exact selected adapter, then negotiates a fresh one',async()=>{
  let calls=0;const a=adapter(),b=adapter(false);
  const gpu={requestAdapter:async()=>++calls===1?a:b};
  clearReservedGPU();assert.equal((await reserveGPU(gpu)).adapter,a);
  assert.equal(await runtimeAdapter(gpu,'high-performance'),a);assert.equal(calls,1);
  assert.equal(await runtimeAdapter(gpu,'high-performance'),b);assert.equal(calls,2);
});
test('diagnostic distinguishes unavailable adapter from memory and unrelated errors',async()=>{
  const gpu={requestAdapter:async()=>null};
  await assert.rejects(selectGPU(gpu),e=>e.code==='GPU_ADAPTER_UNAVAILABLE'&&gpuFailureKind(e)==='gpu'&&e.attempts.length===3);
  await assert.rejects(selectGPU(null),e=>gpuFailureKind(e)==='gpu');
  assert.equal(gpuFailureKind(Error("Unable to find a compatible GPU. This issue might be because your computer doesn't have a GPU")),'gpu');
  assert.equal(gpuFailureKind(Error('GPU out of memory')),'memory');
  assert.equal(gpuFailureKind(Error('Quota exceeded')),'other');
});
