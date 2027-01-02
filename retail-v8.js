/** Retail v8: operaciones opt-in. No migra ni publica registros v7. */
export const RETAIL_V8_CONTROLS=25;
export const RETAIL_V8_BLOCKS=5;
export const retailV8ControlId=n=>String(n).padStart(2,'0');
export const retailV8BlockId=n=>`b${Math.ceil(n/5)}`;
export function normalizeRetailV8Control(n,input,creatorUid){
 if(!Number.isInteger(n)||n<1||n>25)throw Error('Control fuera de rango (1–25)');
 const resultado=String(input?.resultado||'');
 if(!['Conforme','No conforme','Observado'].includes(resultado))throw Error(`Control ${n}: resultado inválido`);
 const hora=String(input?.hora||'').trim();
 if(!hora)throw Error(`Control ${n}: falta hora`);
 const accionCorrectiva=String(input?.accionCorrectiva||'').trim();
 const evidenceId=String(input?.evidenceId||'').trim();
 if(resultado!=='Conforme'&&(!accionCorrectiva||!evidenceId))throw Error(`Control ${n}: N/C requiere acción correctiva y evidencia en Drive registrada`);
 return {numero:retailV8ControlId(n),bloque:retailV8BlockId(n),version:1,creadorUid:creatorUid,resultado,hora,accionCorrectiva,evidenceId};
}
/** @param {object} deps {doc,setDoc,getDoc,writeBatch,serverTimestamp} funciones del SDK Firestore. */
export function createRetailV8Api(db,auth,deps){
 const {doc,setDoc,getDoc,writeBatch,serverTimestamp}=deps;
 const who=()=>{const id=auth?.currentUser?.uid;if(!id)throw Error('Inicia sesión en ACSA antes de operar Retail v8');return id};
 const head=id=>doc(db,'retailV8',id);
 const control=(id,n)=>doc(db,'retailV8',id,'controles',retailV8ControlId(n));
 const block=(id,b)=>doc(db,'retailV8',id,'validaciones',`b${b}`);
 const audit=id=>doc(db,'retailV8',id,'auditoria','cierre');
 return {
  async crear(id){who();if(!/^[A-Za-z0-9_-]{5,100}$/.test(id))throw Error('ID de registro inválido');await setDoc(head(id),{id,estado:'Pendiente',creadorUid:who(),createdAt:serverTimestamp()});return id;},
  async guardarControl(id,n,datos){const payload=normalizeRetailV8Control(n,datos,who());await setDoc(control(id,n),payload);return payload;},
  async validarBloque(id,n){who();if(!Number.isInteger(n)||n<1||n>5)throw Error('Bloque fuera de rango');const h=await getDoc(head(id));if(!h.exists())throw Error('Registro inexistente');const creadorUid=h.data().creadorUid;if(creadorUid===who())throw Error('La revisión debe ser independiente');
   // Verificación local de UX; las reglas repiten y hacen cumplir la verificación al escribir.
   for(let k=(n-1)*5+1;k<=n*5;k++){const c=await getDoc(control(id,k));if(!c.exists())throw Error(`Falta el control ${k}`);normalizeRetailV8Control(k,c.data(),creadorUid);}
   await setDoc(block(id,n),{bloque:`b${n}`,estado:'vigente',creadorUid,revisorUid:who(),fecha:serverTimestamp()});},
  async cerrar(id){who();const batch=writeBatch(db);batch.update(head(id),{estado:'Conforme'});batch.set(audit(id),{estado:'Conforme',revisorUid:who(),fecha:serverTimestamp()});await batch.commit();},
  async estado(id){who();const h=await getDoc(head(id));if(!h.exists())return null;const validaciones=[];for(let b=1;b<=5;b++){const v=await getDoc(block(id,b));validaciones.push({bloque:b,estado:v.exists()?v.data().estado:'faltante'});}return {id,estado:h.data().estado,validaciones};}
 };
}
