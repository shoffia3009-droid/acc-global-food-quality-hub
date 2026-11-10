// Reclamos a proveedores: numeración, estadística mensual (con los 5 reclamos reales de octubre 2026), tendencia,
// RG-PL-140 (exportación e importación de un Excel existente), PPT con gráficos editables y PDF RG-CL-114.
import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {writeFileSync} from 'node:fs';
import {nextNumero,monthStats,trend,rg140Rows,RG140_COLUMNS,parseRg140,mapHeaders,buildMonthlyPptx,buildRg114Pdf,isReclamo} from '../reclamos.js';
import {validateDocument} from '../backend/data-policy.mjs';
const deps=process.env.QH_E2E_DEPS?process.env.QH_E2E_DEPS+'/node_modules/':'';const req=createRequire(import.meta.url);
let pass=0;const ok=(c,m)=>{assert.ok(c,m);pass++};
const R=(numero,fecha,proveedor,producto,defecto,estado='Abierto',extra={})=>({type:'reclamo',id:'r'+numero,numero,fecha,proveedor,producto,tipoProducto:producto,defectoPrincipal:defecto,estado,descripcion:'x',...extra});
const octubre=[R('17-2026','2026-10-03','KUX ALIMENTOS LTDA','MANI','Envase no conforme','Cerrado',{fechaCierre:'2026-10-20'}),R('18-2026','2026-10-08','FRUTOS SECOS DEL VALLE LTDA','PASAS MORENAS','Envase no conforme'),
 R('19-2026','2026-10-12','TRANSPORTES GALAZ','CEREZA BLANQUEADA','Envase no conforme','En seguimiento'),R('20-2026','2026-10-21','POMPEIA S.A (JAZAM PEANUTS)','MANI','Envase no conforme'),R('21-2026','2026-10-28','SHANDONG WANYO FOOD CO., LTD','SEMILLA DE ZAPALLO','Envase no conforme')];
const nov=[R('22-2026','2026-11-06','Empresa de Alimentos y Conservas San Clemente SpA','CEREZA SULFITADA CANELA SIN CAROZO SIN PEDÚNCULO','Contaminación','Abierto',{tipoReclamo:'Plagas',retencion:'En retención/bloqueado',area:'RECEPCIÓN',guia:'N° 54467',kilos:'15.795 kg (36 bins)',lote:'No aplica',facturaOC:'Guía N° 54467',realizadoPor:'Cristina Parraguez',descripcion:'Durante la recepción del 05-11-2026 de 36 bins de cereza sulfitada canela sin carozo sin pedúnculo se detectaron fecas de roedor, insectos muertos y fruta sin solución de conservación.'})];
const all=[...octubre,...nov,{...R('23-2026','2026-10-15','X','Y','Z'),estado:'Anulado'}];

// Numeración correlativa por año.
ok(nextNumero(all,2026)==='24-2026','no reutiliza el N° de un reclamo anulado');ok(nextNumero(all,2027)==='01-2027','reinicia cada año');ok(!isReclamo(all.at(-1)),'anulados no cuentan');
// Octubre 2026: mismos totales que la PPT enviada.
const st=monthStats(all,2026,10);
ok(st.total===5,'5 reclamos en octubre');ok(st.porProducto[0][0]==='MANI'&&st.porProducto[0][1]===2,'MANI 2');ok(st.porProveedor.length===5&&st.porProveedor.every(r=>r[1]===1),'un reclamo por proveedor');
ok(st.tendenciaProveedor==='No existe una tendencia definida','sin tendencia (como la PPT)');ok(st.topDefecto.nombre==='ENVASE NO CONFORME'&&st.topDefecto.pct===100,'100% envase no conforme');
ok(st.porEstado.find(e=>e[0]==='Cerrado')[1]===1&&st.porEstado.find(e=>e[0]==='En seguimiento')[1]===1,'status de cierre');
// Tendencia: 2025 sin registros en la app → cifras históricas (10 en octubre, 109 acumulado).
const hist={2025:{1:12,2:11,3:10,4:13,5:12,6:11,7:10,8:9,9:11,10:10}};
const tr=trend(all,2026,10,hist);ok(tr.mes.prev===10&&tr.mes.cur===5,'octubre 10 vs 5');ok(/disminuyeron un 50%/.test(tr.mes.frase),tr.mes.frase);ok(tr.acumulado.prev===109,'acumulado 2025 = 109');
ok(trend(all,2026,10,{2025:{10:2}}).mes.frase==='Los reclamos aumentaron un 150% respecto de 2025.','aumento');ok(/Sin reclamos en 2025/.test(trend(all,2026,10,{}).mes.frase),'sin base de comparación no inventa porcentajes');
// RG-PL-140: filas ordenadas por fecha y número, con todas las columnas.
const rows=rg140Rows(all,2026);ok(rows.length===6&&rows[0][0]==='17-2026'&&rows.at(-1)[0]==='22-2026','registro ordenado sin anulados');ok(rows[0].length===RG140_COLUMNS.length,'todas las columnas');ok(rows[0][1]==='03-10-2026','fecha dd-mm-aaaa');
// Importar un RG-PL-140 existente con otro orden de columnas, títulos con tildes y fechas de Excel.
const m=mapHeaders(['N° Reclamo','Fecha','Proveedor','Producto','Tipo de Producto','Defecto','Status','Fecha Cierre']);ok(m[0]==='numero'&&m[4]==='tipoProducto'&&m[6]==='estado'&&m[7]==='fechaCierre','títulos reconocidos');
const imp=parseRg140([['REGISTRO RECLAMOS'],[],['Fecha','N° Reclamo','Proveedor','Producto','Status'],[45580,'05-2025','BUNGE','ACEITE','Cerrado'],['12/03/2025','06-2025','EXTRUFOOD','ARROZ','abierto'],['','','','',''],['01-04-2025','','RIO PAILA','AZUCAR','en seguimiento']]);
ok(imp.reclamos.length===3&&imp.filaTitulos===3,'3 reclamos desde la fila 3');ok(imp.reclamos[0].fecha==='2024-10-15'&&imp.reclamos[0].estado==='Cerrado'&&imp.reclamos[0].fechaCierre,'fecha serial Excel y cierre');ok(imp.reclamos[1].fecha==='2025-03-12','fecha dd/mm/aaaa');ok(imp.reclamos[2].estado==='En seguimiento','estado normalizado');
ok(parseRg140([['a','b'],[1,2]]).error,'archivo sin títulos: mensaje claro');

