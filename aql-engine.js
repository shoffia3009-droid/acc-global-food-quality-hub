// Uses explicit cells only. Arrow destinations require an explicit, verified mapping.
export function resolveAql(data, lot, level, type, aql) {
 if(!Number.isSafeInteger(lot)||lot<2)throw new Error('Ingrese un lote entero de al menos 2 unidades, sin separador de miles.');
 if(!data?.ranges||!data?.masters)throw new Error('No se cargó la tabla AQL. Recargue la aplicación.');
 const range=data.ranges.find(r=>lot>=r.min&&lot<=r.max),letter=range?.[level],table=data.masters[type];
 if(!letter||!table)throw new Error('Nivel, tipo de inspección o lote fuera de la tabla disponible.');
 const key=Object.keys(table[letter]?.cells||{}).find(k=>Number(k)===Number(aql));
 if(!key)throw new Error(`Código ${letter}: esta combinación requiere consultar la flecha de la tabla oficial. No se asignará una muestra aproximada.`);
 const cell=table[letter].cells[key],sample=table[letter].sample;
 if(!Number.isInteger(sample)||!Number.isInteger(cell.ac)||!Number.isInteger(cell.re)||cell.re<=cell.ac)throw new Error('Plan incompleto: revise la tabla oficial.');
 if(sample>=lot)throw new Error('El plan alcanza o supera el lote: corresponde revisar el criterio de inspección total antes de emitir una decisión AQL.');
 return {letter,sample,ac:cell.ac,re:cell.re};
}
export function decideAql(plan, defects) {
 if(defects===''||defects==null)return 'PENDIENTE DE INSPECCIÓN';
 const n=Number(defects);
 if(!Number.isInteger(n)||n<0||n>plan.sample)throw new Error('Las unidades defectuosas deben ser un entero entre 0 y el tamaño de muestra.');
 if(n<=plan.ac)return 'ACEPTAR';
 if(n>=plan.re)return 'RECHAZAR';
 return 'REVISAR REGLA DE INSPECCIÓN REDUCIDA';
}
