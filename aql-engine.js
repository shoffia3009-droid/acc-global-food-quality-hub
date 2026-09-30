// Motor AQL — planes simples por atributos.
// Usa exclusivamente los datos cargados en assets/nch44-data.js.
// Las celdas no explícitas se resuelven siguiendo el cambio de tamaño de muestra de la tabla:
// si el AQL queda fuera del tramo explícito de una letra, se usa la primera/última letra que contiene
// ese AQL, conservando su n y Ac/Re. No se interpolan valores.
const LETTERS=['A','B','C','D','E','F','G','H','J','K','L','M','N','P','Q','R'];

function validateBase(data,lot,level,type){
 if(!Number.isSafeInteger(lot)||lot<2)throw new Error('Ingrese un lote entero de al menos 2 unidades, sin separador de miles.');
 if(!data?.ranges||!data?.masters)throw new Error('No se cargó la tabla AQL. Recargue la aplicación.');
 const range=data.ranges.find(r=>lot>=r.min&&lot<=r.max), letter=range?.[level], table=data.masters[type];
 if(!letter||!table)throw new Error('Nivel, tipo de inspección o lote fuera de la tabla disponible.');
 return {letter,table};
}
function explicitPlan(table,letter,aql){
 const row=table[letter], key=Object.keys(row?.cells||{}).find(k=>Number(k)===Number(aql));
 if(!key)return null;
 const cell=row.cells[key],sample=row.sample;
 if(!Number.isInteger(sample)||!Number.isInteger(cell.ac)||!Number.isInteger(cell.re)||cell.re!==cell.ac+1)throw new Error('Plan incompleto: revise la tabla de referencia.');
 return {letter,sample,ac:cell.ac,re:cell.re,sourceLetter:letter,adjusted:false};
}
function resolveArrow(table,targetLetter,aql){
 const target=LETTERS.indexOf(targetLetter);
 const candidates=LETTERS.map((letter,index)=>({index,plan:explicitPlan(table,letter,aql)})).filter(x=>x.plan);
 if(!candidates.length)throw new Error('AQL fuera de la tabla disponible.');
 const lower=candidates.filter(x=>x.index<target).at(-1), upper=candidates.find(x=>x.index>target);
 // En las tablas de plan simple las omisiones por flecha quedan fuera del tramo continuo
 // de celdas explícitas de una columna AQL. No se adivinan huecos internos.
 if(lower&&upper)throw new Error('La combinación requiere una flecha interna no validada en la tabla de referencia.');
 const chosen=upper||lower;
 if(!chosen)throw new Error('No fue posible resolver la flecha de la tabla AQL.');
 return {...chosen.plan,letter:targetLetter,adjusted:true};
}
export function resolveAql(data,lot,level,type,aql){
 const {letter,table}=validateBase(data,lot,level,type);
 if(Number(aql)===0)return {letter,sample:Math.min(lot,table[letter]?.sample||lot),ac:0,re:1,sourceLetter:letter,adjusted:false,zeroTolerance:true};
 const plan=explicitPlan(table,letter,aql)||resolveArrow(table,letter,aql);
 return {...plan,fullInspection:plan.sample>=lot,sample:Math.min(plan.sample,lot)};
}
export function decideAql(plan,defects){
 if(defects===''||defects==null)return 'PENDIENTE';
 const n=Number(defects);
 if(!Number.isInteger(n)||n<0||n>plan.sample)throw new Error('Los defectos encontrados deben ser un entero entre 0 y el tamaño de muestra.');
 return n<=plan.ac?'ACEPTAR':'RECHAZAR';
}
export function resolveAqlInspection(data,{lot,level='II',type='Normal',critical='0',major='2.5',minor='4.0'}){
 return {
  critical:resolveAql(data,lot,level,type,critical),
  major:resolveAql(data,lot,level,type,major),
  minor:resolveAql(data,lot,level,type,minor)
 };
}
export function decideAqlInspection(plans,counts={}){
 const decisions={
  critical:decideAql(plans.critical,counts.critical),
  major:decideAql(plans.major,counts.major),
  minor:decideAql(plans.minor,counts.minor)
 };
 const vals=Object.values(decisions);
 const overall=vals.includes('RECHAZAR')?'RECHAZAR':vals.includes('PENDIENTE')?'PENDIENTE':'ACEPTAR';
 return {decisions,overall};
}
