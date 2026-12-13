process.env.QH_STRICT_RECORDS='1'; // reglas reales del servidor (formularios oficiales en borrador)
// Dashboard RG-CL-063 (almendra): indicadores clave, filtros, importación por títulos y libro.
const {startHarness}=await import('./harness.mjs');import {createRequire} from 'node:module';import {writeFileSync,mkdtempSync} from 'node:fs';import {tmpdir} from 'node:os';import path from 'node:path';
const XLSX=createRequire(process.env.QH_E2E_DEPS+'/')('xlsx');
const mk=(id,lote,fecha,o)=>({id,type:'recepcion',kind:'rg-cl-063',fecha,lote,productor:'HUERTO SUR',variedad:'Nonpareil',calibre:'23/25',estado:'Pendiente',condicion:'A',humedadPepa:'5.5',...o});
const seed=[mk('a1','3001','2026-10-01',{unidadesOnza:'24',unidades100g:'85',rayadaLeve:'1.0',rayadaGrave:'0.4',goma:'0.5'}),mk('a2','3002','2026-10-08',{calibre:'27/30',unidadesOnza:'28',unidades100g:'99',rayadaLeve:'2.0',rayadaGrave:'1.0',humedadPepa:'6.6',condicion:'R',estado:'Pendiente'})];
// Excel con columnas nuevas, dos pestañas, una repetida (lote 3001 ya existe)
const book=XLSX.utils.book_new();const sheet=(lote,fecha,on,cien,l,g)=>{const ws=XLSX.utils.aoa_to_sheet([['REGISTRO RECEPCION ALMENDRAS'],['PRODUCTOR','','EL ROBLE'],['FECHA','',fecha],[],['PRODUCTO','LOTE','HUMEDAD PEPA','VARIEDAD','CALIBRE','UNIDADES POR ONZA','UNIDADES EN 100 G','RAYADA LEVE','RAYADA GRAVE','CONDICIÓN'],[],['Almendra',lote,5.7,'Carmel','25/27',on,cien,l,g,'A'],
 ['VERIFICACION PESAJE','','','','HORA','','08:00','08:30','09:00','09:30','10:00','10:30','11:00','11:30','HORA','12:00','12:30','13:00','13:30','14:00','14:30','15:00','15:30'],
 ['','','','','PESO','',...Array.from({length:8},(_,i)=>25+i/100),'PESO',...Array.from({length:8},(_,i)=>25.1+i/100)],
 ['','','','','PESO','',...Array.from({length:8},(_,i)=>24.9+i/100),'PESO',...Array.from({length:8},(_,i)=>25.2+i/100)],
 ['Muestra del camión 2, sin observaciones de calidad'],[],['Cristina Parraguez','','','','','','','','','','','','','','','Geraldine Zamorano'],['REALIZADO POR','','','','','','','','','','','','','','','','VERIFICADO POR']]);return ws};
