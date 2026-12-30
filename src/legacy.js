import {validate} from './engine.js';

// Recognize the historical layout by section labels and the actual repeated headers,
// not by a filename or by one arbitrarily selected header row.
const clean=x=>x==null?'':String(x).trim();
const key=x=>clean(x).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const real=x=>typeof x==='number'&&Number.isFinite(x);
const sections={'alta ley':'HG','media ley':'MG','baja ley':'LG'};
const headers={
  bench:['banco','cota banco'],project:['proyecto','proyecto disparado'],
  block:['block','bloque'],grade_gpt:['ley','ley au','au g t'],
  available_t:['tn existente','tonelaje existente','toneladas existentes'],
  accessible:['accesible','acceso','accesibilidad']
};
const access=v=>['si','yes','true','1','accesible','accessible'].includes(key(v))?true:['no','false','0','inaccesible','inaccessible','bloqueado'].includes(key(v))?false:null;
const projectCode=v=>/^\d+$/.test(clean(v))?clean(v).padStart(3,'0'):clean(v);
const columnName=i=>{let s='';for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
export function legacyInventory(rows,sheet='STOCKS_MINERAL'){
  const found=[];
  rows.slice(0,250).forEach((r,i)=>{
    const labels=r.map(key),marker=labels.findIndex(v=>Object.hasOwn(sections,v));
    if(marker<0)return;
    const g=sections[labels[marker]],blank=labels.findIndex((v,j)=>j>marker&&!v),boundary=blank<0?labels.length:blank;
    const map={};
    for(const [field,names] of Object.entries(headers)){
      const hits=labels.map((v,j)=>j>marker&&j<boundary&&names.includes(v)?j:-1).filter(j=>j>=0);
      if(hits.length===1)map[field]=hits[0];
    }
    if(Object.keys(map).length===Object.keys(headers).length)found.push({group:g,header:i,map});
  });
  // Only auto-use a complete, uniquely identified three-section inventory.
  if(found.length!==3||new Set(found.map(x=>x.group)).size!==3)return null;
  return extractSections(rows,sheet,found);
}
// Shared deterministic extraction: section coordinates and field mapping are supplied by the caller.
export function extractSections(rows,sheet,found){
  const out=[],excluded=[],errors=[],ends=[];
  const summaryAt=(r,map)=>[r[map.bench],r[map.project],r[map.block]].some(v=>/^(?:total|sub total|subtotal)(?: |$)/.test(key(v)));
  for(const [idx,sec] of found.entries()){
    const limit=found[idx+1]?.header??rows.length, map=sec.map;
    let end=sec.header+1;
    for(;end<limit;end++)if(summaryAt(rows[end],map))break;
    // Never include subsequent reports or aggregated balances as block records.
    if(end===limit){errors.push('No se encontró el cierre (Total) de '+sec.group+' / Missing section total: '+sec.group);continue}
    ends.push(end);
    sec.end=end;
    for(let i=sec.header+1;i<end;i++){
      const r=rows[i]||[],get=k=>r[map[k]];
      if(!Object.keys(map).some(k=>clean(get(k))))continue;
      const n=i+1,bench=get('bench'),p=projectCode(get('project')),block=clean(get('block')),grade=get('grade_gpt'),stock=get('available_t'),accessible=access(get('accessible'));
      const reasons=[];
      if(!real(stock)||stock<0)reasons.push('tonnage');
      if(!real(grade)||grade<0)reasons.push('grade');
      if(accessible===null)reasons.push('access');
      if(!/^-?\d+(?:\.\d+)?$/.test(clean(bench))||!p||!block)reasons.push('identity');
      const source=sheet+'!'+columnName(map.available_t)+n;
      if(reasons.length){excluded.push({row:n,group:sec.group,bench:clean(bench),project:p,block,accessible,source,reasons});continue}
      try{
        out.push(validate([{source,bench:String(Number(bench)),project:p,block,group:sec.group,available_t:stock,grade_gpt:grade,accessible,cost_per_t:0}])[0]);
      }catch(e){excluded.push({row:n,group:sec.group,bench:clean(bench),project:p,block,accessible,source,reasons:['identity']})}
    }
  }
  if(!out.length)errors.push('Sin fuentes válidas / No valid sources');
  if(out.length>2000)errors.push('Máximo 2000 / Maximum 2000');
  let targets=null;
  // Monthly/daily target cache is not an inventory source.
  const after=Math.max(...ends,0);
  for(let i=after;i<rows.length-2;i++){
    const j=rows[i].findIndex(v=>key(v)==='objetivo diario');
    if(j<0)continue;
    const T=rows[i+1]?.[j],G=rows[i+2]?.[j],ounces=rows[i+3]?.[j];
    if(real(T)&&T>0&&real(G)&&G>=0)targets={T,G,ounces:real(ounces)&&ounces>=0?ounces:null,tonnageCell:columnName(j)+(i+2),gradeCell:columnName(j)+(i+3)};
    break;
  }
  return {rows:out,excluded,errors,sections:found.map(s=>({group:s.group,header:s.header+1,end:s.end==null?null:s.end+1,stockColumn:columnName(s.map.available_t),gradeColumn:columnName(s.map.grade_gpt),accessColumn:columnName(s.map.accessible),mapping:{...s.map}})),targets,sheet};
}
