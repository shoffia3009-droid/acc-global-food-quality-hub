import fs from 'node:fs';import assert from 'node:assert/strict';
import {parseRg001Sheet,summarizeRg001,importRg001,importReportCsv,RG001_PERCENT_CELLS,analysisId,sheetSlug,sameAnalysis} from '../reception-analytics.js';
const fixture=JSON.parse(fs.readFileSync(new URL('./rg001-fixture.json',import.meta.url)));
const xlsx={utils:{sheet_to_json:s=>s.rows},SSF:{parse_date_code:n=>{const d=new Date(Date.UTC(1899,11,30)+n*86400000);return {y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate()}}}};
// El fixture conserva solo valores. Se le agrega el formato real de las celdas de porcentaje: en el libro
// RG-CL-001 de la planta (assets/reception-templates/TEMPLATE_RG-CL-001.xlsx, 60 hojas, leído con SheetJS
// 0.18.5 el 23-10-2026) TODAS las celdas numéricas de porcentaje tienen formato «0.0%».
const ref=a=>{const c=a.charCodeAt(0)-64,r=Number(a.slice(1));return [r,c]};
function withFormats(s,fmt='0.0%'){const sheet={rows:s.rows};for(const a of Object.values(RG001_PERCENT_CELLS)){const [r,c]=ref(a);const v=s.rows[r-1]?.[c-1];if(typeof v==='number')sheet[a]={t:'n',v,z:fmt}}return sheet}
const parsed=fixture.map(s=>({name:s.name,...parseRg001Sheet(withFormats(s),xlsx)}));const valid=parsed.filter(s=>s.valid);
assert(valid.length>40,'Se deben detectar decenas de hojas de recepción');
const lot=valid.find(s=>s.data.lote==='2283');assert(lot,'Debe existir lote 2283');
assert.equal(lot.data.fecha,'2026-04-22');assert.equal(lot.data.variedad.toUpperCase(),'SERR');
assert(Math.abs(lot.data.presentacion.mariposas-64.285714)<.001);
assert(Math.abs(lot.data.color.extraLight-19.642857)<.001);
assert(Math.abs(lot.data.rendimiento-56)<.001);
assert.deepEqual(lot.data.alertas,[],'Lote 2283 sin alertas de formato');
const sum=summarizeRg001(valid.map(s=>s.data));assert(sum.metrics.mariposas.n>40);
assert.notEqual(sum.metrics.mariposas.value,sum.metrics.extraLight.value,'Presentación y color no se mezclan');

// --- Porcentajes: 1 % nunca se confunde con 100 % ---
const base=fixture.find(s=>s.name.includes('2283'));
const clone=()=>JSON.parse(JSON.stringify(base));
const put=(s,a,v)=>{const [r,c]=ref(a);s.rows[r-1][c-1]=v};
{ // Formato % : 0,01 → 1 %, 1 → 100 %
  const s=clone();put(s,'L63',0.01);put(s,'B44',1);const p=parseRg001Sheet(withFormats(s),xlsx);
  assert.equal(p.data.defectos,1);assert.equal(p.data.presentacion.mariposas,100);}
{ // Sin formato %: 0,01 es ambiguo → no se usa y queda alerta; 1 también; 4,5 se toma como 4,5 %; 0 es 0
  const s=clone();put(s,'L63',0.01);put(s,'B44',1);put(s,'L12',4.5);put(s,'C44',0);const sh=withFormats(s);for(const a of ['L63','B44','L12','C44'])sh[a]={t:'n',v:s.rows[ref(a)[0]-1][ref(a)[1]-1],z:'General'};
  const p=parseRg001Sheet(sh,xlsx);
  assert.equal(p.data.defectos,null);assert.equal(p.data.presentacion.mariposas,null);
  assert.equal(p.data.humedadFinal,4.5);assert.equal(p.data.presentacion.cuartos,0);
  assert.equal(p.data.alertas.length,2);assert.match(p.data.alertas.join(' '),/Defectos \(L63\).*ambiguo/);}
{ // Texto: «1 %» → 1 ; «1» (sin %) → ambiguo ; «64,3%» → 64,3
  const s=clone();put(s,'L63','1 %');put(s,'B44','1');put(s,'C44','64,3%');const sh={rows:s.rows};
  const p=parseRg001Sheet(sh,xlsx);
  assert.equal(p.data.defectos,1);assert.equal(p.data.presentacion.mariposas,null);assert.equal(p.data.presentacion.cuartos,64.3);}
{ // Fuera de rango y error de fórmula
  const s=clone();put(s,'L63',1.5);const sh=withFormats(s);sh.D39={t:'e',v:7,w:'#DIV/0!'};put(s,'D39',null);
  const p=parseRg001Sheet(sh,xlsx);
  assert.equal(p.data.defectos,null);assert.equal(p.data.rendimiento,null);
  assert.match(p.data.alertas.join(' '),/150 % fuera de 0–100/);assert.match(p.data.alertas.join(' '),/error de fórmula/);}

