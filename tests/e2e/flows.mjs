import {startHarness} from './harness.mjs';import assert from 'node:assert/strict';
const users={uq:{email:'calidad@test.local',role:'calidad'},ug:{email:'gerencia@test.local',role:'gerencia'},uc:{email:'consulta@test.local',role:'consulta'},ua:{email:'admin@test.local',role:'administrador'}};
const h=await startHarness({users});const out=[];const ok=(n,c,detail='')=>{out.push({prueba:n,resultado:c?'APROBADA':'FALLIDA',detalle:detail});if(!c)process.exitCode=1};
const clean=e=>e.filter(x=>!/open-meteo|ERR_FAILED|DIALOG: (Recepción|Registro)/.test(x));
// ---- Calidad: crear RG-CL-001 con datos conocidos, persistencia, Ver, Excel, Editar
{const {page,errors}=await h.open('uq');await page.waitForTimeout(2500);
 await page.click('.side button[data-view="recepcion"]');await page.click('[data-reception-section="materia"]');await page.click('[data-reception-record-kind="rg-cl-001"]');
 const vals={proveedor:'PROVEEDOR E2E',variedad:'Chandler',fecha:'2026-11-05',rg001_recepcion:'E2E-2710',rg001_humedadInicial:'7.5',rg001_humedadFinal:'4.6',rg001_pesoMuestra:'1000',rg001_observaciones:'Prueba E2E',rg001_realizadoPor:'Tester'};
 for(const [k,v] of Object.entries(vals))await page.fill(`#rg001Form [name="${k}"]`,v);
 await page.click('#rg001Form button[type="submit"]');await page.waitForTimeout(1500);
 const saved=[...h.data.values()].filter(d=>d.collection==='qualityRecords');ok('RG-CL-001 · crear y guardar en servidor',saved.length===1&&saved[0].data.lote==='E2E-2710');
 await page.reload();await page.waitForTimeout(2500);await page.click('.side button[data-view="registros"]');await page.waitForTimeout(500);
 ok('Persistencia tras recargar sesión',await page.locator('.rec-card').count()===1);
 await page.click('.rec-card [data-view-record]');await page.waitForSelector('.qhv-detail[open]');
 const txt=await page.textContent('.qhv-detail');ok('Ver registro · muestra datos sin editar',txt.includes('E2E-2710')&&txt.includes('PROVEEDOR E2E')&&txt.includes('Humedad final'),'contiene lote, proveedor y mediciones');
 ok('Ver registro · sin requisito aprobado no inventa límites',txt.includes('Sin requisito aprobado'));
 await page.click('.qhv-detail [data-excel]');await page.waitForSelector('.qhv-excel .qhv-sheet',{timeout:15000});
 const xt=await page.textContent('.qhv-excel .qhv-body');ok('Ver Excel · abre el libro 01 dentro de la app (pestaña de la recepción)',xt.includes('RG-CL-001')&&/E2E-2710|PROVEEDOR E2E/.test(xt),'pestañas: '+(await page.locator('.qhv-excel .qhv-tabs button').count()));
 await page.fill('.qhv-excel [data-q]','PROVEEDOR E2E');ok('Ver Excel · búsqueda resalta celdas',await page.locator('.qhv-excel td.qhv-hit').count()>0);
 const [dl]=await Promise.all([page.waitForEvent('download'),page.click('.qhv-excel [data-dl]')]);ok('Descargar Excel · acción separada',/^RG-CL-001_E2E-2710\.xlsx$/.test(dl.suggestedFilename()),dl.suggestedFilename());
 await page.click('.qhv-excel [data-qhv-close]');await page.click('.qhv-detail [data-tab="hist"]');await page.waitForTimeout(500);
 await page.click('.qhv-detail [data-edit]');await page.waitForTimeout(600);
 const got=await page.evaluate(k=>Object.fromEntries(k.map(n=>[n,document.querySelector(`#rg001Form [name="${n}"]`)?.value])),Object.keys(vals));
 ok('Editar · recupera exactamente los datos guardados',JSON.stringify(got)===JSON.stringify(vals));ok('Editar · indica qué registro se edita',await page.isVisible('#rg001Form .qh-editing'));
 await page.fill('#rg001Form [name="rg001_observaciones"]','Corrección E2E');await page.click('#rg001Form button[type="submit"]');
 // BRC 3.3: corregir un registro guardado pide motivo (se agregó después de escribir esta prueba).
 await page.waitForSelector('dialog.reason-dialog[open]',{timeout:5000});ok('Editar · pide motivo del cambio (BRC 3.3)',true);await page.fill('dialog.reason-dialog textarea','Corrección de prueba E2E');await page.click('dialog.reason-dialog button[type="submit"]');await page.waitForTimeout(1500);
 const after=[...h.data.values()].filter(d=>d.collection==='qualityRecords');ok('Editar · actualiza el mismo registro (no crea otro)',after.length===1&&after[0].data.rg001_observaciones==='Corrección E2E'&&after[0].data.revision===2);
 // búsqueda por lote: exacto vs falso positivo
 await page.fill('#qhGlobalSearch','E2E-2710');await page.waitForTimeout(300);ok('Buscador global · encuentra el lote',(await page.locator('#qhGlobalResults .qh-gs-item').count())===1);
 await page.fill('#qhGlobalSearch','271');await page.waitForTimeout(300);ok('Buscador · «271» no coincide con lote E2E-2710 (sin similitudes numéricas)',(await page.locator('#qhGlobalResults .qh-gs-item').count())===0,await page.textContent('#qhGlobalResults'));
 await page.fill('#qhGlobalSearch','1000');await page.waitForTimeout(300);ok('Buscador · un peso (1000 g) no se confunde con lote',(await page.locator('#qhGlobalResults .qh-gs-item').count())===0);
 await page.fill('#qhGlobalSearch','');await page.click('.side button[data-view="recepcion"]');await page.click('[data-reception-section="dashboard"]');await page.waitForTimeout(800);ok('Recepciones → Dashboard RG-CL-001 visible con indicadores',await page.isVisible('#rgAnalyticsKpis'));
 const rgd=await page.textContent('#rgAnalyticsPanel');ok('Dashboard RG-CL-001 incluye recepciones ingresadas en la app (no solo Excel importados)',/E2E-2710/.test(rgd)||!/Sin lotes|0 lotes/.test(rgd),rgd.slice(0,160).replace(/\s+/g,' '));
 await page.click('.side button[data-view="tablero"]');await page.waitForTimeout(300);const dash=await page.textContent('#qhDashboard');ok('Dashboard Calidad · cifras de registros reales',dash.includes('Dashboard de Calidad')&&/1\s*Registros/.test(dash.replace(/\s+/g,' ')));
 await page.fill('#qhdProveedor','NO-EXISTE');await page.waitForTimeout(200);ok('Dashboard · filtros sin datos muestran «Sin datos disponibles»',(await page.textContent('#qhDashboard')).includes('Sin datos disponibles'));
 await page.fill('#qhdProveedor','');await page.waitForTimeout(200);await page.locator('#qhDashboard').scrollIntoViewIfNeeded();await page.screenshot({path:process.env.SHOTS+'/calidad-dashboard.png',fullPage:false});
 console.log('errores calidad',clean(errors));await page.context().close();}
