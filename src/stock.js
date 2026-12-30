import {metrics,GROUPS} from './engine.js';

// Stock views are read-only aggregates of the original inventory, not of allocations.
export const emptyStockFilters=()=>({bench:'',project:'',group:''});
export const stockPct=(part,total)=>total>0?100*part/total:0;
export function filterStock(rows,filters={}) {
  return rows.filter(r=>['bench','project','group'].every(k=>!filters[k]||r[k]===filters[k]));
}
export function stockSummary(rows) {
  const total=metrics(rows), accessible=metrics(rows.filter(r=>r.accessible));
  return {
    ...total, accessible,
    blocked:Math.max(0,total.tonnes-accessible.tonnes),
    accessPct:stockPct(accessible.tonnes,total.tonnes)
  };
}
export function stockBreakdown(rows,mode='front') {
  if(!['front','bench','project','group'].includes(mode)) throw Error('Invalid stock grouping');
  const keys=mode==='front'?['bench','project']:[mode], buckets=new Map();
  for(const r of rows) {
    const values=keys.map(k=>r[k]), id=JSON.stringify(values);
    if(!buckets.has(id)) buckets.set(id,{values,rows:[]});
    buckets.get(id).rows.push(r);
  }
  return [...buckets.values()].map(({values,rows})=>({
    values, ...stockSummary(rows)
  })).sort((a,b)=> mode==='group'
    ?GROUPS.indexOf(a.values[0])-GROUPS.indexOf(b.values[0])
    :b.tonnes-a.tonnes||a.values.join('/').localeCompare(b.values.join('/'),undefined,{numeric:true}));
}
export function stockOptions(rows,k) {
  return k==='group'?GROUPS.filter(g=>rows.some(r=>r.group===g)):[...new Set(rows.map(r=>r[k]))].sort((a,b)=>k==='bench'?Number(b)-Number(a):a.localeCompare(b,undefined,{numeric:true}));
}
