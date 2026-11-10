// OV y factura que el puente de correo guarda en el servidor aparecen en Despachos (circuito completo, sin correo real).
import {startHarness} from './harness.mjs';
const now=new Date().toISOString();
const seed={mailInbox:[
 {id:'sha_ov1',kind:'ov',number:'4512',numberConfidence:'alta',filename:'OV 4512.pdf',from:'mfarias@acc-globalfood.com',subject:'OV 4512 SUPERMERCADO NORTE',receivedAt:now,driveUrl:'https://drive.google.com/file/d/ov1',status:'guardado',text:'ORDEN DE VENTA N° 4512\nCliente: SUPERMERCADO NORTE\nProducto: NUEZ MARIPOSA EXTRA LIGHT 10 KG\nCantidad: 40 cajas'},
 {id:'sha_fa1',kind:'factura',number:'98765',filename:'Factura 98765.pdf',from:'calvarado@acc-globalfood.com',subject:'Factura 98765',receivedAt:now,driveUrl:'https://drive.google.com/file/d/fa1',status:'guardado',text:'FACTURA ELECTRONICA N° 98765'}],
 systemStatus:[{id:'mailBridge',lastRun:now,status:'ok',version:'2026-11-09-neon',procesados:'2'}]};
const h=await startHarness({users:{uq:{email:'calidad@test.local',role:'calidad'}},seed});
const out=[];const ok=(n,c,d='')=>{out.push({prueba:n,resultado:c?'APROBADA':'FALLIDA',detalle:String(d).slice(0,120)});if(!c)process.exitCode=1};
const {page,errors}=await h.open('uq');await page.waitForTimeout(2500);
await page.click('.side button[data-view="despacho"]');await page.click('[data-dispatch-kind="nacional"]');await page.waitForTimeout(2500);
const inbox=await page.textContent('#ovInbox').catch(()=>'');ok('La OV del correo aparece en Despachos',/4512/.test(inbox),inbox.slice(0,100));
const inv=await page.textContent('#invoiceStatus').catch(()=>'');ok('La factura del correo queda disponible',/1 factura/.test(inv),inv);
// La app pide confirmar el N° leído (nunca se usa sin revisión): se confirma el valor propuesto.
page.removeAllListeners('dialog');let asked='';page.on('dialog',d=>{asked=d.message();d.accept(d.type()==='prompt'?d.defaultValue():undefined)});
await page.click('#ovInbox .ov-card');await page.waitForTimeout(800);
const ov=await page.inputValue('#despachoForm [name="ovNumero"]').catch(()=>'');ok('Pide confirmar el N° de OV leído antes de usarlo',/Confirme el N° de OV/.test(asked),asked);ok('Usar la OV precarga el N° en el despacho',ov==='4512',ov);
await page.screenshot({path:process.env.SHOTS+'/despacho-correo.png'});
console.log(errors.filter(x=>/pageerror|TypeError|ReferenceError/.test(x)));console.table(out);await h.close();
