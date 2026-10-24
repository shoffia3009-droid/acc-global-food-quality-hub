// Motor AQL — NCh 44 / ISO 2859-1, planes simples por atributos.
const LETTERS=['A','B','C','D','E','F','G','H','J','K','L','M','N','P','Q','R','S'];
function validateBase(data,lot,level,type){
 const n=Number(lot);if(!Number.isInteger(n)||n<2)throw new Error('El tamaño de lote debe ser un entero igual o mayor que 2.');
 if(!data?.ranges||!data?.masters)throw new Error('No se cargó la tabla AQL. Recargue la aplicación.');
 const range=data.ranges.find(r=>n>=r.min&&n<=r.max),letter=range?.[level],table=data.masters[type];
 if(!letter||!table)throw new Error('Nivel, tipo de inspección o lote fuera de la tabla disponible.');
 return {letter,table};
}
function explicitPlan(table,letter,aql){
 const row=table[letter],cell=row?.cells?.[String(aql)] ?? Object.entries(row?.cells||{}).find(([k])=>Number(k)===Number(aql))?.[1];
 if(!row||!cell)return null;const sample=row.sample;
 if(!Number.isInteger(sample)||!Number.isInteger(cell.ac)||!Number.isInteger(cell.re)||cell.re!==cell.ac+1)throw new Error('Plan incompleto: revise la tabla de referencia.');
 return {letter,sample,ac:cell.ac,re:cell.re,sourceLetter:letter,adjusted:false};
}
function resolveArrow(table,targetLetter,aql){
 const target=LETTERS.indexOf(targetLetter);if(target<0)throw new Error('Letra código fuera de la tabla.');
 const candidates=LETTERS.map((letter,index)=>({index,plan:explicitPlan(table,letter,aql)})).filter(x=>x.plan);
 if(!candidates.length)throw new Error('No fue posible resolver la flecha de la tabla AQL.');
 candidates.sort((a,b)=>Math.abs(a.index-target)-Math.abs(b.index-target)||a.index-b.index);
 const chosen=candidates[0];return {...chosen.plan,letter:targetLetter,sourceLetter:LETTERS[chosen.index],adjusted:chosen.index!==target};
}
export function resolveAql(data,lot,level,type,aql){
 const {letter,table}=validateBase(data,lot,level,type),target=Number(aql);
 if(target!==0&&!Array.isArray(data.aqls))throw new Error('No se cargó la lista de AQL permitidos.');
 if(target!==0&&!data.aqls.some(v=>Number(v)===target))throw new Error('Seleccione un AQL incluido en la tabla NCh 44 / ISO 2859-1.');
 if(target===0)return {letter,sample:Math.min(Number(lot),table[letter]?.sample||Number(lot)),ac:0,re:1,sourceLetter:letter,adjusted:false,zeroTolerance:true};
 const plan=explicitPlan(table,letter,aql)||resolveArrow(table,letter,aql);
 return {...plan,fullInspection:plan.sample>=Number(lot),sample:Math.min(plan.sample,Number(lot))};
}
export function decideAql(plan,defects){if(defects===''||defects==null)return 'PENDIENTE';const n=Number(defects);if(!Number.isInteger(n)||n<0||n>plan.sample)throw new Error('Los defectos encontrados deben ser un entero entre 0 y el tamaño de muestra.');return n<=plan.ac?'ACEPTAR':'RECHAZAR'}

export function resolveAqlForLetter(data,letter,type,aql){
 const table=data?.masters?.[type];if(!table||!LETTERS.includes(letter))throw new Error('Letra o tipo de inspección fuera de tabla.');
 const target=Number(aql);
 if(target===0){const sample=table?.[letter]?.sample;if(!Number.isInteger(sample))throw new Error('Letra sin tamaño de muestra.');return {letter,sample,ac:0,re:1,sourceLetter:letter,adjusted:false,zeroTolerance:true};}
 if(!Array.isArray(data?.aqls)||!data.aqls.some(v=>Number(v)===target))throw new Error('AQL fuera de tabla.');
 return explicitPlan(table,letter,aql)||resolveArrow(table,letter,aql);
}

export function resolveAqlInspection(data,{lot,level='II',type='Normal',critical='0',major='2.5',minor='4.0'}){return {critical:resolveAql(data,lot,level,type,critical),major:resolveAql(data,lot,level,type,major),minor:resolveAql(data,lot,level,type,minor)}}
export function decideAqlInspection(plans,counts={}){const decisions={critical:decideAql(plans.critical,counts.critical),major:decideAql(plans.major,counts.major),minor:decideAql(plans.minor,counts.minor)};const vals=Object.values(decisions),overall=vals.includes('RECHAZAR')?'RECHAZAR':vals.includes('PENDIENTE')?'PENDIENTE':'ACEPTAR';return {decisions,overall}}

// Reglas de cambio NCh 44 / ISO 2859-1 (cláusula 9). Solo recomiendan: el tipo de inspección
// lo sigue eligiendo el usuario. history = inspecciones previas del mismo producto y proveedor/cliente,
// en orden cronológico, cada una con {type:'Normal'|'Rigurosa'|'Reducida', overall:'ACEPTAR'|'RECHAZAR'}.
export function recommendInspectionSwitch(history=[]){
 const lots=history.filter(x=>x&&['ACEPTAR','RECHAZAR'].includes(x.overall)&&['Normal','Rigurosa','Reducida'].includes(x.type));
 if(!lots.length)return {current:'Normal',recommended:'Normal',action:'start',reason:'Sin historial: la inspección comienza en Normal.'};
 const current=lots[lots.length-1].type;
 // Tramo actual: lotes consecutivos al final del historial con el mismo tipo de inspección.
 let start=lots.length-1;while(start>0&&lots[start-1].type===current)start--;
 const run=lots.slice(start);
 if(current==='Normal'){
  const last5=run.slice(-5),rejected=last5.filter(x=>x.overall==='RECHAZAR').length;
  if(rejected>=2)return {current,recommended:'Rigurosa',action:'tighten',reason:`${rejected} de los últimos ${last5.length} lotes consecutivos en Normal fueron rechazados: corresponde pasar a Rigurosa.`};
  return {current,recommended:'Normal',action:'keep',reason:'Continuar en Normal. El paso a Reducida exige puntaje de cambio ≥ 30, producción regular y aprobación de la autoridad responsable; evalúelo manualmente.'};
 }
 if(current==='Rigurosa'){
  const rejected=run.filter(x=>x.overall==='RECHAZAR').length;
  if(rejected>=5)return {current,recommended:'Suspender',action:'discontinue',reason:'Se acumulan 5 lotes rechazados en inspección Rigurosa: suspender la aceptación hasta que el proveedor tome acciones correctivas.'};
  let accepted=0;for(let i=run.length-1;i>=0&&run[i].overall==='ACEPTAR';i--)accepted++;
  if(accepted>=5)return {current,recommended:'Normal',action:'normalize',reason:'5 lotes consecutivos aceptados en Rigurosa: corresponde volver a Normal.'};
  return {current,recommended:'Rigurosa',action:'keep',reason:`Continuar en Rigurosa (${accepted} de 5 lotes consecutivos aceptados).`};
 }
 if(run[run.length-1].overall==='RECHAZAR')return {current,recommended:'Normal',action:'normalize',reason:'Un lote rechazado en Reducida: corresponde volver a Normal.'};
 return {current,recommended:'Reducida',action:'keep',reason:'Continuar en Reducida mientras no haya rechazos y la producción sea regular.'};
}