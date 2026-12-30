import * as XLSX from 'xlsx';
import {validate,OZ} from './engine.js';
export const req=['bench','project','block','group','available_t','grade_gpt','accessible'],fields=[...req,'source','cost_per_t'];
export const labels={bench:['Banco','Bench'],project:['Proyecto','Blast project'],block:['Bloque','Block'],group:['Clase de mineral','Ore class'],available_t:['Tonelaje disponible','Available tonnes'],grade_gpt:['Ley Au','Au grade'],accessible:['Accesibilidad','Accessibility'],source:['Referencia (opcional)','Reference (optional)'],cost_per_t:['Costo/t (opcional)','Cost/t (optional)']};
const aliases={bench:'banco|nivel|cota|cota banco|banco cota|elevacion|bench|bench elevation|elevation|rl|level',project:'proyecto|proyecto disparado|disparo|blast|blast id|blast number|proyecto de voladura|id proyecto|blast project|project|shot id',block:'bloque|block|block id|poligono|polygon|block code|id bloque|id de bloque|block number',group:'tipo|mineral|tipo mineral|tipo de mineral|grupo|clase|ore type|ore classification|ore class|material|group|ore group|clasificacion|clase mineral',available_t:'tonelaje disponible|tn existente|tn disponibles|tn disponible|tonelaje existente|toneladas existentes|tonelaje remanente|disponible|saldo|saldo disponible|toneladas disponibles|tonelaje seco|stock disponible|stock actual|tonelaje|stock|toneladas|tonnes|tons|tn|tns|available tonnes|available|dry tonnes|dry tons|remaining tonnes|available tonnage|tonnage|masa|peso|tm|tms|quantity|t|kt|kg|dmt',grade_gpt:'ley|ley au|au|au ley|oro|au grade|gold grade|grade|ley de oro|gold|ley oro|g t|gpt|ppb|ppm|oz t',accessible:'accesibilidad|accesible|acceso|accessible|accessibility|access|disponibilidad operativa',source:'source|fuente|referencia|ref|id|source id|reference',cost_per_t:'costo t|cost t|costo por tonelada|cost per tonne|cost per t|costo|cost'};
const clean=v=>v==null?'':String(v).trim(),token=v=>clean(v).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function identify(h){let n=token(h);if(!n)return null;for(let [k,a] of Object.entries(aliases))if(a.split('|').includes(n)||token(k)===n)return k;let bare=n.replace(/ (m s n m|msnm|m asl|m|kt|kg|t|tm|tms|dmt|ppm|ppb|gpt|g t|gr t|gr tm|g tm|mg kg|oz t|usd t|tonnes|toneladas)$/,'');return bare!==n?identify(bare):null}
export function suggest(headers){let m={};for(let k of fields){let a=headers.map((v,i)=>identify(v)===k?i:-1).filter(i=>i>=0);if(a.length===1)m[k]=a[0]}return m}
export function units(h,mass){let n=token(h);if(mass&&/\b(tmh|wet|st|short|humedo|humedas|mt)\b/.test(n))return '';let u=mass?{kt:'kt',kg:'kg',t:'t',tm:'t',tms:'t',dmt:'t',tn:'t',tns:'t',tonnes:'t',toneladas:'t'}:{'mg kg':'mg/kg',ppm:'ppm',ppb:'ppb','oz t':'oz/t',gpt:'g/t','g t':'g/t','g tm':'g/t','gr t':'g/t'};for(let [k,v] of Object.entries(u))if(n===k||n.endsWith(' '+k)||mass&&['tn','tns'].includes(k)&&n.startsWith(k+' '))return v;return ''}
export function detect(rows){let best=-1,idx=0;rows.slice(0,50).forEach((r,i)=>{let x=Object.keys(suggest(r)).length*100+r.filter(v=>typeof v==='string'&&v.trim()&&!/^\d/.test(v)).length;if(x>best){best=x;idx=i}});return idx}
export function hasUnits(rows,i){let a=(rows[i+1]||[]).filter(x=>clean(x)).map(token);return a.length>=2&&a.every(x=>['m','msnm','m s n m','m asl','t','tm','tms','dmt','kg','kt','g t','gpt','ppm','ppb','mg kg','oz t','usd t'].includes(x))}
export function makeTable(rows,i,u){return{headers:(rows[i]||[]).map((v,j)=>(clean(v)||'Col '+(j+1))+(u&&clean(rows[i+1]?.[j])?' ('+clean(rows[i+1][j])+')':'')),body:rows.slice(i+1+Number(u)),offset:i+2+Number(u)}}
function parseCSV(raw,d){let rows=[],row=[],w='',q=false;for(let i=0;i<raw.length;i++){let c=raw[i];if(c==='"'){if(q&&raw[i+1]==='"'){w+='"';i++}else q=!q}else if(!q&&c===d){row.push(w);w=''}else if(!q&&(c==='\n'||c==='\r')){if(c==='\r'&&raw[i+1]==='\n')i++;row.push(w);rows.push(row);row=[];w=''}else w+=c}if(q)throw Error('CSV: comillas sin cerrar');if(w||row.length){row.push(w);rows.push(row)}return rows}
function cap(rows){if(rows.length>2100||rows.some(r=>r.length>100))throw Error('Máximo / Maximum 2100 × 100');return rows}
function zipGuard(ab){let v=new DataView(ab),e=-1;for(let i=ab.byteLength-22;i>=Math.max(0,ab.byteLength-65557);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break}if(e<0)throw Error('Excel ZIP inválido');let n=v.getUint16(e+10,true),p=v.getUint32(e+16,true),total=0;if(n>1500)throw Error('Exceso de entradas ZIP');for(let i=0;i<n;i++){if(p+46>ab.byteLength||v.getUint32(p,true)!==0x02014b50)throw Error('ZIP inválido');total+=v.getUint32(p+24,true);p+=46+v.getUint16(p+28,true)+v.getUint16(p+30,true)+v.getUint16(p+32,true);if(total>65e6)throw Error('Excel excede 65 MB descomprimidos')}}
export async function readFile(file){let excel=/\.xls[xm]$/i.test(file.name);if(!file.size||file.size>(excel?20e6:2e6))throw Error('Tamaño inválido / Invalid size');let ab=await file.arrayBuffer();if(excel){zipGuard(ab);let w=XLSX.read(ab,{type:'array',cellFormula:false,cellNF:true,cellHTML:false,sheetRows:2101});return{names:w.SheetNames,read:name=>{let s=w.Sheets[name],a=XLSX.utils.decode_range(s['!ref']||'A1:A1');if(a.e.r>2099||a.e.c>99)throw Error('Máximo 2100 × 100');let rows=[];for(let r=0;r<=a.e.r;r++){let row=[];for(let c=0;c<=a.e.c;c++){let x=s[XLSX.utils.encode_cell({r,c})];row.push(!x||x.t==='e'?'':x.t==='n'&&/^0{2,12}$/.test(x.z||'')?String(x.v).padStart(x.z.length,'0'):x.v)}rows.push(row)}return rows}}}if(!/\.csv$/i.test(file.name))throw Error('XLSX, XLSM, CSV');let raw;try{raw=new TextDecoder('utf-8',{fatal:true}).decode(ab)}catch{raw=new TextDecoder('windows-1252').decode(ab)}raw=raw.replace(/^\ufeff/,'');let a=[',',';','\t','|'].map(d=>{try{let r=parseCSV(raw,d),i=detect(r);return{r,score:Object.keys(suggest(r[i]||[])).length*100+(r[i]?.length||0)}}catch{return{r:[],score:-1}}}).sort((x,y)=>y.score-x.score);return{names:['CSV'],read:()=>cap(a[0].r)}}
export function validateMapping(m,h){let out={},seen=new Set();for(let k of fields){let v=m?.[k];if(Number.isInteger(v)&&v>=0&&v<h.length&&!seen.has(v)){out[k]=v;seen.add(v)}}return out}
const number=(v,d)=>typeof v==='number'?v:new RegExp('^[+-]?\\d+(?:'+(d===','?',':'\\.')+'\\d+)?$').test(clean(v))?Number(clean(v).replace(',','.')):NaN;
export function normalize(table,mapping,o){let m=validateMapping(mapping,table.headers),rows=[],errors=[];if(req.some(k=>m[k]===undefined)||!o.mass||!o.grade)return{rows,errors:['Completa los campos y unidades / Complete fields and units']};let mass={t:1,kt:1000,kg:.001}[o.mass],grade={'g/t':1,ppm:1,'mg/kg':1,ppb:.001,'oz/t':OZ}[o.grade],seen=new Set();
table.body.forEach((r,i)=>{if(!r.some(v=>clean(v)))return;let n=table.offset+i,get=k=>r[m[k]],g=({hg:'HG',alta:'HG','alta ley':'HG','high grade':'HG',mg:'MG',media:'MG','media ley':'MG','medium grade':'MG',lg:'LG',baja:'LG','baja ley':'LG','low grade':'LG'})[token(get('group'))],f=token(get('accessible')),b=number(get('bench'),o.decimal);
let v={bench:Number.isFinite(b)?String(b):'',project:clean(get('project')),block:clean(get('block')),group:g,available_t:number(get('available_t'),o.decimal)*mass,grade_gpt:number(get('grade_gpt'),o.decimal)*grade,accessible:['si','yes','true','1','accesible','accessible','habilitado','y','s'].includes(f)?true:['no','false','0','inaccesible','inaccessible','bloqueado','n'].includes(f)?false:null,source:m.source===undefined?'OC-R'+n:clean(get('source')),cost_per_t:m.cost_per_t===undefined?0:number(get('cost_per_t'),o.decimal)};
try{let [d]=validate([v]);if(seen.has(d.source))throw Error('ID duplicado');seen.add(d.source);rows.push(d)}catch(e){errors.push('Fila / Row '+n+': '+e.message)}});if(!rows.length&&!errors.length)errors.push('Sin registros / No records');if(rows.length>2000)errors.push('Máximo 2000');return{rows,errors}}

