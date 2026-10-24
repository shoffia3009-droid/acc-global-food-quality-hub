// ACC Global Food Quality Hub — motor experto de Calidad e Inocuidad
// Regla: una fuente de referencia no equivale por sí sola a cumplimiento.
// Para una conclusión regulatoria vigente se debe verificar el texto oficial aplicable.

export const REGULATORY_SOURCES = [
  {id:'rsa',name:'RSA Chile · DS 977/96',jurisdiction:'Chile',authority:'Ministerio de Salud',url:'https://www.minsal.cl/reglamento-sanitario-de-los-alimentos/',topics:['rsa','chile','ds 977','microbiologia','rotulado','alimentos']},
  {id:'codex',name:'Codex Alimentarius FAO/WHO',jurisdiction:'Internacional',authority:'FAO / WHO',url:'https://www.fao.org/fao-who-codexalimentarius/',topics:['codex','haccp','higiene','contaminantes','aditivos','pesticidas','etiquetado','muestreo']},
  {id:'eu',name:'Food Safety · European Commission',jurisdiction:'Unión Europea',authority:'European Commission',url:'https://food.ec.europa.eu/food-safety_en',topics:['ue','union europea','europa','higiene','microbiologia','contaminantes','residuos','etiquetado']},
  {id:'eurlex',name:'EUR-Lex',jurisdiction:'Unión Europea',authority:'European Union',url:'https://eur-lex.europa.eu/',topics:['reglamento','ue','union europea','eur-lex','legislacion']},
  {id:'anvisa',name:'ANVISA · Alimentos',jurisdiction:'Brasil',authority:'Agência Nacional de Vigilância Sanitária',url:'https://www.gov.br/anvisa/pt-br/assuntos/alimentos',topics:['anvisa','brasil','rotulagem','microbiologia','contaminantes']},
  {id:'fda',name:'FDA · Food',jurisdiction:'Estados Unidos',authority:'U.S. Food and Drug Administration',url:'https://www.fda.gov/food',topics:['fda','fsma','eeuu','estados unidos','food safety','labeling']},
  {id:'brcgs',name:'BRCGS Food Safety',jurisdiction:'Certificación',authority:'BRCGS',url:'https://www.brcgs.com/our-standards/food-safety/',topics:['brc','brcgs','auditoria','food safety','certificacion']},
  {id:'inn',name:'INN · Normas Chilenas',jurisdiction:'Chile',authority:'Instituto Nacional de Normalización',url:'https://www.inn.cl/',topics:['nch','inn','norma chilena','aql','muestreo']}
];

