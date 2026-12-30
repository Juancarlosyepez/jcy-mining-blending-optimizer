// Normal WebGPU negotiation, without forcing an unsafe or software adapter.
// Prefer discrete graphics; if the preference is unavailable, try the browser
// default and then low-power. The chosen adapter is used by the actual runtime.
const candidates=['high-performance',undefined,'low-power'];
export class GPUSelectionError extends Error {
  constructor(attempts){super('No compatible WebGPU adapter ('+attempts.join('; ')+')');this.code='GPU_ADAPTER_UNAVAILABLE';this.attempts=attempts}
}
export async function selectGPU(gpu,preferred='high-performance'){
  if(!gpu?.requestAdapter)throw new GPUSelectionError(['WebGPU unavailable']);
  const options=[...new Set([preferred,...candidates])],attempts=[];
  for(const preference of options){
    const label=preference??'default';
    try{
      const adapter=await gpu.requestAdapter(preference?{powerPreference:preference}:{});
      if(adapter)return {adapter,preference:label,attempts:[...attempts,label+': OK']};
      attempts.push(label+': no adapter');
    }catch(e){attempts.push(label+': '+String(e?.name||'error'))}
  }
  throw new GPUSelectionError(attempts);
}
// Reserve the exact adapter probed by the LLM executor for its first
// requestDevice. Adapters are not reused across independent engine reloads.
let reserved=null;
export async function reserveGPU(gpu=globalThis.navigator?.gpu){
  reserved=null;
  const result=await selectGPU(gpu);reserved={gpu,adapter:result.adapter};return result;
}
export function clearReservedGPU(){reserved=null}
export async function runtimeAdapter(gpu,preference){
  if(reserved?.gpu===gpu){const adapter=reserved.adapter;reserved=null;return adapter}
  return (await selectGPU(gpu,preference)).adapter;
}
export function gpuDescription(result){
  const i=result?.adapter?.info||{};
  return [i.description||[i.vendor,i.architecture].filter(Boolean).join(' ')||'WebGPU',result.preference,result.adapter.features.has('shader-f16')?'FP16':'FP32'].join(' · ');
}
export function gpuFailureKind(e){
  const m=String(e?.message??e);
  if(e?.code==='GPU_ADAPTER_UNAVAILABLE'||/no compatible webgpu adapter|unable to find a compatible gpu|webgpu.{0,24}(?:not available|unavailable)|no webgpu adapter/i.test(m))return 'gpu';
  if(/out of memory|out-of-memory|device lost|insufficient.{0,15}memory|failed to allocate|requested max(?:buffer|storage|compute)/i.test(m))return 'memory';
  return 'other';
}
