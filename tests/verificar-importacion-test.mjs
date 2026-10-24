// Verificador independiente de importaciones (solo lectura). Firestore REST simulado.
import assert from 'node:assert/strict';
import {verifyImport} from '../scripts/verificar-importacion.mjs';
const S='a'.repeat(64);
const fsv=v=>typeof v==='string'?{stringValue:v}:typeof v==='number'?{integerValue:String(v)}:Array.isArray(v)?{arrayValue:{values:v.map(fsv)}}:{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,fsv(x)]))}};
const detalle=[{hoja:'SN FCO 1.1',lote:'2629',fecha:'2026-10-08',estado:'verificado'},{hoja:'SN FCO 1.2',lote:'2629',fecha:'2026-10-08',estado:'verificado'},{hoja:'LOTE 2555',lote:'',fecha:'2026-08-21',estado:'requiere corrección'}];
function fake(docs){const methods=[];return {methods,fetchImpl:async(url,opt={})=>{methods.push(opt.method||'GET');const p=decodeURIComponent(url.split('/documents/')[1].split('?')[0]);
 if(p==='receptionImports')return {ok:true,status:200,json:async()=>({documents:Object.entries(docs).filter(([k])=>k.startsWith('receptionImports/')).map(([k,v])=>({name:'x/'+k,fields:fsv(v).mapValue.fields}))})};
 const d=docs[p];return d?{ok:true,status:200,json:async()=>({fields:fsv(d).mapValue.fields})}:{ok:false,status:404}}}}
const imp={archivo:'libro.xlsx',sha256:S,importedBy:'q@x',at:'2026-10-23T18:00:00Z',detalle};
const old={...imp,at:'2026-10-01T00:00:00Z',detalle:[]};
const f1=fake({'receptionImports/imp_2':imp,'receptionImports/imp_1':old,'receptionAnalyses/rg001_2026-10-08_2629_sn-fco-1-1':{source:{sha256:S}},'receptionAnalyses/rg001_2026-10-08_2629_sn-fco-1-2':{source:{sha256:S}}});
const r1=await verifyImport({projectId:'p',token:'t',fetchImpl:f1.fetchImpl});
assert.equal(r1.importacion,'imp_2','toma la última');assert.equal(r1.existenEnServidor,2);assert.match(r1.resultado,/^COINCIDE \(con hojas pendientes/);assert.deepEqual(r1.informadosConProblema,['LOTE 2555 (requiere corrección)']);
assert(f1.methods.every(m=>m==='GET'),'solo lectura');
const f2=fake({'receptionImports/imp_2':imp,'receptionAnalyses/rg001_2026-10-08_2629_sn-fco-1-1':{source:{sha256:'b'.repeat(64)}}});
const r2=await verifyImport({projectId:'p',token:'t',importId:'imp_2',fetchImpl:f2.fetchImpl});
assert.equal(r2.resultado,'NO COINCIDE');assert.equal(r2.faltan.length,1);assert.equal(r2.otroArchivo.length,1);
console.log('Verificador de importación (simulado): última importación, coincidencia, faltantes, otro archivo y solo lectura OK.');