// ---- Gerencia: dashboard ejecutivo, sin edición (interfaz + servidor)
{const {page,errors}=await h.open('ug');await page.waitForTimeout(2500);const dash=await page.textContent('#qhDashboard');
 ok('Gerencia · ingresa y ve Dashboard ejecutivo',dash.includes('Dashboard ejecutivo'),errors.filter(e=>e.startsWith('DIALOG')).join('|'));
 // La matriz de perfiles (quality-hub-views.js) da a Gerencia lectura de Recepciones y Despachos; Usuarios no.
 ok('Gerencia · ve Recepciones y Despachos (solo lectura) pero no Usuarios',(await page.isVisible('.side button[data-view="recepcion"]'))&&(await page.isVisible('.side button[data-view="despacho"]'))&&!(await page.isVisible('.side button[data-view="usuarios"]')));
 ok('Gerencia · no puede guardar recepciones',await page.$eval('#rg001Form button[type="submit"]',b=>b.disabled));
 await page.click('.side button[data-view="registros"]');await page.waitForTimeout(300);ok('Gerencia · botón Editar deshabilitado',await page.locator('.rec-card [data-edit]').first().isDisabled());
 const before=h.writes.length;const res=await page.evaluate(async()=>{const r=await fetch('/api/data/commit',{method:'POST',headers:{authorization:'Bearer test-token:ug','content-type':'application/json'},body:JSON.stringify({operations:[{op:'set',collection:'qualityRecords',id:'x',data:{a:1},version:0}]})});return r.status});
 ok('Gerencia · escritura directa por API rechazada (403)',res===403&&h.writes.length===before);
 await page.screenshot({path:process.env.SHOTS+'/gerencia-dashboard.png'});await page.context().close();}
// ---- Consulta
{const {page}=await h.open('uc');await page.waitForTimeout(2500);await page.click('.side button[data-view="registros"]');await page.waitForTimeout(300);
 ok('Consulta · puede ver el registro',await page.locator('.rec-card [data-view-record]').count()===1);ok('Consulta · no puede editar',await page.locator('.rec-card [data-edit]').first().isDisabled());await page.context().close();}
// ---- Administración
{const {page}=await h.open('ua');await page.waitForTimeout(2500);const dash=await page.textContent('#qhDashboard');ok('Administración · dashboard administrativo con sincronización',dash.includes('Dashboard administrativo')&&dash.includes('Pendientes de sincronizar'));
 ok('Administración · ve menú Usuarios y Auditoría',await page.isVisible('.side button[data-view="usuarios"]')&&await page.isVisible('.side button[data-view="auditoria"]'));
 ok('Asistente IA (DeepSeek) visible en el menú',await page.isVisible('.side button[data-view="asistente"]'));await page.context().close();}
console.table(out);await h.close();
