import test from 'node:test';
import assert from 'node:assert/strict';
import {recognizeLayout,parseOption} from '../src/ai-layout-stages.js';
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
const reply=(q,choice)=>String(q.options.indexOf(choice)+1);

test('literal section labels and real field queries reconcile demo stock',async()=>{
  const r=synthetic(),c=layoutContext(r),queries=[],stages=[],trace=[];
  const result=await recognizeLayout(c,async q=>{
    queries.push(q.question);
    assert.ok(q.options.includes(expected[q.question]));
    assert.match(q.prompt,/option number only/i);
    return reply(q,expected[q.question]);
  },{progress:s=>stages.push(s),onDecision:d=>trace.push(d)});
  assert.equal(c.length,3);assert.equal(queries.length,6);assert.equal(stages.at(-1).step,9);
  assert.equal(trace.filter(t=>t.method==='literal').length,3);
  assert.equal(trace.filter(t=>t.method==='llm'&&t.accepted).length,6);
  assert.deepEqual(result.mapping,expected);
  assert.deepEqual(result.sections.map(s=>s.group),['HG','MG','LG']);
  const v=interpretLayout(result,r,'CSV',c);assert.equal(v.rows.length,7);
  assert.equal(metrics(v.rows).tonnes,25300);
  assert.equal(metrics(v.rows.filter(x=>x.accessible)).tonnes,23500);
});

test('reject wrong model picks and retry same field without filling from rules',async()=>{
  const c=layoutContext(synthetic()),calls=[],trace=[];
  const result=await recognizeLayout(c,async q=>{
    calls.push([q.question,q.attempt]);
    if(q.question==='bench'&&q.attempt===0)return reply(q,'E');
    if(q.question==='bench'&&q.attempt===1){
      assert.match(q.prompt,/Previous answer was rejected/);
      assert.ok(!q.options.includes('E'));
      return reply(q,'NONE');
    }
    return reply(q,expected[q.question]);
  },{onDecision:d=>trace.push(d)});
  assert.equal(result.mapping.bench,'D');
  assert.equal(calls.filter(([f])=>f==='bench').length,3);
  assert.equal(calls.filter(([f])=>f==='block').length,1);
  assert.equal(trace.filter(d=>d.question==='bench'&&!d.accepted).length,2);
  await assert.rejects(()=>recognizeLayout(c,async q=>reply(q,q.question==='bench'?'NONE':expected[q.question])),/Bench \/ Banco/);
});

test('plain text option parsing rejects unrelated numbers and invalid choices',()=>{
  assert.equal(parseOption('2',5),1);
  assert.equal(parseOption('Answer: 2',5),1);
  assert.equal(parseOption('2. Column K',5),1);
  assert.equal(parseOption('3.',5),2);
  for(const raw of ['The stock is 3408','7','0','2 or 3','', 'IGNORE', '{"choice":"2"}']){
    assert.equal(parseOption(raw,5),-1,raw);
  }
});

test('duplicate explicit sections and duplicate field choices are rejected',async()=>{
  const r=synthetic(),c=layoutContext(r);
  await assert.rejects(()=>recognizeLayout(c,async q=>reply(q,q.question==='project'?'D':expected[q.question])),/Project \/ Proyecto/);
  const duplicate=[...c,{...c[0],row:999}];
  await assert.rejects(()=>recognizeLayout(duplicate,async q=>reply(q,expected[q.question])),/Etiqueta de mineral repetida/);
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
  const trace=[];
  const result=await recognizeLayout(c,async q=>reply(q,expected[q.question]),{onDecision:d=>trace.push(d)});
  assert.equal(trace.filter(d=>d.method==='structure'&&d.choice==='IGNORE').length,1);
  const v=interpretLayout(result,r,'STOCKS_MINERAL',c,ref);
  assert.deepEqual(v.rows,ref.rows);assert.deepEqual(v.excluded,ref.excluded);
});

test('ambiguous section and unfamiliar field labels require model choices',async()=>{
  const r=synthetic();
  for(const row of r){
    if(row[2]==='HIGH GRADE')row[2]='Premium ore';
    if(row[2]==='MEDIUM GRADE')row[2]='Intermediate ore';
    if(row[2]==='LOW GRADE')row[2]='Lean ore';
    if(row[3]==='RL horizon')row[3]='Vertical mining level';
    if(row[4]==='Shot campaign')row[4]='Blast event identifier';
  }
  const c=layoutContext(r),trace=[];
  const groupNames=['HG','MG','LG'];
  const result=await recognizeLayout(c,async q=>{
    if(q.question.startsWith('section:')){
      const index=c.findIndex(x=>x.row===Number(q.question.split(':')[1]));
      return reply(q,groupNames[index]);
    }
    return reply(q,expected[q.question]);
  },{onDecision:d=>trace.push(d)});
  assert.equal(trace.filter(d=>d.method==='llm'&&d.accepted).length,9);
  assert.equal(metrics(interpretLayout(result,r,'CSV',c).rows).tonnes,25300);
});
