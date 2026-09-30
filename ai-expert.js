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
  if(/aplicacion|sistema|audita|pendiente|atencion hoy|estado/.test(q)){
    const issues=[];
    if(snapshot.pending>0)issues.push(snapshot.pending+' registro(s) pendiente(s) o en borrador');
    if(snapshot.blocked>0)issues.push(snapshot.blocked+' registro(s) marcado(s) como bloqueado(s)');
    if(snapshot.online===false)issues.push('equipo trabajando offline');
    return {
      type:'system-audit',
      title:'Control del Quality Hub',
      body:[
        'Registros disponibles: '+(snapshot.records||0),
        'Pendientes/borrador: '+(snapshot.pending||0),
        'Bloqueados detectados: '+(snapshot.blocked||0),
        'Vida útil: '+(snapshot.life||0)+' registro(s)',
        'Requisitos: '+(snapshot.requirements||0)+' registro(s)',
        'Conectividad: '+(snapshot.online===false?'offline':'en línea'),
        issues.length?'Atención: '+issues.join('; '):'No se detectan alertas en este resumen local.'
      ].join('\n'),
      sources:[], caveat:'Este es un control de los datos disponibles en la aplicación; no reemplaza la revisión de evidencia de cada módulo.'
    };
  }
  return {
    type:'regulatory',
    title:sources.length?'Fuentes oficiales aplicables a verificar':'Consulta técnica de Calidad e Inocuidad',
    body:sources.length
      ? 'La consulta requiere revisión del requisito vigente según producto, mercado, proceso y fecha. No se debe concluir cumplimiento hasta contrastar el texto aplicable y la evidencia de planta.'
      : 'Primero se debe identificar producto/proceso, mercado o jurisdicción y requisito. Si la respuesta depende de regulación vigente, se debe verificar la fuente oficial antes de concluir.',
    sources,
    caveat:'Separar siempre: requisito legal · norma/certificación · requisito de cliente · recomendación técnica.'
  };
}
