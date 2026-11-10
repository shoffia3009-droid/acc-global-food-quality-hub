// Reclamos a proveedores: numeración, estadística mensual (con los 5 reclamos reales de octubre 2026), tendencia,
// RG-PL-140 (exportación e importación de un Excel existente), PPT con gráficos editables y PDF RG-CL-114.
import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {writeFileSync} from 'node:fs';
import {nextNumero,monthStats,trend,rg140Rows,RG140_COLUMNS,parseRg140,mapHeaders,buildMonthlyPptx,buildRg114Pdf,isReclamo,fillRg140Template,HISTORICO_BASE,GF,CM,PPT_IMAGES} from '../reclamos.js';
import {readFileSync,existsSync} from 'node:fs';
import {validateDocument} from '../backend/data-policy.mjs';
const deps=process.env.QH_E2E_DEPS?process.env.QH_E2E_DEPS+'/node_modules/':'';const req=createRequire(import.meta.url);
let pass=0;const ok=(c,m)=>{assert.ok(c,m);pass++};
const R=(numero,fecha,proveedor,producto,defecto,estado='Abierto',extra={})=>({type:'reclamo',id:'r'+numero,numero,fecha,proveedor,producto,tipoProducto:producto,defectoPrincipal:defecto,estado,descripcion:'x',...extra});
const octubre=[R('17-2026','2026-10-03','KUX ALIMENTOS LTDA','MANI','Envase no conforme','Cerrado',{fechaCierre:'2026-10-20'}),R('18-2026','2026-10-08','FRUTOS SECOS DEL VALLE LTDA','PASAS MORENAS','Envase no conforme'),
 R('19-2026','2026-10-12','TRANSPORTES GALAZ','CEREZA BLANQUEADA','Envase no conforme','En seguimiento'),R('20-2026','2026-10-21','POMPEIA S.A (JAZAM PEANUTS)','MANI','Envase no conforme'),R('21-2026','2026-10-28','SHANDONG WANYO FOOD CO., LTD','SEMILLA DE ZAPALLO','Envase no conforme')];
const nov=[R('22-2026','2026-11-06','Empresa de Alimentos y Conservas San Clemente SpA','CEREZA SULFITADA CANELA SIN CAROZO SIN PEDÚNCULO','Contaminación','Abierto',{tipoReclamo:'Plagas',retencion:'En retención/bloqueado',area:'RECEPCIÓN',guia:'N° 54467',kilos:'15.795 kg (36 bins)',lote:'No aplica',facturaOC:'Guía N° 54467',realizadoPor:'Cristina Parraguez',descripcion:'Durante la recepción del 05-11-2026 de 36 bins de cereza sulfitada canela sin carozo sin pedúnculo se detectaron fecas de roedor, insectos muertos y fruta sin solución de conservación.'})];
const all=[...octubre,...nov,{...R('23-2026','2026-10-15','X','Y','Z'),estado:'Anulado'}];

