// Bandeja de revisión de la Jefatura de Calidad (09-11-2026).
// Reúne en un solo lugar lo que hay que revisar, firmar y decidir, y las alertas que requieren acción.
// La decisión usa SOLO los cambios de estado que el servidor ya permite (backend/data-policy.mjs → transitions).
// Nada se decide solo: la app propone y la persona firma.

export const POLICY={vidaMinimaRecepcion:60,diasLaboratorio:30,fuente:'Regla interna ACC Global Food (Jefatura de Calidad, 09-11-2026)'};
// Liberar / Retener / Rechazar según el tipo de registro y su estado actual.
export const DECISIONS={
 recepcion:{liberar:'Conforme',liberarObs:'Conforme con observación',retener:'Bloqueado',rechazar:'Rechazado'},
 despacho:{liberar:'Aprobado',observar:'Observado',retener:'Bloqueado'},
 retail:{liberar:'Conforme',observar:'Observado',retener:'Bloqueado'}
};
const TRANSITIONS={
 despacho:['Pendiente>Revisión','Pendiente>Aprobado','Pendiente>Observado','Pendiente>Bloqueado','Revisión>Aprobado','Revisión>Observado','Revisión>Bloqueado','Aprobado>Despachado','Aprobado>Observado','Aprobado>Bloqueado','Observado>Revisión','Observado>Aprobado','Observado>Bloqueado','Bloqueado>Revisión'],
 recepcion:['Pendiente>Conforme','Pendiente>Conforme con observación','Pendiente>Bloqueado','Pendiente>Rechazado','Conforme>Conforme con observación','Conforme>Bloqueado','Conforme con observación>Conforme','Conforme con observación>Bloqueado','Bloqueado>Pendiente','Bloqueado>Rechazado','Rechazado>Rechazado'],
 retail:['Pendiente>Conforme','Pendiente>Observado','Pendiente>Bloqueado','Conforme>Observado','Conforme>Bloqueado','Observado>Conforme','Observado>Bloqueado','Bloqueado>Pendiente']
};
// Planillas oficiales: el servidor las guarda siempre como borrador («Pendiente»); la decisión se firma aparte (decisionLote).
export const OFFICIAL=['rg-cl-001','rg-cl-063'];
export const isOfficial=r=>r?.type==='recepcion'&&OFFICIAL.includes(r.kind);
export function allowedDecisions(r){if(isOfficial(r))return r.estado==='Pendiente'?Object.entries(DECISIONS.recepcion).map(([key,to])=>({key,to,soloDecision:true})):[];const map=DECISIONS[r?.type]||{};return Object.entries(map).filter(([,to])=>to===r.estado||TRANSITIONS[r.type]?.includes(`${r.estado}>${to}`)).filter(([,to])=>to!==r.estado).map(([k,to])=>({key:k,to}))}
export const needsReason=key=>['retener','rechazar','observar','liberarObs'].includes(key);

const DAY=86400000;
const iso=v=>typeof v==='string'?v.slice(0,10):'';
const daysBetween=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/DAY);
const num=v=>{if(v===null||v===undefined||String(v).trim()==='')return null;const n=Number(String(v).replace(',','.'));return Number.isFinite(n)?n:null};

// Vida útil de un ítem: % restante y días al vencimiento, a una fecha de control.
export function lifeInfo(elab,venc,control){
 const e=iso(elab),v=iso(venc),c=iso(control);if(!v||!c)return null;
 const left=daysBetween(c,v);const total=e?daysBetween(e,v):null;
 return {dias:left,pct:total&&total>0?Math.round(left*1000/total)/10:null};
}