// Servidor: el reclamo se valida con la política real (campos obligatorios, estados y cierre con fecha).
const user={uid:'u1',email:'cparraguez@acc-globalfood.com',role:'calidad'},lookup=async()=>null,now=Date.now();
const base={...nov[0],id:'r1',revision:1,ownerUid:'u1',createdBy:'cparraguez@acc-globalfood.com',createdAt:'2026-11-06T12:00:00Z'};
const v=async(before,data)=>validateDocument({collection:'qualityRecords',id:'r1',before,data,user,lookup,now:new Date()}).then(()=>true,e=>e.message);
ok(await v(null,base)===true,'reclamo válido se acepta');ok(/claim number/.test(await v(null,{...base,numero:'22/2026'})),'N° inválido');ok(/claim proveedor/.test(await v(null,{...base,proveedor:''})),'proveedor obligatorio');
ok(/Closing date/.test(await v(base,{...base,revision:2,estado:'Cerrado'})),'cerrar exige fecha');ok(await v(base,{...base,revision:2,estado:'Cerrado',fechaCierre:'2026-11-20'})===true,'cierre con fecha');
ok(/transition/.test(await v({...base,estado:'Cerrado',fechaCierre:'2026-11-20'},{...base,revision:2,estado:'Abierto',fechaCierre:'2026-11-20'})),'cerrado no vuelve a Abierto directo');

// PPT y PDF reales (si están las herramientas): 8 diapositivas con gráficos nativos editables; RG-CL-114 de 2 hojas con fotos.
try{const PptxGenJS=req(deps+'pptxgenjs');const pptx=buildMonthlyPptx(PptxGenJS,st,tr);const buf=await pptx.write({outputType:'nodebuffer'});
 const JSZip=req(deps+'jszip');const z=await JSZip.loadAsync(buf);const slides=Object.keys(z.files).filter(f=>/^ppt\/slides\/slide\d+\.xml$/.test(f));const charts=Object.keys(z.files).filter(f=>/^ppt\/charts\/chart\d+\.xml$/.test(f));
 ok(slides.length===8,'8 diapositivas como el informe');ok(charts.length>=5,'gráficos nativos (editables): '+charts.length);ok(Object.keys(z.files).some(f=>/embeddings\/.*\.xlsx$/.test(f)),'cada gráfico trae su planilla de datos editable');
 const s3=await z.file('ppt/slides/slide3.xml').async('string');ok(s3.includes('5 reclamos durante el mes de octubre')&&s3.includes('MANI'),'diapositiva 3 con datos del mes');
 const s7=await z.file('ppt/slides/slide7.xml').async('string');ok(s7.includes('disminuyeron un 50%'),'diapositiva 7 con tendencia');
 if(process.env.QH_OUT)writeFileSync(process.env.QH_OUT+'/reclamos-octubre.pptx',buf);
}catch(e){if(/Cannot find module/.test(e.message))console.log('· pptxgenjs no disponible: se omite la PPT');else throw e}
try{const {jsPDF}=req(deps+'jspdf');const px=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64').toString('base64');
 const doc=buildRg114Pdf(jsPDF,nov[0],{fotos:[{data:'data:image/png;base64,'+px,format:'PNG'},{data:'data:image/png;base64,'+px,format:'PNG'}]});ok(doc.getNumberOfPages()===2,'RG-CL-114 con hoja de fotos');
 const t=doc.output();ok(t.includes('RG-CL-114')&&t.includes('22-2026')&&t.includes('Geraldine Zamorano'),'código, N° y firma');
 if(process.env.QH_OUT)writeFileSync(process.env.QH_OUT+'/rg-cl-114-22-2026.pdf',Buffer.from(doc.output('arraybuffer')));
}catch(e){if(/Cannot find module/.test(e.message))console.log('· jsPDF no disponible: se omite el PDF');else throw e}
console.log(`Reclamos: ${pass} comprobaciones OK`);
