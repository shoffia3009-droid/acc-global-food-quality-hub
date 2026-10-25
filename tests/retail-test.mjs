import fs from 'node:fs';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
for(const id of ['id="procesos"','id="retail"','id="retailForm"','id="retailControls"','id="retailHistory"']){
  if(!html.includes(id))throw new Error(`Falta ${id}`);
}
for(const name of ['fotoProducto','fotoEnvase','fotoFruta','fotoPesos','fotoFormato','fotoCajasPT','fotoEtiquetas']){
  if(!html.includes(`name="${name}"`))throw new Error(`Falta evidencia ${name}`);
  if(!app.includes(name))throw new Error(`Falta lógica evidencia ${name}`);
}
for(const field of ['materiaPrima','pesoEnvase','pesoBrutoEnvase','sellado','rotulado','fechaEnvasado','fechaVencimiento','pesoCaja','unidadesCaja','pesosCajas','accionCorrectiva']){
  if(!app.includes(`data-r=\"${field}\"`))throw new Error(`Falta control ${field}`);
}
if(!app.includes("saveRecord('retail'"))throw new Error('Retail no usa qualityRecords');
if(!app.includes('exportRetailPdf')||!app.includes('exportRetailExcel'))throw new Error('Faltan exportaciones Retail');
console.log('Retail RG-CL-058: estructura, evidencias, guardado y exportaciones verificadas.');