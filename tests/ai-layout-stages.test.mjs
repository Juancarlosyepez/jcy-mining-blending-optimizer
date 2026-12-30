import test from 'node:test';
import assert from 'node:assert/strict';
import {recognizeLayout} from '../src/ai-layout-stages.js';
import {layoutContext,interpretLayout} from '../src/ai-layout.js';
import {seed,metrics} from '../src/engine.js';
import {legacyInventory} from '../src/legacy.js';

// The same synthetic structure available to visitors. These tests simulate the
// inference response; they do not claim that Qwen has executed on a GPU.
function synthetic(){
  const rows=[['SYNTHETIC MULTI-SECTION INVENTORY'],['Example: remaining dry stock'],[]];
  for(const [g,label] of [['HG','HIGH GRADE'],['MG','MEDIUM GRADE'],['LG','LOW GRADE']]){
    rows.push(['','',label,'RL horizon','Shot campaign','Parcel tag','Gold assay (g/t)','Initial tonnes (t)','Already moved (t)','Remaining stock (t)','Released for loading','Contained ounces']);
    for(const r of seed.filter(x=>x.group===g))rows.push(['','','',r.bench,r.project,r.block,r.grade_gpt,r.available_t+300,300,r.available_t,r.accessible?'yes':'no',0]);
    rows.push(['','','','','Total'],[]);
  }
  return rows.map(r=>r.map(String));
}
const expected={accessible:'K',grade_gpt:'G',available_t:'J',bench:'D',project:'E',block:'F'};
const group=c=>Object.values(c.columns).some(x=>x.startsWith('HIGH GRADE'))?'HG':Object.values(c.columns).some(x=>x.startsWith('MEDIUM GRADE'))?'MG':Object.values(c.columns).some(x=>x.startsWith('LOW GRADE'))?'LG':'IGNORE';
const answer=(c,question)=>question.startsWith('section:')?group(c.find(x=>x.row===Number(question.split(':')[1]))):expected[question];

test('staged LLM contract: every section and field is queried and reconciles actual demo stock',async()=>{
  const r=synthetic(),c=layoutContext(r),queries=[],stages=[];
  const result=await recognizeLayout(c,async q=>{
    queries.push(q.question);const choice=answer(c,q.question);
    assert.ok(q.schema.properties.choice.enum.includes(choice));
    assert.equal(q.schema.properties.choice.type,'string');
    assert.ok(!q.schema.properties.choice.enum.includes(null));
    return {choice};
  },{progress:s=>stages.push(s)});
  assert.equal(c.length,3);assert.equal(queries.length,9);assert.equal(stages.at(-1).step,9);
  assert.deepEqual(result.mapping,expected);
  assert.deepEqual(result.sections.map(s=>s.group),['HG','MG','LG']);
  const v=interpretLayout(result,r,'CSV',c);assert.equal(v.rows.length,7);
  assert.equal(metrics(v.rows).tonnes,25300);
  assert.equal(metrics(v.rows.filter(x=>x.accessible)).tonnes,23500);
});

test('reject invalid model picks, retry only that field, and never fill from rules',async()=>{
  const c=layoutContext(synthetic()),calls=[];
  const result=await recognizeLayout(c,async q=>{
    calls.push([q.question,q.attempt]);
    if(q.question==='bench'&&q.attempt===0)return {choice:'E'};
    if(q.question==='bench'&&q.attempt===1){assert.match(q.prompt,/Previous answer was rejected/);return {choice:'NONE'}}
    return {choice:answer(c,q.question)};
  });
  assert.equal(result.mapping.bench,'D');
  assert.equal(calls.filter(([f])=>f==='bench').length,3);
  assert.equal(calls.filter(([f])=>f==='block').length,1);
  await assert.rejects(()=>recognizeLayout(c,async q=>({choice:q.question==='bench'?'NONE':answer(c,q.question)})),/Bench \/ Banco/);
});

test('duplicate columns cannot leak into extraction and explicit ore class is verified',async()=>{
  const c=layoutContext(synthetic());
  await assert.rejects(()=>recognizeLayout(c,async q=>({choice:q.question==='project'?'D':answer(c,q.question)})),/Project \/ Proyecto/);
  await assert.rejects(()=>recognizeLayout(c,async q=>({choice:q.question.startsWith('section:')?'HG':answer(c,q.question)})),/Sección/);
});

test('historical-like independently verified mapping, report ignored',async()=>{
  const r=[];
  const groups=['ALTA LEY','MEDIA LEY','BAJA LEY'];
  for(const [i,g] of groups.entries()){
    r.push(['',g,'FECHA','Banco','Proyecto','Block','ley','Tn GC','Tn extraido','Tn Existente','Accesible','Oz'],['','',20,3408-i*8,'001','A',1.2,999,100,100,'SI',0],['','','','Total'],[]);
  }
  r.push(['','','Block','Banco','Proyecto','Min','LEY','OZ','Block'],['','','X',3408,1,100,.5,2,'X']);
  const ref=legacyInventory(r);assert.ok(ref);
  const c=layoutContext(r);assert.equal(c.length,4);
  const result=await recognizeLayout(c,async q=>{
    if(!q.question.startsWith('section:'))return {choice:expected[q.question]};
    const item=c.find(x=>x.row===Number(q.question.split(':')[1]));
    const g=groups.findIndex(g=>Object.values(item.columns).some(x=>x.startsWith(g)));
    return {choice:['HG','MG','LG'][g]||'IGNORE'};
  });
  const v=interpretLayout(result,r,'STOCKS_MINERAL',c,ref);
  assert.deepEqual(v.rows,ref.rows);assert.deepEqual(v.excluded,ref.excluded);
});