// Numeración correlativa por año.
ok(nextNumero(all,2026)==='24-2026','no reutiliza el N° de un reclamo anulado');ok(nextNumero(all,2026,CM)==='01-2026','ACC Commerce lleva su propia numeración');ok(nextNumero(all,2027)==='01-2027','reinicia cada año');ok(!isReclamo(all.at(-1)),'anulados no cuentan');
// Octubre 2026: mismos totales que la PPT enviada.
const st=monthStats(all,2026,10);
ok(st.total===5,'5 reclamos en octubre');ok(st.porProducto[0][0]==='MANI'&&st.porProducto[0][1]===2,'MANI 2');ok(st.porProveedor.length===5&&st.porProveedor.every(r=>r[1]===1),'un reclamo por proveedor');
ok(st.textoProveedor==='No existe una tendencia definida','sin tendencia (como la PPT)');ok(st.topDefecto.nombre==='ENVASE NO CONFORME'&&st.topDefecto.pct===100,'100% envase no conforme');
ok(st.textoDefecto==='100,0% de los reclamos es por envase no conforme'&&st.textoTotal==='5 reclamos durante el mes de octubre','textos de los recuadros como la PPT');
ok(monthStats(all,2026,10,CM).total===0,'los reclamos de Global Food no se cuentan en Commerce');
ok(st.porEstado.find(e=>e[0]==='Cerrado')[1]===1&&st.porEstado.find(e=>e[0]==='En seguimiento')[1]===1,'status de cierre');
// Tendencia con las cifras de la PPT de octubre 2026: Global Food 10 → 20 (+100,0%), Commerce enero–junio 109 → 87 (−20,2%).
const gfOct=Array.from({length:5},(_,i)=>R(String(17+i)+'-2026','2026-10-0'+(i+1),'P'+i,'X','Y'));
const tg=trend(gfOct,2026,10,HISTORICO_BASE,GF);ok(tg.acumulado.prev===10&&tg.acumulado.cur===20&&tg.acumulado.frase==='Los reclamos aumentaron un 100,0% respecto de 2025.',JSON.stringify(tg.acumulado));
const tc=trend([],2026,10,HISTORICO_BASE,CM);ok(tc.hasta===6&&tc.acumulado.prev===109&&tc.acumulado.cur===87&&/disminuyeron un 20,2%/.test(tc.acumulado.frase),'Commerce: enero–junio, como la PPT');
ok(trend(all,2026,10,{[GF]:{2025:{10:2}}},GF).mes.frase==='Los reclamos aumentaron un 150,0% respecto de 2025.','aumento');ok(/Sin reclamos en 2025/.test(trend(all,2026,10,{},GF).mes.frase),'sin base de comparación no inventa porcentajes');
const tr=trend(all,2026,10,HISTORICO_BASE,GF);
// RG-PL-140: las 8 columnas de la planilla oficial, en su orden, y lectura del archivo real (títulos en la fila 2, fechas de Excel).
ok(RG140_COLUMNS.map(c=>c[1]).join('|')==='Fecha|N° de reclamo|Nombre proveedor|Insumo/ Materia Prima|Cantidad|Guia o Factura|No conformidad|Observaciones','columnas oficiales');
const rows=rg140Rows(all,2026);ok(rows.length===6&&rows[0].numero==='17-2026'&&rows.at(-1).numero==='22-2026','registro ordenado por N° sin anulados');ok(/^Abierto\. Producto en retención/.test(rows.at(-1).observaciones),'observaciones: estado y retención');ok(rows[0].observaciones.startsWith('Cerrado'),'cerrado');
const real=[['','','REGISTRO NO CONFORMIDADES PROVEEDORES M.PRIMA E INSUMOS','','','','','Codigo: RG-PL-140'],['Fecha','N° de reclamo','Nombre proveedor','Insumo/ Materia Prima','Cantidad ','Guia o Factura','No conformidad','Observaciones'],
 [46048,'01-2026','Caso y cia','Mani tostado grana 2-4','3.580 kg',5608073,'Fruta rancia ','Se procede a realizar la devolución'],[46199,'07-2026','Amendograo','Mani tostado','50.000 kg','20081/20082','Color opaco','Abierto'],
 [45834,'08-2026','Prodeman','Mani cubo','26.000kg',199224,'Salmonella','Abierto'],[46222,'10-2026','San Jorge','Bolsas','7,000',20344,'Bolsas se abren','cerrado'],[46311,'17-2026','Transportes Galaz','Cereza','10 tambores',3307,'Tambores abollados','Respuesta proveedor 20-10-2026: indica que…'],[46317,'21-2026','Shandong Wanyo','Semilla de zapallo','186 sacos','POOC000002830','Moho','Abierto. Producto retenido/bloqueado'],
 ['INSUMOS: Cajas, bolsas…','','','','','','',''],['','','Cristina Parraguez','','','','Geraldine Zamorano','']];
