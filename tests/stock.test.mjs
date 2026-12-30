import test from 'node:test';
import assert from 'node:assert/strict';
import {seed,metrics,optimize} from '../src/engine.js';
import {filterStock,stockSummary,stockBreakdown,emptyStockFilters,stockOptions,stockPct} from '../src/stock.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
test('stock dashboard matches Streamlit baseline',()=>{
  const s=stockSummary(seed);
  assert.equal(s.tonnes,25300);assert.equal(s.accessible.tonnes,23500);assert.equal(s.blocked,1800);
  near(s.grade,17066/25300);near(s.accessible.grade,16634/23500);
  assert.equal(s.ounces.toFixed(2),'548.68');assert.equal(s.accessible.ounces.toFixed(2),'534.80');
  assert.equal(s.accessPct.toFixed(1),'92.9');near(stockPct(s.accessible.tonnes,10000),235);
});
test('bench and blast totals reconcile and preserve leading zeros',()=>{
  assert.deepEqual(stockBreakdown(seed,'bench').map(m=>[m.values[0],m.tonnes,m.blocked]),[['3408',11000,0],['3416',9300,0],['3424',3200,0],['3528',1800,1800]]);
  assert.deepEqual(stockBreakdown(seed,'project').map(m=>[m.values[0],m.tonnes,m.blocked]),[['003',9300,0],['001',5800,0],['002',5200,0],['004',5000,1800]]);
  assert.equal(stockBreakdown(seed,'front').length,5);
  for(const mode of ['front','bench','project','group']){const g=stockBreakdown(seed,mode);near(g.reduce((s,x)=>s+x.tonnes,0),metrics(seed).tonnes);near(g.reduce((s,x)=>s+x.ounces,0),metrics(seed).ounces)}
});
test('ore categories match reference',()=>{
  assert.deepEqual(stockBreakdown(seed,'group').map(x=>[x.values[0],x.tonnes,x.accessible.tonnes,x.blocked]),[['HG',5800,5800,0],['MG',9500,9500,0],['LG',10000,8200,1800]]);
});
test('combined filters do not mutate source or optimizer',()=>{
  let prior=JSON.stringify(seed),f={...emptyStockFilters(),bench:'3528',project:'004',group:'LG'},r=filterStock(seed,f),m=stockSummary(r);
  assert.equal(r.length,1);assert.equal(m.tonnes,1800);assert.equal(m.accessible.tonnes,0);assert.equal(m.accessible.grade,null);assert.equal(m.accessPct,0);
  assert.equal(JSON.stringify(seed),prior);assert.equal(optimize(seed,10000,.7).status,'optimal');
  assert.deepEqual(stockOptions(seed,'project'),['001','002','003','004']);
});
test('empty or zero stock has well-defined percentages',()=>{
  for(const r of [[],[{...seed[0],available_t:0}]]){const m=stockSummary(r);assert.equal(m.tonnes,0);assert.equal(m.grade,null);assert.equal(m.accessPct,0);assert.equal(m.blocked,0);assert.equal(stockPct(0,0),0)}
  assert.equal(filterStock(seed,{bench:'3528',group:'HG'}).length,0);
});