const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export function matchRegulatorySources(question=''){
  const q=norm(question);
  return REGULATORY_SOURCES.filter(s=>s.topics.some(t=>q.includes(norm(t))));
}
export function buildExpertAnswer(question='', snapshot={}){
  const q=norm(question), sources=matchRegulatorySources(question);
  const lines=(items,formatter,empty='Sin registros que coincidan.')=>items?.length?items.map((x,i)=>`${i+1}. ${formatter(x)}`).join('\n'):empty;
  if(/vida util|vida útil|venc|caduc/.test(q)){
    return {type:'operational',title:'Vida útil · revisión operativa',body:`Registros de vida útil: ${snapshot.life||0}\nAlertas: ${snapshot.lifeAlertCount||0}\n${lines(snapshot.lifeAlerts,x=>`${x.product||'Producto'} · lote ${x.lot||'s/i'}${Number.isFinite(x.days)?` · ${x.days} día(s)`:''}${x.client?` · cliente ${x.client}`:''}`)}`,sources:[],caveat:'Usa los datos actualmente sincronizados en el Quality Hub.'};
  }
  if(/aql|muestreo|rechaz/.test(q)){
    return {type:'operational',title:'AQL · control de inspecciones',body:`Inspecciones guardadas: ${snapshot.aql||0}\nRechazadas: ${snapshot.aqlRejectedCount||0}\n${lines(snapshot.aqlRejected,x=>`${x.product||'Producto'} · lote ${x.batch||x.lot||'s/i'} · Nivel ${x.level||'s/i'} · ${x.type||''}`)}`,sources:[],caveat:'El cálculo AQL se realiza en el módulo AQL con la tabla NCh 44 / ISO 2859-1 cargada en el sistema.'};
  }
  if(/\bov\b|orden de venta|ordenes de venta|órdenes de venta/.test(q)){
    return {type:'operational',title:'Órdenes de venta disponibles',body:`OV encontradas: ${snapshot.ov||0}\n${lines(snapshot.ovs,x=>`${x.number||'OV'} · ${x.from||'sin remitente'} · ${x.subject||''}`)}`,sources:[],caveat:'La bandeja depende del buzón central configurado y de los remitentes autorizados.'};
  }
  if(/bloque|pendiente|registro|atencion hoy|atención hoy|aplicacion|aplicación|sistema|audita|estado/.test(q)){
    const issues=[];
    if(snapshot.pending>0)issues.push(`${snapshot.pending} registro(s) pendiente(s)`);
    if(snapshot.blocked>0)issues.push(`${snapshot.blocked} registro(s) bloqueado(s)/rechazado(s)`);
    if(snapshot.lifeAlertCount>0)issues.push(`${snapshot.lifeAlertCount} alerta(s) de vida útil`);
    if(snapshot.aqlRejectedCount>0)issues.push(`${snapshot.aqlRejectedCount} inspección(es) AQL rechazada(s)`);
    if(snapshot.pendingSync>0)issues.push(`${snapshot.pendingSync} evidencia(s) pendiente(s) de respaldo`);
    if(snapshot.online===false)issues.push('equipo offline');
    return {type:'system-audit',title:'Control del Quality Hub',body:[
      `Recepciones: ${snapshot.receipts||0} · Despachos: ${snapshot.dispatches||0} · OV: ${snapshot.ov||0}`,
      `Pendientes: ${snapshot.pending||0} · Bloqueados/Rechazados: ${snapshot.blocked||0}`,
      `Vida útil en alerta: ${snapshot.lifeAlertCount||0} · AQL rechazados: ${snapshot.aqlRejectedCount||0}`,
      `Evidencias sin respaldo: ${snapshot.pendingSync||0} · Conectividad: ${snapshot.online===false?'offline':'en línea'}`,
      issues.length?`Atención: ${issues.join('; ')}`:'No se detectan alertas operativas en los datos cargados.',
      snapshot.blockedItems?.length?'\nBloqueados/Rechazados:\n'+lines(snapshot.blockedItems,x=>`${x.type||'Registro'} · ${x.product||'Producto'} · lote ${x.lot||'s/i'} · ${x.status||''}`):'',
      snapshot.pendingItems?.length?'\nPendientes:\n'+lines(snapshot.pendingItems,x=>`${x.type||'Registro'} · ${x.product||'Producto'} · lote ${x.lot||'s/i'} · ${x.status||''}`):''
    ].filter(Boolean).join('\n'),sources:[],caveat:'Este asistente analiza la información sincronizada en la aplicación. No modifica ni libera registros automáticamente.'};
  }
  return {
    type:'regulatory',
    title:sources.length?'Fuentes oficiales aplicables a verificar':'Consulta técnica de Calidad e Inocuidad',
    body:sources.length
      ? 'La consulta requiere revisión del requisito vigente según producto, mercado, proceso y fecha. No se debe concluir cumplimiento hasta contrastar el texto aplicable y la evidencia de planta.'
      : 'Puedo revisar datos operativos del Quality Hub (vida útil, AQL, OV, pendientes y bloqueados) o ayudarte a identificar la fuente normativa que corresponde a una consulta técnica.',
    sources,
    caveat:'Separar siempre: requisito legal · norma/certificación · requisito de cliente · recomendación técnica.'
  };
}