const imp=parseRg140(real);ok(imp.reclamos.length===6&&imp.filaTitulos===2,'6 reclamos desde la fila 2 (el pie no se importa): '+imp.reclamos.length);
const byN=Object.fromEntries(imp.reclamos.map(r=>[r.numero,r]));ok(byN['01-2026'].fecha==='2026-01-26'&&byN['01-2026'].kilos==='3.580 kg'&&byN['01-2026'].descripcion==='Fruta rancia','fecha de Excel, cantidad y no conformidad');
ok(byN['10-2026'].estado==='Cerrado'&&byN['10-2026'].fechaCierre,'«cerrado» en observaciones');ok(byN['17-2026'].estado==='En seguimiento'&&/indica/.test(byN['17-2026'].respuestaProveedor),'respuesta del proveedor');ok(byN['21-2026'].retencion==='En retención/bloqueado','producto retenido');
ok(imp.avisos.some(a=>/08-2026 tiene fecha/.test(a))&&imp.avisos.some(a=>/02-2026/.test(a)),'avisa fecha con año distinto y N° faltantes: '+imp.avisos.join(' / '));
ok(rg140Rows(imp.reclamos.map(r=>({...r,type:'reclamo'})),2026).length===6,'un N° 2026 con fecha mal digitada sigue en el registro 2026');
ok(mapHeaders(['N° Reclamo','Fecha','Proveedor','Producto','Tipo de Producto','Defecto','Status','Fecha Cierre'])[6]==='estado','otros títulos también se reconocen');
ok(parseRg140([['a','b'],[1,2]]).error,'archivo sin títulos: mensaje claro');

// Servidor: el reclamo se valida con la política real (campos obligatorios, estados y cierre con fecha).
const user={uid:'u1',email:'cparraguez@acc-globalfood.com',role:'calidad'},lookup=async()=>null,now=Date.now();
const base={...nov[0],id:'r1',revision:1,ownerUid:'u1',createdBy:'cparraguez@acc-globalfood.com',createdAt:'2026-11-06T12:00:00Z'};
const v=async(before,data)=>validateDocument({collection:'qualityRecords',id:'r1',before,data,user,lookup,now:new Date()}).then(()=>true,e=>e.message);
ok(await v(null,base)===true,'reclamo válido se acepta');ok(/claim number/.test(await v(null,{...base,numero:'22/2026'})),'N° inválido');ok(/claim proveedor/.test(await v(null,{...base,proveedor:''})),'proveedor obligatorio');
ok(/Closing date/.test(await v(base,{...base,revision:2,estado:'Cerrado'})),'cerrar exige fecha');ok(await v(base,{...base,revision:2,estado:'Cerrado',fechaCierre:'2026-11-20'})===true,'cierre con fecha');
ok(/transition/.test(await v({...base,estado:'Cerrado',fechaCierre:'2026-11-20'},{...base,revision:2,estado:'Abierto',fechaCierre:'2026-11-20'})),'cerrado no vuelve a Abierto directo');

