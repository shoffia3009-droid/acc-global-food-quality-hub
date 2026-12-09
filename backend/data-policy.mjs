import {isDeepStrictEqual} from 'node:util';
import {canonicalData} from './data-codec.mjs';
// Igualdad de datos que no distingue la cantidad de decimales de una marca de tiempo.
const same=(a,b)=>isDeepStrictEqual(canonicalData(a),canonicalData(b));
import {millis} from './data-codec.mjs';

export const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const requireRule=(ok,message,status=400)=>{if(!ok)fail(message,status);};
const text=(s,n)=>typeof s==='string'&&s.length<=n&&s.trim().length>0;
const number=n=>typeof n==='number'&&Number.isFinite(n);
const map=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const admin=u=>u.role==='administrador';
const writer=u=>['administrador','calidad'].includes(u.role);
const conforms=r=>r?.conformado===true||['Conforme','Conforme con observación'].includes(r?.estado);
const person=email=>['cparraguez@acc-globalfood.com','calidad@chilefood.com'].includes(String(email).toLowerCase())?'persona:cristina-parraguez':String(email).toLowerCase();
const changed=(a,b)=>[...new Set([...Object.keys(a||{}),...Object.keys(b||{})])].filter(k=>!same(a?.[k],b?.[k]));
const hasAll=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&b.every(x=>a.some(y=>same(x,y)));
const exception=(e,u)=>admin(u)&&map(e)&&e.authorizedBy===u.email&&text(e.reason,1000);
const stateLists={despacho:['Pendiente','Revisión','Aprobado','Observado','Despachado','Bloqueado','Anulado'],recepcion:['Pendiente','Conforme','Conforme con observación','Bloqueado','Rechazado','Anulado'],retail:['Pendiente','Conforme','Observado','Bloqueado','Anulado'],reclamo:['Abierto','En seguimiento','Cerrado','Anulado']};
const transitions={
 despacho:['Pendiente>Revisión','Pendiente>Aprobado','Pendiente>Observado','Pendiente>Bloqueado','Revisión>Aprobado','Revisión>Observado','Revisión>Bloqueado','Aprobado>Despachado','Aprobado>Observado','Aprobado>Bloqueado','Observado>Revisión','Observado>Aprobado','Observado>Bloqueado','Bloqueado>Revisión'],
 recepcion:['Pendiente>Conforme','Pendiente>Conforme con observación','Pendiente>Bloqueado','Pendiente>Rechazado','Conforme>Conforme con observación','Conforme>Bloqueado','Conforme con observación>Conforme','Conforme con observación>Bloqueado','Bloqueado>Pendiente','Bloqueado>Rechazado','Rechazado>Rechazado'],
 retail:['Pendiente>Conforme','Pendiente>Observado','Pendiente>Bloqueado','Conforme>Observado','Conforme>Bloqueado','Observado>Conforme','Observado>Bloqueado','Bloqueado>Pendiente'],
 // Reclamos a proveedores (RG-CL-114): se abren, se siguen y se cierran con la respuesta del proveedor; un cierre puede reabrirse.
 reclamo:['Abierto>En seguimiento','Abierto>Cerrado','En seguimiento>Abierto','En seguimiento>Cerrado','Cerrado>En seguimiento']
};
const publicCollections=new Set(['qualityRecords','qualityRequirements','vidaUtilReportes','vidaUtilLevantamientos','documentosGenerados','aqlInspections','qualityEvidence','piscinasEventos','nscEventos','qualityAudit','systemCatalog','systemStatus','receptionAnalyses','receptionImports','receptionOriginals','qualityFiles']);
export function canReadCollection(collection,user,id){
 if(publicCollections.has(collection))return true;
 if(collection==='borradoresUsuarios')return id===undefined||id===user.uid;
 if(collection==='mailInbox')return writer(user);
 // Registro de errores de la app (16-11-2026): lo leen Calidad y Administración.
 if(collection==='appErrors')return writer(user);
 if(collection==='mailProcessing'||collection==='records'||collection.startsWith('records/'))return admin(user);
 if(/^qualityFiles\/[^/]+\/chunks$/.test(collection))return true;
 return false;
}
export function requireRead(collection,user,id){requireRule(canReadCollection(collection,user,id),'Collection not authorized',403);}

