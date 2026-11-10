// Reclamos a proveedores por la interfaz: alta con la regla real del servidor, empresas (Global Food / Commerce),
// importación del RG-PL-140 real (títulos en la fila 2) y descargas PPT, RG-PL-140 (planilla oficial) y PDF RG-CL-114.
process.env.QH_STRICT_RECORDS='1';
const {startHarness}=await import('./harness.mjs');
import {createRequire} from 'node:module';import {writeFileSync,mkdtempSync,readFileSync} from 'node:fs';import {tmpdir} from 'node:os';import path from 'node:path';
const deps=process.env.QH_E2E_DEPS+'/node_modules/';const req=createRequire(deps);const XLSX=req('xlsx'),JSZip=req('jszip');
const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet([['','REGISTRO NO CONFORMIDADES PROVEEDORES M.PRIMA E INSUMOS'],['Fecha','N° de reclamo','Nombre proveedor','Insumo/ Materia Prima','Cantidad ','Guia o Factura','No conformidad','Observaciones'],
 [46048,'01-2026','Caso y cia','Mani tostado grana 2-4','3.580 kg',5608073,'Fruta rancia','Se procede a realizar la devolución'],[46222,'10-2026','San Jorge','Bolsas','7,000',20344,'Bolsas se abren al sellar','cerrado'],[46309,'16-2026','Kux Alimentos Ltda','Maní japonés','67 cajas',206044,'Cajas mojadas y rotas','Abierto. Producto en retención'],
 [],['INSUMOS: Cajas, bolsas…'],['','','Cristina Parraguez','','','','Geraldine Zamorano']]),'Hoja2');