// PPT y PDF reales (si están las herramientas): 8 diapositivas con gráficos nativos editables; RG-CL-114 de 2 hojas con fotos.
try{const PptxGenJS=req(deps+'pptxgenjs');const img={};for(const k of PPT_IMAGES)img[k]={path:new URL('../assets/reclamos/ppt-'+k+'.png',import.meta.url).pathname};
 ok(PPT_IMAGES.every(k=>existsSync(img[k].path)),'imágenes del formato (logos ACC, flechas, barra) en assets/reclamos');
 const data={year:2026,month:10,gf:{st,tr},cm:{st:monthStats(all,2026,10,CM),tr:trend(all,2026,10,HISTORICO_BASE,CM)}};
 const pptx=buildMonthlyPptx(PptxGenJS,data,img);const buf=await pptx.write({outputType:'nodebuffer'});
 const JSZip=req(deps+'jszip');const z=await JSZip.loadAsync(buf);const slides=Object.keys(z.files).filter(f=>/^ppt\/slides\/slide\d+\.xml$/.test(f));const charts=Object.keys(z.files).filter(f=>/^ppt\/charts\/chart\d+\.xml$/.test(f));
 ok(slides.length===8,'8 diapositivas como el informe');ok(charts.length>=4,'gráficos nativos (editables): '+charts.length);ok(Object.keys(z.files).some(f=>/embeddings\/.*\.xlsx$/.test(f)),'cada gráfico trae su planilla de datos editable');
 const s3=await z.file('ppt/slides/slide3.xml').async('string');ok(s3.includes('5 reclamos durante el mes de octubre')&&s3.includes('MANI')&&s3.includes('Total general'),'diapositiva 3: tabla y recuadro del mes');
 const s7=await z.file('ppt/slides/slide7.xml').async('string');ok(s7.includes('109 reclamos')&&s7.includes('disminuyeron un 20,2%'),'diapositiva 7: Commerce con tendencia');
 ok(Object.keys(z.files).filter(f=>/^ppt\/media\//.test(f)).length>=10,'logos e imágenes del formato incluidos');
 if(process.env.QH_OUT)writeFileSync(process.env.QH_OUT+'/reclamos-octubre.pptx',buf);
 const tpl=readFileSync(new URL('../assets/reclamos/RG-PL-140-plantilla.xlsx',import.meta.url));const many=Array.from({length:24},(_,i)=>({...rows[i%rows.length],numero:String(i+1).padStart(2,'0')+'-2026'}));
 const zx=await JSZip.loadAsync(await fillRg140Template(JSZip,tpl,many));const sh=await zx.file('xl/worksheets/sheet1.xml').async('string');
 ok(sh.includes('<c r="C26" s="74" t="inlineStr"><is><t xml:space="preserve">24-2026</t>'),'24 reclamos en las filas 3–26');ok(sh.includes('<mergeCell ref="B27:I27"/>')&&sh.includes('<mergeCell ref="D1:H1"/>'),'pie (INSUMOS / MP y firmas) baja 4 filas, título intacto');
 ok((await zx.file('xl/workbook.xml').async('string')).includes('$B$1:$J$32'),'área de impresión ajustada');ok(Object.keys(zx.files).some(f=>/xl\/media\//.test(f)),'logo de la planilla conservado');
 if(process.env.QH_OUT)writeFileSync(process.env.QH_OUT+'/rg-pl-140.xlsx',await fillRg140Template(JSZip,tpl,rows));
}catch(e){if(/Cannot find module/.test(e.message))console.log('· pptxgenjs/jszip no disponible: se omite la PPT y el RG-PL-140');else throw e}
try{const {jsPDF}=req(deps+'jspdf');const px=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64').toString('base64');
 const fotos=Array.from({length:6},()=>({data:'data:image/png;base64,'+px,format:'PNG'}));const doc=buildRg114Pdf(jsPDF,{...nov[0],tipoDocumento:'B/L / Contenedor'},{fotos});ok(doc.getNumberOfPages()>=2,'RG-CL-114 con fotos de a dos en hojas siguientes');ok(doc.internal.pageSize.getWidth()>215&&doc.internal.pageSize.getWidth()<216,'tamaño carta, como el Word');
 const t=doc.output();ok(t.includes('RG-CL-114')&&t.includes('22-2026')&&t.includes('Geraldine Zamorano')&&t.includes('B/L / Contenedor:')&&t.includes('Solicitamos:'),'código, N°, B/L, solicitud y firma');
 if(process.env.QH_OUT)writeFileSync(process.env.QH_OUT+'/rg-cl-114-22-2026.pdf',Buffer.from(doc.output('arraybuffer')));
}catch(e){if(/Cannot find module/.test(e.message))console.log('· jsPDF no disponible: se omite el PDF');else throw e}
console.log(`Reclamos: ${pass} comprobaciones OK`);
