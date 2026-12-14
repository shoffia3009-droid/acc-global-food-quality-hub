// Bandeja de revisión por la interfaz (la validación con las reglas reales del servidor está en tests/review-inbox-test.mjs).
const {startHarness}=await import('./harness.mjs');
// El vencimiento del despacho se calcula desde hoy: la alerta de laboratorio es «a 30 días» y una fecha fija dejaba de servir al pasar.
const VENCE_20=new Date(Date.now()+20*864e5).toISOString().slice(0,10);
const base={revision:1,createdAt:{__acsaTimestamp:'2026-11-08T12:00:00.000Z'},createdBy:'cc@test.local',ownerUid:'uc'};
const seed={qualityRecords:[
 {...base,id:'r1',type:'recepcion',kind:'rg-cl-001',estado:'Pendiente',fecha:'2026-11-08',lote:'2710',rg001_recepcion:'2710',proveedor:'PROV A',rg001_humedadFinal:'6.2'},
 {...base,id:'r2',type:'recepcion',kind:'fruta',estado:'Pendiente',fecha:'2026-11-09',producto:'Cranberry',lote:'CB1',proveedor:'PROV B',fechaElaboracion:'2026-01-01',fechaVencimiento:'2026-12-31'},
 {...base,id:'d1',type:'despacho',kind:'nacional',estado:'Aprobado',fecha:'2026-11-05',cliente:'CLIENTE X',items:[{producto:'Nuez',lote:'N1',vencimiento:VENCE_20}]}]};
const users={ua:{email:'jefa@test.local',role:'administrador'},ug:{email:'gerencia@test.local',role:'gerencia'}};
const h=await startHarness({users,seed});
const out=[];const ok=(n,c,d='')=>{out.push({prueba:n,resultado:c?'APROBADA':'FALLIDA',detalle:String(d).slice(0,120)});if(!c)process.exitCode=1};
const {page,errors}=await h.open('ua');await page.waitForTimeout(2500);
ok('Menú Revisión con contador de pendientes',(await page.textContent('#reviewBadge'))==='2');
await page.click('.side button[data-view="revision"]');await page.waitForTimeout(400);
const list=await page.textContent('#reviewList');ok('Por firmar: lote fuera de humedad y vida útil bajo 60 %',/6,2 %/.test(list)&&/bajo el mínimo de 60 %/.test(list),list.slice(0,140));
await page.locator('.rv-card',{hasText:'2710'}).locator('[data-rv-sign]').click();await page.waitForSelector('.rv-dialog[open]');
await page.check('.rv-dialog input[value="retener"]');await page.click('.rv-dialog [type=submit]');await page.waitForTimeout(300);
ok('Retener sin motivo no se permite',/motivo/.test(await page.textContent('.rv-dialog .rv-error')));
await page.fill('.rv-dialog textarea[name="motivo"]','Humedad 6,2 % sobre tolerancia; se reseca y se vuelve a medir');await page.click('.rv-dialog [type=submit]');await page.waitForTimeout(1500);
const saved=[...h.data.values()].find(d=>d.collection==='qualityRecords'&&d.id==='r1')?.data||{};
ok('Planilla 01: queda en borrador y la decisión firmada aparte (regla del servidor)',saved.estado==='Pendiente'&&saved.decisionLote==='Bloqueado'&&saved.firma?.por==='jefa@test.local'&&saved.revision===2,JSON.stringify({e:saved.estado,d:saved.decisionLote,f:saved.firma?.por,rv:saved.revision}));
await page.click('[data-rv-tab="firmados"]');await page.waitForTimeout(300);ok('Aparece en Firmados con decisión y motivo',/Retener → Bloqueado/.test(await page.textContent('#reviewList')));
await page.click('[data-rv-tab="alertas"]');await page.waitForTimeout(300);const al=await page.textContent('#reviewList');ok('Alerta de laboratorio a 30 días (despacho)',/vence en \d+ día\(s\).*laboratorio/.test(al),al.slice(0,120));
page.removeAllListeners('dialog');page.on('dialog',d=>d.accept('ALS'));await page.click('[data-rv-lab]');await page.waitForTimeout(1500);
const d1=[...h.data.values()].find(d=>d.collection==='qualityRecords'&&d.id==='d1')?.data||{};ok('«Muestra enviada» queda registrada y la alerta se apaga',d1.muestraLaboratorio?.laboratorio==='ALS'&&!/laboratorio/.test(await page.textContent('#reviewList')));
await page.click('[data-rv-tab="porFirmar"]');await page.waitForTimeout(200);await page.screenshot({path:process.env.SHOTS+'/revision.png'});
console.log(errors.filter(x=>/pageerror|TypeError|ReferenceError|4\d\d http/.test(x)));await page.context().close();
const g=await h.open('ug');await g.page.waitForTimeout(2500);ok('Gerencia no ve la bandeja de firma',!(await g.page.isVisible('.side button[data-view="revision"]')));
console.table(out);await h.close();