// This fallback uses local rules and column values, NOT a language-model inference.
// It never changes a previously mapped field and never calculates stock from extracted tonnes.
export function profileColumns(table){
  return table.headers.map((_,i)=>{
    const vals=table.body.slice(0,150).map(r=>r[i]).filter(v=>clean(v));
    if(!vals.length)return 'empty';
    if(vals.every(v=>['hg','mg','lg','alta','media','baja','alta ley','media ley','baja ley','high grade','medium grade','low grade'].includes(token(v))))return 'ore classes';
    if(vals.every(v=>['si','no','yes','true','false','1','0','accesible','inaccesible','accessible','inaccessible','bloqueado','habilitado','y','n','s'].includes(token(v))))return 'access flags';
    if(vals.every(v=>typeof v==='number'&&Number.isFinite(v)||/^[+-]?\d+(?:[.,]\d+)?$/.test(clean(v))))return 'numeric';
    if(vals.every(v=>/^[A-Z0-9_-]{1,15}$/i.test(clean(v))))return 'short codes';
    return 'text';
  });
}
export function inferWithRules(table,prior={}){
  const profiles=profileColumns(table),m=validateMapping(prior,table.headers),exact=suggest(table.headers);
  for(const k of fields)if(m[k]===undefined&&exact[k]!==undefined&&!Object.values(m).includes(exact[k]))m[k]=exact[k];
  const tests={
    bench:(n,p)=>p==='numeric'&&/\b(bench|banco|rl|elevation|cota|nivel|horizon)\b/.test(n),
    project:(n,p)=>['numeric','short codes','text'].includes(p)&&/\b(project|proyecto|blast|shot|disparo|voladura)\b/.test(n)&&!/\b(tonnage|toneladas|stock|min|ley|grade)\b/.test(n),
    block:(n,p)=>['numeric','short codes','text'].includes(p)&&/\b(block|bloque|parcel|polygon|poligono)\b/.test(n),
    group:(n,p)=>p==='ore classes',
    accessible:(n,p)=>p==='access flags'&&/\b(access|accesible|acceso|accessible|release|released|habilitado|disponibilidad)\b/.test(n),
    available_t:(n,p)=>p==='numeric'&&!/\b(initial|original|extraido|extracted|planned|plan|gc|wet|humedo|total|oz)\b/.test(n)&&/\b(existente|remaining|unmoved|remanente|available|disponible|stock|saldo)\b/.test(n)&&!!units(n,true),
    grade_gpt:(n,p)=>p==='numeric'&&!/\b(oz|onzas|ounces|contained)\b/.test(n)&&/\b(au|oro|gold|ley|assay|grade)\b/.test(n)&&!!units(n,false),
    source:(n,p)=>['numeric','short codes','text'].includes(p)&&/\b(ref|reference|referencia|record|source|fuente)\b/.test(n),
    cost_per_t:(n,p)=>p==='numeric'&&/\b(cost|costo)\b/.test(n)&&/\b(unit|tonne|tonelada|t)\b/.test(n)
  };
  for(const k of fields){
    if(m[k]!==undefined)continue;
    const hits=table.headers.map((v,i)=>!Object.values(m).includes(i)&&tests[k]?.(token(v),profiles[i])?i:-1).filter(i=>i>=0);
    if(hits.length===1)m[k]=hits[0];
  }
  return m;
}
