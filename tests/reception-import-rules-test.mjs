import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,serverTimestamp} from 'firebase/firestore';
import fs from 'node:fs';
const env=await initializeTestEnvironment({
  projectId:'demo-acsa-quality-hub',
  firestore:{rules:fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}
});
const profiles=[
  {uid:'admin-1',email:'admin@test.example',rol:'administrador',activo:true},
  {uid:'calidad-1',email:'calidad@test.example',rol:'calidad',activo:true},
  {uid:'consulta-1',email:'consulta@test.example',rol:'consulta',activo:true},
  {uid:'inactive-1',email:'inactive@test.example',rol:'calidad',activo:false}
];
const dbFor = p => env.authenticatedContext(p.uid,{email:p.email,email_verified:true}).firestore();
const documentId='rg001_2026-10-24_2651_camion-1';
const record=p=>({
  lote:'2651',fecha:'2026-10-24',productor:'',variedad:'',presentacion:{},color:{},
  defectos:{},humedadFinal:4.5,rendimiento:45,muestraPepaGr:100,
  observaciones:'',source:{hoja:'CAMION 1'},ownerEmail:p.email,
  createdAt:serverTimestamp(),updatedBy:p.email,updatedAt:serverTimestamp(),schemaVersion:1
});
try {
  await env.withSecurityRulesDisabled(async ctx=>{
    for(const p of profiles)await setDoc(doc(ctx.firestore(),'usuariosAutorizados',p.email),p);
  });
  for(const p of profiles.slice(0,2)){
    const id=p.uid==='admin-1'?documentId:'rg001_2026-10-24_2652_camion-2';
    const data={...record(p),lote:p.uid==='admin-1'?'2651':'2652'};
    await assertSucceeds(setDoc(doc(dbFor(p),'receptionAnalyses',id),data));
    await assertSucceeds(getDoc(doc(dbFor(p),'receptionAnalyses',id)));
    await assertFails(setDoc(doc(dbFor(p),'receptionAnalyses',id),{...data,lote:'2651',source:{},extra:'evil'}));
  }
  for(const p of profiles.slice(2)){
    await assertFails(setDoc(doc(dbFor(p),'receptionAnalyses','rg001_2026-10-24_2653_camion-1'),{...record(p),lote:'2653'}));
  }
  // Perfil activo con correo ajeno NO verificado: no debe heredar privilegios.
  const forgedEmail='forged@test.example';
  await env.withSecurityRulesDisabled(async ctx=>{
    await setDoc(doc(ctx.firestore(),'usuariosAutorizados',forgedEmail),{
      uid:'legitimate-owner', email:forgedEmail, rol:'calidad', activo:true
    });
  });
  const forged=env.authenticatedContext('attacker',{email:forgedEmail,email_verified:false}).firestore();
  await assertFails(setDoc(doc(forged,'receptionAnalyses','rg001_2026-10-24_2654_camion-3'),{
    ...record({email:forgedEmail}),lote:'2654'
  }));
  await assertFails(getDoc(doc(forged,'receptionAnalyses',documentId)));
  const outsider=env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(outsider,'receptionAnalyses',documentId)));
  await assertFails(setDoc(doc(outsider,'receptionAnalyses',documentId),record(profiles[0])));
  const logId='imp_1729800000000_aaaaaaaaaaaa';
  const logFor=p=>({
    formato:'RG-CL-001',archivo:'RG-CL-001.xlsx',sha256:'a'.repeat(64),tamano:100,
    hojas:1,unicas:1,verificados:1,fallidos:0,sinConfirmar:0,omitidas:0,
    requierenCorreccion:0,repetidas:0,reintento:false,driveFileId:'',
    detalle:[{hoja:'LOTE 2651',lote:'2651',fecha:'2026-10-24',estado:'verificado'}],
    importedBy:p.email,at:serverTimestamp()
  });
  await assertFails(setDoc(doc(dbFor(profiles[2]),'receptionImports',logId),logFor(profiles[2])));
  await assertSucceeds(setDoc(doc(dbFor(profiles[1]),'receptionImports',logId),logFor(profiles[1])));
  await assertFails(setDoc(doc(dbFor(profiles[0]),'receptionImports',logId),logFor(profiles[0])));
  await assertFails(setDoc(doc(dbFor(profiles[0]),'receptionImports','invalid-id'),logFor(profiles[0])));
  // Prueba de estrés idempotente: 57 registros sintéticos, no sustituyen fixture del Excel.
  for (let n=0;n<57;n++) {
    const lote=String(3000+n),id='rg001_2026-10-24_'+lote+'_hoja-'+n;
    const p=profiles[1];
    const d={...record(p),lote,source:{hoja:'HOJA '+n}};
    await assertSucceeds(setDoc(doc(dbFor(p),'receptionAnalyses',id),d));
  }
  const {getDocs,collection}=await import('firebase/firestore');
  const after57=(await getDocs(collection(dbFor(profiles[0]),'receptionAnalyses'))).size;
  if(after57!==59)throw new Error('Se esperaban 59 registros, se hallaron '+after57);
  console.log('57 escrituras sintéticas y conteo sin duplicados: OK');
  console.log('OK: autorización de Recepciones — usuarios y documentos válidos e inválidos');
} finally { await env.cleanup(); }