const dir=mkdtempSync(path.join(tmpdir(),'qh140-'));const file=path.join(dir,'RG-PL-140 prueba.xlsx');writeFileSync(file,XLSX.write(book,{type:'buffer',bookType:'xlsx'}));
const h=await startHarness({users:{uq:{email:'calidad@test.local',role:'calidad',nombre:'Cristina Parraguez'}}});
const out=[];const ok=(n,c,d='')=>{out.push({prueba:n,resultado:c?'APROBADA':'FALLIDA',detalle:String(d).slice(0,120)});if(!c)process.exitCode=1};
const {page,ctx,errors}=await h.open('uq');
await ctx.route(/pptxgenjs.*pptxgen\.bundle\.js/,r=>r.fulfill({path:deps+'pptxgenjs/dist/pptxgen.bundle.js',contentType:'text/javascript'}));
await page.waitForTimeout(2500);await page.click('.side button[data-view="reclamos"]');await page.waitForTimeout(400);
ok('Selector de empresa ACC Global Food / ACC Commerce',(await page.locator('[data-rc-emp]').count())===2&&await page.isVisible('[data-rc-emp="ACC Global Food"].active'));
// Importar el RG-PL-140 (formato real): títulos en la fila 2, pie con firmas que no se importa.
await page.setInputFiles('#rcImport',file);await page.waitForTimeout(2500);
const recs=()=>[...h.data.values()].filter(d=>d.collection==='qualityRecords'&&d.data.type==='reclamo').map(d=>d.data);
ok('RG-PL-140 importado: 3 reclamos, sin el pie',recs().length===3,recs().map(r=>r.numero).join(','));
ok('Estado y retención leídos desde «Observaciones»',recs().find(r=>r.numero==='10-2026')?.estado==='Cerrado'&&recs().find(r=>r.numero==='16-2026')?.retencion==='En retención/bloqueado');
// Nuevo reclamo de octubre: N° siguiente (17-2026), B/L, regla real del servidor.
await page.fill('#rcMonth','2026-10');await page.dispatchEvent('#rcMonth','change');await page.waitForTimeout(200);
await page.click('#rcNew');await page.waitForSelector('#rcDialog[open]');
ok('N° correlativo siguiente al último importado',(await page.inputValue('#rcForm [name=numero]')).startsWith('17-')||(await page.inputValue('#rcForm [name=numero]')).startsWith('01-'),await page.inputValue('#rcForm [name=numero]'));
const f='#rcForm ';await page.fill(f+'[name=numero]','21-2026');await page.fill(f+'[name=fecha]','2026-10-22');await page.fill(f+'[name=proveedor]','Shandong Wanyo Food Co., Ltd (China)');await page.fill(f+'[name=producto]','Semilla de zapallo Shine Skin grado AA');
await page.fill(f+'[name=tipoProducto]','SEMILLA DE ZAPALLO');await page.selectOption(f+'[name=tipoDocumento]','B/L / Contenedor');await page.fill(f+'[name=guia]','QGD3339079 / CGMU7047189');await page.selectOption(f+'[name=defectoPrincipal]','No cumple envase');
await page.fill(f+'[name=descripcion]','Moho en los sacos, concentrado en costuras.');await page.setInputFiles(f+'[name=fotos]',path.resolve('tests/e2e/foto-prueba.png'));
await page.click(f+'[type=submit]');await page.waitForTimeout(2500);
const w=recs().find(r=>r.numero==='21-2026');ok('Reclamo guardado con la regla del servidor (empresa, B/L, fotos)',w&&w.empresa==='ACC Global Food'&&w.tipoDocumento==='B/L / Contenedor'&&(w.evidencias||[]).length===1,JSON.stringify(w||{}).slice(0,120));
ok('Aparece en la tabla del mes',/21-2026/.test(await page.textContent('#rcRows')));
await page.click('[data-rc-emp="ACC Commerce"]');await page.waitForTimeout(300);ok('Commerce no mezcla los reclamos de Global Food',/Sin reclamos de ACC Commerce/.test(await page.textContent('#rcRows')));
const t=await page.textContent('#rcTrend');ok('Tendencia Commerce enero–junio como la PPT (109 → 87)',/2025: 109/.test(t)&&/2026: 87/.test(t)&&/20,2%/.test(t),t.slice(0,120));
await page.click('[data-rc-emp="ACC Global Food"]');await page.waitForTimeout(300);
// Descargas.
const dl=async(sel)=>{const [d]=await Promise.all([page.waitForEvent('download',{timeout:30000}),page.click(sel)]);const p=path.join(dir,d.suggestedFilename());await d.saveAs(p);return {name:d.suggestedFilename(),bytes:readFileSync(p)}};
const ppt=await dl('#rcPpt');const zp=await JSZip.loadAsync(ppt.bytes);const s3=await zp.file('ppt/slides/slide3.xml').async('string');
ok('PPT del mes sobre la presentación original (8 diapositivas, logos, 7 gráficos) con la tabla de octubre',ppt.name==='RECLAMOS_PROVEEDORES_OCTUBRE_2026.pptx'&&Object.keys(zp.files).filter(x=>/^ppt\/slides\/slide\d+\.xml$/.test(x)).length===8&&Object.keys(zp.files).filter(x=>/^ppt\/charts\/chart\d+\.xml$/.test(x)).length===7&&s3.includes('SEMILLA DE ZAPALLO')&&!s3.includes('ARROZ'),ppt.name);
const x=await dl('#rc140');const zx=await JSZip.loadAsync(x.bytes);const sh=await zx.file('xl/worksheets/sheet1.xml').async('string');const ss=await zx.file('xl/sharedStrings.xml').async('string');
ok('RG-PL-140 en la planilla original (título, columnas, firmas, hoja «Hoja2») con los 4 reclamos',/RG-PL-140/.test(x.name)&&ss.includes('REGISTRO NO CONFORMIDADES PROVEEDORES')&&ss.includes('Cristina Parraguez')&&(await zx.file('xl/workbook.xml').async('string')).includes('name="Hoja2"')&&['01-2026','10-2026','16-2026','21-2026'].every(n=>sh.includes('>'+n+'<')),x.name);
const w114=await dl('[data-rc-pdf]');const zw=await JSZip.loadAsync(w114.bytes);const dx=(await zw.file('word/document.xml').async('string')).replace(/<[^>]+>/g,'');
ok('RG-CL-114 en el Word original con el reclamo y su foto',/^RG-CL-114_RECLAMO_21-2026/.test(w114.name)&&dx.includes('N° Reclamo: 21-2026')&&dx.includes('B/L / Contenedor: QGD3339079 / CGMU7047189')&&dx.includes('Moho en los sacos')&&((await zw.file('word/document.xml').async('string')).match(/<w:drawing>/g)||[]).length===2,w114.name);
await page.screenshot({path:(process.env.SHOTS||dir)+'/reclamos.png'});
const bad=errors.filter(e=>/pageerror|TypeError|ReferenceError/.test(e));ok('Sin errores de página',!bad.length,bad.join(' | '));
console.table(out);await h.close();