XLSX.utils.book_append_sheet(book,sheet('3101','20-10-2026',26,92,1.2,0.3),'L3101');XLSX.utils.book_append_sheet(book,sheet('3001','01-10-2026',24,85,1,0.4),'L3001');
const dir=mkdtempSync(path.join(tmpdir(),'qh63-'));const file=path.join(dir,'RG-CL-063 prueba.xlsx');writeFileSync(file,XLSX.write(book,{type:'buffer',bookType:'xlsx'}));
const h=await startHarness({users:{uq:{email:'calidad@test.local',role:'calidad'}},seed:{qualityRecords:seed}});
const out=[];const ok=(n,c,d='')=>{out.push({prueba:n,resultado:c?'APROBADA':'FALLIDA',detalle:String(d).slice(0,120)});if(!c)process.exitCode=1};
const {page,errors}=await h.open('uq');await page.waitForTimeout(2500);
await page.click('.side button[data-view="recepcion"]');await page.click('[data-reception-section="dashboard-almendra"]');await page.waitForTimeout(600);
ok('Recepciones muestra «Dashboard Almendra» y abre RG-CL-063 directo',await page.isVisible('#rg063AnalyticsPanel')&&!(await page.isVisible('#rgAnalyticsPanel')));
await page.click('#rg063AnalyticsPanel [data-rg-back]');await page.waitForTimeout(300);
await page.click('.side button[data-view="recepcion"]');await page.click('[data-reception-section="dashboard"]');await page.waitForTimeout(600);
await page.click('#rgAnalyticsPanel [data-rg-dash="rg-cl-063"]');await page.waitForTimeout(500);
ok('Selector Nuez / Almendra abre el dashboard RG-CL-063',await page.isVisible('#rg063AnalyticsPanel')&&!(await page.isVisible('#rgAnalyticsPanel')));
const k=(await page.textContent('#rg063Kpis')).replace(/\s+/g,' ');ok('Indicadores clave: unid/oz, unid/100 g, rayada leve y grave',/Unidades por onza\s*26/.test(k)&&/Unidades en 100 g\s*92/.test(k)&&/Rayada leve\s*1,5/.test(k)&&/Rayada grave\s*0,7/.test(k),k.slice(0,160));
ok('Humedad contra 5–6 % (1 lote fuera)',/1 fuera de 5–6 %/.test(k));
ok('Calibre por lote',/23\/25/.test(await page.textContent('#rg063CalibreChart'))&&/27\/30/.test(await page.textContent('#rg063CalibreChart')));
await page.selectOption('#rg063Calibre','27/30');await page.waitForTimeout(200);ok('Filtro de calibre',(await page.locator('#rg063Rows tr').count())===1);await page.click('#rg063Clear');
await page.click('#rg063AnalyticsPanel .rgd-import summary');await page.setInputFiles('#rg063File',file);
await page.waitForFunction(()=>/guardadas|Importación|nuevas/.test(document.querySelector('#rg063Status')?.textContent||''),null,{timeout:20000});await page.waitForTimeout(2500);
const st=await page.textContent('#rg063Status');const saved=[...h.data.values()].filter(d=>d.collection==='qualityRecords'&&d.data.kind==='rg-cl-063');
ok('Importación: guarda la nueva y completa la existente sin duplicarla',saved.length===3&&/2 recepción\(es\) guardadas en el servidor \(incluye 1 completada/.test(st),`${saved.length} en servidor · ${st}`); // mensaje actual de almond-analytics.js: total guardadas, de las cuales 1 completada
const old=saved.find(d=>d.data.lote==='3001')?.data||{};ok('La ya importada conserva lo suyo y recibe lo que faltaba',old.productor==='HUERTO SUR'&&old.unidadesOnza==='24'&&old.verificadoPor==='Geraldine Zamorano'&&old.pesajeDerechaHora8==='15:30',JSON.stringify({p:old.productor,u:old.unidadesOnza,v:old.verificadoPor,h:old.pesajeDerechaHora8}));
const imp=saved.find(d=>d.data.lote==='3101')?.data||{};ok('Todos los datos de la hoja: 16 pesajes (hora y 2 pesos), observación y firmas',imp.pesajeIzquierdaHora1==='08:00'&&imp.pesajeDerechaHora8==='15:30'&&imp.pesajeIzquierdaPeso1_1==='25'&&imp.pesajeDerechaPeso2_8==='25.27'&&imp.observacion==='Muestra del camión 2, sin observaciones de calidad'&&imp.realizadoPor==='Cristina Parraguez'&&imp.verificadoPor==='Geraldine Zamorano'&&imp.productor==='EL ROBLE'&&imp.mercado!==undefined,JSON.stringify(imp).slice(0,160));
ok('Se guarda como borrador (regla del servidor) con su condición A',imp.estado==='Pendiente'&&imp.condicion==='A');
ok('Importada con sus datos clave',imp.unidadesOnza===26&&imp.rayadaLeve===1.2&&imp.rayadaGrave===0.3&&imp.calibre==='25/27'&&imp.fecha==='2026-10-20'&&imp.importado?.hoja==='L3101',JSON.stringify(imp).slice(0,110));
ok('El dashboard se actualiza con lo importado',(await page.locator('#rg063Rows tr').count())===3);
await page.locator('#rg063AnalyticsPanel').screenshot({path:process.env.SHOTS+'/almendra.png'});
await page.click('#rg063BookBtn');await page.waitForSelector('.qhv-book .qhv-sheet',{timeout:15000});ok('Libro RG-CL-063 con una pestaña por recepción',(await page.$$eval('.qhv-book .qhv-tabs button',b=>b.length))===3);
await page.click('.qhv-book [data-qhv-close]');await page.locator('#rg063Rows tr').first().click();await page.waitForSelector('.qhv-detail[open]');ok('Clic en lote abre el registro con unid/oz y rayadas',/Unidades por onza/.test(await page.textContent('.qhv-detail')));
console.log(errors.filter(x=>/pageerror|TypeError|ReferenceError/.test(x)));console.table(out);await h.close();