// --- Importación parcial: sigue ante fallos e informa exactamente qué se guardó ---
const items=valid.slice(0,6).map(v=>({hoja:v.name,data:v.data}));
const server=new Map();
const save=async(d,s,id)=>{if(d.lote===items[2].data.lote)throw Object.assign(new Error('Missing or insufficient permissions.'),{code:'permission-denied'});
  if(d.lote===items[4].data.lote)return new Promise(()=>{}); // nunca responde (sin red)
  server.set(id,d)};
const verify=async(id,r)=>server.has(id)?true:'no existe en el servidor';
const res=await importRg001(items,{save,verify,timeoutMs:50});
assert.equal(res.length,6,'Todas las hojas se intentan aunque una falle');
assert.deepEqual(res.map(r=>r.estado),['verificado','verificado','fallido','verificado','sin confirmar','verificado']);
assert.match(res[2].motivo,/permission-denied/);assert.match(res[4].motivo,/sin confirmación/);
const csv=importReportCsv({archivo:'x.xlsx',sha256:'abc',por:'q@x',fecha:'2026-10-23',drive:''},res);
assert.match(csv,/Hoja;Lote;Fecha;Resultado/);assert.equal(csv.split('\r\n').filter(l=>/;fallido;|;sin confirmar;|;verificado;/.test(l)).length,6);
// --- Submuestras: mismo lote y fecha en varias hojas (camiones/calibres) no se pierden ---
assert.equal(sheetSlug('SN FCO 1.2'),'sn-fco-1-2');assert.equal(sheetSlug('Recepción Ñ'),'recepcion-n');
const a1={lote:'2629',fecha:'2026-10-08'};
assert.notEqual(analysisId(a1,'SN FCO 1.1'),analysisId(a1,'SN FCO 1.2'));
assert.equal(analysisId(a1,'SN FCO 1.1'),'rg001_2026-10-08_2629_sn-fco-1-1');
assert.match(analysisId(a1,'SN FCO 1.1'),/^rg001_2026-10-08_2629_[a-z0-9-]{1,40}$/,'mismo patrón que firestore.rules');
const sub=clone();put(sub,'B44',0.3);assert.equal(sameAnalysis(parseRg001Sheet(withFormats(base),xlsx).data,parseRg001Sheet(withFormats(sub),xlsx).data),false);
// --- Hoja con análisis pero sin N° de recepción: no se adivina, se informa para corregir ---
{const s=clone();put(s,'E14','Nº RECEPCION:  ');put(s,'G14','SI');const p=parseRg001Sheet(withFormats(s),xlsx);assert.equal(p.valid,false);assert.equal(p.needsFix,true);assert.match(p.reason,/no es válido \(G14 «SI»/);
 const e=clone();e.rows=e.rows.map(r=>r.map(()=>null));const q=parseRg001Sheet({rows:e.rows},xlsx);assert.equal(q.needsFix,false);}
{const s=clone();put(s,'A14','FECHA:   ');put(s,'B14','15-13-2026');const p=parseRg001Sheet(withFormats(s),xlsx);assert.equal(p.data.fecha,'','mes 13 no es fecha válida');}
console.log(`OK: ${fixture.length} hojas examinadas; ${valid.length} hojas con análisis; lote 2283 y promedios verificados; porcentajes por formato (1 % ≠ 100 %); importación parcial con informe exacto (4 verificadas, 1 fallida, 1 sin confirmar).`);