async function validDispatch(r,user,lookup,now){
 if(!['Aprobado','Despachado'].includes(r.estado))return;
 requireRule(['nacional','exportacion'].includes(r.kind),'Invalid dispatch kind');
 for(const [key,max] of [['cliente',250],['documentoFinal',200],['condiciones',2000],['revisadoPor',250],['fechaFinal',20]])requireRule(text(r[key],max),'Missing dispatch '+key);
 requireRule(text(r.kind==='nacional'?r.ovNumero:r.documento,r.kind==='nacional'?160:200),'Dispatch source document required');
 requireRule(Array.isArray(r.items)&&r.items.length>0&&r.items.length<=3,'Dispatch requires 1–3 items');
 for(const item of r.items){
  requireRule(map(item)&&text(item.producto,250)&&text(item.lote,160)&&number(item.cantidad)&&item.cantidad>0&&item.resultado==='Conforme','Nonconforming dispatch item');
  const start=millis(item.elaboracionAt),end=millis(item.vencimientoAt),minimum=item.vidaMin;
  requireRule(Number.isFinite(start)&&Number.isFinite(end)&&end>start&&number(minimum)&&minimum>=60&&minimum<=100,'Invalid shelf-life dates');
  if(text(item.requirementId,240)){
   const requirement=await lookup('qualityRequirements',item.requirementId);
   requireRule(requirement&&requirement.vidaMin===minimum&&requirement.cliente===r.cliente&&(!requirement.producto||requirement.producto===item.producto),'Shelf-life requirement mismatch');
  }else requireRule(minimum===60,'Default shelf life must be 60 percent');
  requireRule((end-Date.parse(now))*100>=(end-start)*minimum||exception(r.lifeException,user),'Insufficient remaining shelf life');
  if(r.kind==='nacional'){
   const inspection=text(item.aqlInspectionId,160)?await lookup('aqlInspections',item.aqlInspectionId):null;
   requireRule(item.aqlResultado==='ACEPTAR'&&inspection?.final===true&&inspection.catalogVersion==='NCH44-ISO2859-1-v2-20261008'&&inspection.overall==='ACEPTAR'&&inspection.ownerUid===r.ownerUid&&inspection.product===item.producto&&inspection.batch===item.lote,'Valid accepted AQL inspection required');
  }
 }
 if(r.kind==='exportacion'){
  requireRule(number(r.pesoNominal)&&r.pesoNominal>0&&number(r.pesoTolerancia)&&r.pesoTolerancia>=0&&r.pesoTolerancia<=r.pesoNominal,'Invalid weight limits');
  requireRule(Array.isArray(r.controlPesos)&&r.controlPesos.length>0&&r.controlPesos.length<=25,'Weight controls required');
  for(const row of r.controlPesos)requireRule(map(row)&&number(row.peso)&&row.peso>0&&row.peso<=1000000&&row.peso>=r.pesoNominal-r.pesoTolerancia&&row.peso<=r.pesoNominal+r.pesoTolerancia&&row.resultado==='Cumple','Weight outside allowed range');
 }
}
async function evidenceRef(id,record,section,item,lookup){
 if(!text(id,240))return false;
 const e=await lookup('qualityEvidence',id);
 return e?.entityCollection==='qualityRecords'&&e.entityId===record&&e.section===section&&e.status==='respaldada'&&(!item||e.item===item);
}
async function validRetail(r,lookup){
 for(const [key,max] of [['productor',250],['fechaProceso',20],['productoVariedad',250],['lote',160],['cliente',250],['tipoEnvase',100],['realizadoPor',250]])requireRule(text(r[key],max),'Missing retail '+key);
 requireRule(Array.isArray(r.controls)&&r.controls.length>0&&r.controls.length<=25,'Retail controls required');
 for(const [index,row] of r.controls.entries()){
  requireRule(map(row)&&text(row.hora,10)&&['Conforme','Observado','No conforme'].includes(row.estado),'Invalid retail control');
  if(row.estado==='No conforme'||['materiaPrima','sellado','rotulado','fechaEnvasado','fechaVencimiento'].some(k=>row[k]==='N/C'))requireRule(text(row.accionCorrectiva,2000)&&await evidenceRef(row.evidenceId,r.id,'control',index+1,lookup),'Corrective action and evidence required');
 }
 if(!['Pendiente','Anulado'].includes(r.estado)){
  requireRule(map(r.evidenceManifest),'Retail evidence manifest required');
  for(const section of ['fotoProducto','fotoEnvase','fotoFruta','fotoPesos','fotoFormato','fotoCajasPT','fotoEtiquetas'])requireRule(await evidenceRef(r.evidenceManifest[section],r.id,section,0,lookup),'Missing retail evidence '+section);
 }
}
function reviewPolicy(before,after,user){
 const keys=changed(before,after),previous=before.revisionEvidencia||{},next=after.revisionEvidencia||{},oldHistory=before.historialRevisionEvidencia||[],newHistory=after.historialRevisionEvidencia||[];
 requireRule(hasAll(after.evidenciasRetiradas||[],before.evidenciasRetiradas||[]),'Retired evidence history is append-only',403);
 if(keys.includes('evidenciasRetiradas')&&conforms(before))requireRule(admin(user),'Administrator required to retire conforming evidence',403);
 if(!keys.includes('revisionEvidencia')&&same(oldHistory,newHistory))return;
 requireRule(admin(user),'Administrator required for evidence review',403);
 const priorAuthors=previous.autores||[person(previous.por||'')],me=person(user.email);
 if(next.pendiente===true){requireRule(same(newHistory,oldHistory)&&next.por===user.email&&Array.isArray(next.autores)&&next.autores.length<=50&&next.autores.includes(me)&&(previous.pendiente!==true||hasAll(next.autores,priorAuthors)),'Invalid evidence review authors',403);return;}
 requireRule(previous.pendiente===true&&next.pendiente===false&&!priorAuthors.includes(me)&&next.revisadoPor===user.email&&text(next.resultado,2000)&&['por','archivo','motivo','autores'].every(k=>same(next[k],previous[k]))&&same(newHistory,[...oldHistory,next]),'Independent evidence reviewer required',403);
}
async function validRecord(before,data,user,lookup,now){
 requireRule(stateLists[data.type]?.includes(data.estado),'Invalid record type or state');
 if(!before){
  requireRule(data.revision===1&&!['Despachado','Anulado'].includes(data.estado)&&(!['despacho','retail'].includes(data.type)||data.estado==='Pendiente'),'Invalid initial state');
  requireRule(!['revisionEvidencia','historialRevisionEvidencia','evidenciasRetiradas'].some(k=>Object.hasOwn(data,k)),'Review history cannot be supplied at creation');
 }else{
  requireRule(!['Despachado','Anulado'].includes(before.estado),'Closed records are immutable',409);
  for(const key of ['createdAt','createdBy','ownerUid','auditTrail','type'])requireRule(same(before[key],data[key]),'Protected record field: '+key,403);
  requireRule(Number.isSafeInteger(data.revision)&&data.revision===Number(before.revision||0)+1,'Record revision conflict',409);
  if(!before.estado)requireRule(admin(user)&&data.estado==='Pendiente','Legacy state repair requires Administrator',403);
  else if(data.estado==='Anulado')requireRule(admin(user),'Only Administrator may annul',403);
  else requireRule(before.estado===data.estado||transitions[data.type].includes(before.estado+'>'+data.estado),'Invalid state transition',409);
  reviewPolicy(before,data,user);
 }
 if(data.estado==='Anulado')requireRule(admin(user)&&text(data.motivoAnulacion,1000),'Annulment requires an Administrator and reason',403);
 if(data.lifeException!=null&&(!before||!same(before.lifeException,data.lifeException)))requireRule(exception(data.lifeException,user),'Invalid shelf-life exception',403);
 requireRule((!conforms(before)&&!['Conforme','Conforme con observación'].includes(data.estado))||data.conformado===true,'Conforming flag cannot be cleared',403);
 const metadata=new Set(['revision','updatedAtServer','updatedBy','lastAuditId','revisionEvidencia','historialRevisionEvidencia','evidenciasRetiradas','conformado','anuladoPor','anuladoAt','motivoAnulacion','fechaAnulacion','observaciones']);
 if(before&&changed(before,data).every(k=>metadata.has(k)))return;
 if(data.type==='recepcion'){
  if(['rg-cl-001','rg-cl-063','rg-cl-048'].includes(data.kind)){requireRule(['Pendiente','Anulado'].includes(data.estado),'Official forms are saved as drafts');return;}
  requireRule(['fruta','materiales'].includes(data.kind),'Invalid reception kind');
  for(const [key,max] of [['fecha',20],['proveedor',250],['producto',250],['lote',160],['fechaElaboracion',20],['fechaVencimiento',20]])requireRule(text(data[key],max),'Missing reception '+key);
  for(const key of ['cantidadEsperada','cantidadRecibida'])if(data[key]!==undefined&&data[key]!=='')requireRule(number(data[key])&&data[key]>=0,'Invalid reception quantity');
 }else if(data.type==='reclamo'){
  requireRule(/^\d{1,4}-\d{4}$/.test(String(data.numero||'')),'Invalid claim number');
  requireRule(/^\d{4}-\d{2}-\d{2}$/.test(String(data.fecha||'')),'Missing claim fecha');
  for(const [key,max] of [['proveedor',250],['producto',250],['descripcion',8000]])requireRule(text(data[key],max),'Missing claim '+key);
  if(data.estado==='Cerrado')requireRule(/^\d{4}-\d{2}-\d{2}$/.test(String(data.fechaCierre||'')),'Closing date required');
  if(data.empresa!==undefined)requireRule(['ACC Global Food','ACC Commerce'].includes(data.empresa),'Invalid claim company');
 }else if(data.type==='despacho')await validDispatch(data,user,lookup,now);
 else await validRetail(data,lookup);
}
async function validAql(data,lookup){
 requireRule(data.final===true&&data.revision===1&&data.catalogVersion==='NCH44-ISO2859-1-v2-20261008'&&text(data.product,250)&&text(data.batch,160)&&Number.isInteger(data.lot)&&data.lot>=2,'Invalid AQL metadata');
 requireRule(['I','II','III','S-1','S-2','S-3','S-4'].includes(data.level)&&['Normal','Rigurosa','Reducida'].includes(data.type)&&/^(?:[0-9]|1[0-4])$/.test(data.rangeKey),'Invalid AQL plan identity');
 const catalog=await lookup('systemCatalog',`nch44-plan-${data.type}-${data.level}-${data.rangeKey}`);
 requireRule(catalog?.kind==='nch44-plan-set'&&catalog.version===data.catalogVersion&&catalog.checksum==='507f31ace047b30d20678147e63809223d97526661468be9ac404e6ddc4f8521'&&catalog.type===data.type&&catalog.level===data.level&&catalog.rangeKey===data.rangeKey&&data.lot>=catalog.minLot&&data.lot<=catalog.maxLot,'AQL catalog mismatch');
 for(const key of ['plans','counts','decisions'])requireRule(map(data[key])&&Object.keys(data[key]).length===3&&['critical','major','minor'].every(k=>Object.hasOwn(data[key],k)),'Invalid AQL results');
 for(const key of ['critical','major','minor']){
  const expected=catalog.plans?.[data[key]],plan=data.plans[key],count=data.counts[key];
  requireRule(typeof data[key]==='string'&&map(expected)&&map(plan)&&plan.letter===catalog.letter&&plan.sourceLetter===expected.sourceLetter&&plan.sample===Math.min(data.lot,expected.sample)&&plan.ac===expected.ac&&plan.re===expected.re,'AQL plan was altered');
  requireRule(Number.isInteger(count)&&count>=0&&count<=plan.sample&&data.decisions[key]===(count<=plan.ac?'ACEPTAR':'RECHAZAR'),'Invalid AQL decision');
 }
 requireRule(data.overall===(Object.values(data.decisions).includes('RECHAZAR')?'RECHAZAR':'ACEPTAR'),'Invalid overall AQL decision');
}
export async function validateDocument({collection,id,before,data,user,lookup,now}){
 requireRule(map(data),'Document must be an object');
 let nodes=0;const inspect=(value,depth)=>{requireRule(depth<=40&&++nodes<=100000,'Document is too complex');if(value&&typeof value==='object')for(const [key,item] of Object.entries(value)){requireRule(!['__proto__','constructor','prototype'].includes(key),'Reserved document key');inspect(item,depth+1);}};inspect(data,0);
 if(collection==='borradoresUsuarios'){requireRule(id===user.uid,'Private draft owner mismatch',403);return;}
 requireRule(writer(user),'Read-only role',403);
 if(collection==='qualityRecords'){await validRecord(before,data,user,lookup,now);return;}
 if(['qualityRequirements','vidaUtilReportes','vidaUtilLevantamientos','documentosGenerados'].includes(collection)){
  if(before){for(const key of ['ownerUid','createdBy','createdAtServer'])requireRule(same(before[key],data[key]),'Protected author metadata',403);if(['vidaUtilReportes','documentosGenerados'].includes(collection))requireRule(admin(user)||before.ownerUid===user.uid,'Document owner required',403);}
  if(collection==='qualityRequirements')requireRule(text(data.cliente,250)&&number(data.vidaMin)&&data.vidaMin>=60&&data.vidaMin<=100,'Invalid shelf-life requirement');return;
 }
 if(collection==='aqlInspections'){requireRule(!before,'Final AQL inspections are immutable',409);await validAql(data,lookup);return;}
 if(collection==='piscinasEventos'){requireRule(!before&&data.owner===user.uid,'Pool events are append-only and user-owned',403);return;}
 // Proceso NSC en vivo (RG-CL-048): eventos solo se agregan; correcciones y anulaciones referencian al evento anterior.
 if(collection==='nscEventos'){requireRule(!before&&data.owner===user.uid&&['proceso','analisis','pesaje','anulacion'].includes(data.kind)&&text(data.proceso,40)&&map(data.data),'NSC events are append-only, user-owned and typed',403);return;}
 if(collection==='qualityEvidence'){
  requireRule(['qualityRecords','qualityRequirements','vidaUtilLevantamientos','aqlInspections','piscinasEventos'].includes(data.entityCollection)&&text(data.entityId,200),'Invalid evidence parent');
  const parent=await lookup(data.entityCollection,data.entityId);requireRule(parent,'Evidence parent does not exist',409);
  const owner=data.entityCollection==='piscinasEventos'?parent.owner:parent.ownerUid;
  requireRule(admin(user)||owner===user.uid||['qualityRequirements','vidaUtilLevantamientos'].includes(data.entityCollection)||(data.entityCollection==='qualityRecords'&&!['Despachado','Anulado'].includes(parent.estado)),'Evidence parent not editable',403);
  if(!before){requireRule(typeof data.storageRef==='string'&&/^neon:[0-9a-f-]{36}$/.test(data.storageRef),'Verified Neon file required');return;}
  requireRule(admin(user)||before.ownerUid===user.uid,'Evidence owner required',403);
  requireRule(before.entityCollection!=='aqlInspections'&&(before.status||'respaldada')==='respaldada','Evidence is immutable',409);
  if(before.entityCollection==='qualityRecords'){requireRule(!['Despachado','Anulado'].includes(parent.estado),'Closed evidence is immutable',409);if(conforms(parent))requireRule(admin(user)&&parent.revisionEvidencia?.pendiente===true&&parent.revisionEvidencia?.por===user.email,'Conforming evidence requires review exception',403);}
  requireRule(changed(before,data).every(k=>['status','removedAt','removedBy','removeReason','lastAuditId'].includes(k))&&['retirada','reemplazada'].includes(data.status)&&text(data.removeReason,1000),'Invalid evidence retirement');return;
 }
 if(collection==='receptionOriginals'){requireRule(!before&&/^[0-9a-f]{64}$/.test(data.sha256)&&text(data.name,240)&&Number.isInteger(data.size)&&data.size>0&&data.size<=20971520&&data.ownerUid===user.uid&&id===user.uid+'_'+data.sha256,'Immutable source manifest required');return;}
 // Registro de errores: solo se agrega, nunca se edita; queda a nombre de quien lo vio.
 if(collection==='appErrors'){requireRule(!before&&/^err_\d{13}_[a-z0-9]{6,12}$/.test(id)&&text(data.modulo,60)&&text(data.mensaje,600)&&data.usuario===user.email&&(data.detalle===undefined||typeof data.detalle==='string'&&data.detalle.length<=2000)&&['archivo','hoja','lote','codigo'].every(k=>data[k]===undefined||typeof data[k]==='string'&&data[k].length<=250),'Invalid error log entry');return;}
 // Acceso de clientes externos (NDS, etc.): mailProcessing/accesoCliente_<correo>; solo la Administración (lectura de mailProcessing ya es solo Administración).
 if(collection==='mailProcessing'&&String(id).startsWith('accesoCliente_')){requireRule(admin(user)&&/^accesoCliente_[^@\s/]+@[^@\s/]+\.[^@\s/]+$/.test(id)&&id===id.toLowerCase()&&text(data.cliente,120)&&typeof data.activo==='boolean'&&data.updatedBy===user.email&&Object.keys(data).every(k=>['cliente','activo','updatedBy','updatedAt'].includes(k)),'Invalid client access',403);return;}
 if(collection==='receptionImports'){requireRule(!before&&text(data.sha256,64)&&/^[0-9a-f]{64}$/.test(data.sha256),'Immutable import manifest required');return;}
 if(collection==='receptionAnalyses'){requireRule(/^\d{3,8}$/.test(data.lote)&&/^20\d\d-\d\d-\d\d$/.test(data.fecha)&&data.source?.format==='RG-CL-001'&&/^[0-9a-f]{64}$/.test(data.source?.sha256)&&text(data.source?.hoja,100)&&data.schemaVersion===1,'Invalid reception analysis');requireRule(data.updatedBy===user.email,'Analysis actor mismatch',403);if(before)requireRule(data.ownerEmail===before.ownerEmail&&same(data.createdAt,before.createdAt),'Protected analysis authorship',403);else requireRule(data.ownerEmail===user.email,'Analysis author mismatch',403);return;}
 // Catalogs are imported from the reviewed source. No browser may alter grading plans.
 fail('Collection is not writable',403);
}