// Alertas por registro (cada una con su motivo escrito y la regla que la origina).
export function recordAlerts(r,today){
 const out=[];const add=(nivel,texto,regla)=>out.push({nivel,texto,regla});
 if(r?.kind==='rg-cl-001'){const h=num(r.rg001_humedadFinal);if(h!==null&&(h<4||h>5))add('rojo',`Humedad final ${String(h).replace('.',',')} %, fuera de 4–5 %`,'Tolerancia impresa en la planilla RG-CL-001')}
 if(r?.kind==='rg-cl-063'){const h=num(r.humedadPepa);if(h!==null&&(h<5||h>6))add('rojo',`Humedad pepa ${String(h).replace('.',',')} %, fuera de 5–6 %`,'Tolerancia impresa en la planilla RG-CL-063')}
 // Vida útil en recepción: % restante a la fecha de recepción contra el mínimo interno.
 if(r?.type==='recepcion'&&(r.fechaVencimiento||r.vencimiento)){const l=lifeInfo(r.fechaElaboracion||r.elaboracion,r.fechaVencimiento||r.vencimiento,r.fecha||today);
  if(l?.pct!==null&&l?.pct!==undefined&&l.pct<POLICY.vidaMinimaRecepcion)add('rojo',`Vida útil al recibir ${String(l.pct).replace('.',',')} %, bajo el mínimo de ${POLICY.vidaMinimaRecepcion} %`,POLICY.fuente)}
 // Lotes con vencimiento: aviso de laboratorio a 30 días o menos.
 const lots=[];if(r?.fechaVencimiento||r?.vencimiento)lots.push({lote:r.lote,producto:r.producto,venc:r.fechaVencimiento||r.vencimiento});for(const it of Array.isArray(r?.items)?r.items:[])if(it?.vencimiento)lots.push({lote:it.lote,producto:it.producto,venc:it.vencimiento});
 for(const x of lots){const l=lifeInfo(null,x.venc,today);if(!l)continue;if(l.dias<0)add('rojo',`${x.producto||'Producto'} lote ${x.lote||'—'} vencido hace ${-l.dias} día(s)`,POLICY.fuente);else if(l.dias<=POLICY.diasLaboratorio&&!r.muestraLaboratorio)add('ambar',`${x.producto||'Producto'} lote ${x.lote||'—'}: vence en ${l.dias} día(s) → enviar muestra a laboratorio para evaluar extensión`,POLICY.fuente)}
 return out;
}

const OPEN={recepcion:['Pendiente'],despacho:['Pendiente','Revisión','Observado'],retail:['Pendiente','Observado']};
// Bandeja: por firmar (abiertos), alertas activas y firmados recientes.
export function buildInbox(records,{today,me=''}={}){
 const list=(Array.isArray(records)?records:[]).filter(r=>r&&r.eliminado!==true&&r.estado!=='Anulado');
 const porFirmar=[],alertas=[],firmados=[];
 for(const r of list){
  const a=recordAlerts(r,today);
  if(OPEN[r.type]?.includes(r.estado)&&!(isOfficial(r)&&r.decisionLote))porFirmar.push({record:r,alerts:a,propio:Boolean(me)&&String(r.createdBy||'').toLowerCase()===me.toLowerCase()});
  else if(a.length&&!['Rechazado','Despachado'].includes(r.estado)&&r.decisionLote!=='Rechazado')alertas.push({record:r,alerts:a});
  if(r.firma?.fecha&&today&&daysBetween(iso(r.firma.fecha),today)<=7)firmados.push(r);
 }
 const order=x=>(x.alerts.some(a=>a.nivel==='rojo')?0:x.alerts.length?1:2);
 porFirmar.sort((a,b)=>order(a)-order(b)||String(a.record.fecha||'').localeCompare(String(b.record.fecha||'')));
 alertas.sort((a,b)=>order(a)-order(b));
 firmados.sort((a,b)=>String(b.firma.fecha).localeCompare(String(a.firma.fecha)));
 return {porFirmar,alertas,firmados,rojos:[...porFirmar,...alertas].filter(x=>x.alerts.some(a=>a.nivel==='rojo')).length};
}

// Registro firmado: estado nuevo + firma + historial (el servidor agrega autor y campos modificados a la auditoría).
export function signDecision(r,{key,motivo='',user,name,now=new Date().toISOString()}){
 const d=allowedDecisions(r).find(x=>x.key===key);if(!d)throw new Error('Esa decisión no está permitida para el estado actual del registro.');
 if(needsReason(key)&&!String(motivo).trim())throw new Error('Escriba el motivo de la decisión.');
 const firma={por:user,nombre:name||user,fecha:now,decision:key,estadoAnterior:r.decisionLote||r.estado,estadoNuevo:d.to,motivo:String(motivo).trim().slice(0,1000),...(d.soloDecision?{soloDecision:true}:{})};
 const historialFirmas=[...(Array.isArray(r.historialFirmas)?r.historialFirmas:[]),firma];
 if(d.soloDecision)return {...r,decisionLote:d.to,firma,historialFirmas};
 return {...r,estado:d.to,firma,historialFirmas,...(['Conforme','Conforme con observación'].includes(d.to)?{conformado:true}:{})};
}
