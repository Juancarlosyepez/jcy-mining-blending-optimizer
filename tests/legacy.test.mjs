import test from 'node:test';import assert from 'node:assert/strict';
import {legacyInventory} from '../src/legacy.js';import {metrics,optimize} from '../src/engine.js';
import {inferWithRules,normalize,units,profileColumns} from '../src/importer.js';
import {AI_MODELS,isQuotaError,resetJCYModelCache} from '../src/ai-config.js';
// Synthetic structural fixture; no original workbook values or confidential data in source.
function fixture(){
  const rows=[[],['STOCK TEST'],[],[]];
  const header=g=>['','',g,'FECHA','Banco','Proyecto','Block','ley','Tn GC','Tn extraido','Tn Existente','Accesible','Oz','Observ.','','','PROY','MIN','LEY_AU','ONZ','','BANCO','MIN'];
  const rec=(bench,p,block,g,t,a)=>['','','',2020,bench,p,block,g,999999,100,t,a,0,'',0,'','99',999999];
  rows.push(header('ALTA LEY'),rec(1200,7,'A',1.4,400,'SI'),rec(1200,8,'B',1.2,'','SI'),['','','','','','','Total','','','',400],['','','','','','Sub Total Accesible','','','',400],[],header('MEDIA LEY'),rec(1190,'008','C',.6,1000,'SI'),rec(1190,'008','D',.7,50,'NO'),['','','','','','','Total'],[],header('BAJA LEY'),rec(1180,'009','E',.2,800,'SI'),rec(1180,'009','F',.1,-5,'SI'),rec(1180,'009','G',.1,0,'NO'),['','','','','TOTAL'],[],['','','Objetivo Diario'],['','',1500],['','',.6],['','',28.93],header('REPORT'),rec(1200,99,'Z',2,999999,'SI'));
  return rows;
}
test('historical sections, true remaining stock, cached targets, repeated aggregate columns',()=>{
  const v=legacyInventory(fixture());assert.ok(v);assert.deepEqual(v.sections.map(x=>[x.group,x.stockColumn]),[['HG','K'],['MG','K'],['LG','K']]);
  assert.equal(v.rows.length,5);assert.equal(v.excluded.length,2);assert.equal(v.excluded[0].reasons[0],'tonnage');
  assert.equal(v.rows[0].project,'007');assert.equal(v.rows[0].source,'STOCKS_MINERAL!K6');assert.equal(v.rows.at(-1).available_t,0);
  assert.equal(metrics(v.rows).tonnes,2250);assert.equal(metrics(v.rows.filter(r=>r.accessible)).tonnes,2200);
  assert.equal(v.targets.T,1500);assert.equal(v.targets.G,.6);assert.equal(optimize(v.rows,1500,.6).status,'optimal');
  assert.deepEqual(v.errors,[]);
});
test('legacy recognition does not silently admit partial or unterminated sections',()=>{
  assert.equal(legacyInventory(fixture().slice(0,11)),null);
  const r=fixture();r[17]=[]; // remove closing total? identify actual total by index
  const bad=fixture();const end=bad.findIndex(row=>row[4]==='TOTAL');bad[end]=[];
  assert.ok(legacyInventory(bad).errors.length);
});
test('legacy excludes unknown access and accepts cached zero stock',()=>{
  let r=fixture();r[5][11]='?';let v=legacyInventory(r);assert.equal(v.excluded.length,3);assert.ok(v.excluded[0].reasons.includes('access'));assert.ok(v.rows.some(x=>x.available_t===0));
});
test('no-download recognition from unknown headers and local values preserves leading zeroes',()=>{
  const table={headers:['RL horizon','Shot campaign','Parcel tag','Feed category','Unmoved dry mass (t)','Assay Au (ppm)','Released for loading','Record tag','Haul unit cost'],body:[[1200,'007','A','HG',100,1.5,'yes','SRC-1',2],[1190,'009','B','LG',300,.2,'no','SRC-2',3]],offset:2};
  let m=inferWithRules(table);assert.deepEqual(m,{bench:0,project:1,block:2,group:3,available_t:4,grade_gpt:5,accessible:6,source:7,cost_per_t:8});
  assert.deepEqual(normalize(table,m,{mass:units(table.headers[4],true),grade:units(table.headers[5],false),decimal:'.'}).errors,[]);
  assert.equal(profileColumns(table)[3],'ore classes');
  assert.equal(inferWithRules(table,{project:2}).project,2);
});
test('local rules do not infer initial, extracted or wet tonnes as available',()=>{
  const table={headers:['Initial stock (t)','Extracted tonnes (t)','Wet stock (tmh)','Assay Au (ppm)'],body:[[300,200,400,.5]],offset:2};
  assert.equal(inferWithRules(table).available_t,undefined);
});
test('model cache repair is limited to Qwen downloads',async()=>{
  const removed=[];let reqs=[{url:'https://huggingface.co/mlc-ai/Qwen2.5-1.5B-Instruct-q4f16_1-MLC/resolve/main/params_shard_0.bin'},{url:'https://huggingface.co/mlc-ai/OtherModel/weights.bin'},{url:'https://raw.githubusercontent.com/mlc-ai/Qwen2-0.5B-Instruct-q4f32_1_cs1k-webgpu.wasm'},{url:'https://site.example/stock.json'}];
  const fake={open:async scope=>({keys:async()=>scope==='webllm/model'?reqs:[],delete:async r=>{removed.push(r.url);return true}})};
  assert.equal(await resetJCYModelCache(fake),2);assert.ok(removed.every(x=>x.includes('Qwen2')));assert.ok(isQuotaError('Quota exceeded.'));assert.ok(!isQuotaError('No WebGPU adapter found'));
  assert.match(AI_MODELS.fp16,/0\.5B/);assert.match(AI_MODELS.fp32,/q4f32/);
});
