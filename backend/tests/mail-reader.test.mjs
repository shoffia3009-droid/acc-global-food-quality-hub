import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHmac,createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {parseOvDocument,classifyMailDocument} from '../../mail-documents.js';
import {verifyMailSignature,validateMailInput,importMail} from '../mail-bridge.mjs';
const secret='synthetic-only-'.repeat(4),now=1793718000000;
const input={mailbox:'calidad@chilefood.com',from:'cparraguez@acc-globalfood.com',messageId:'synthetic-1',attachmentId:'synthetic-attachment',filename:'SM-0000999911.pdf',subject:'RV: retiro',receivedAt:'2026-11-03T13:50:00Z',pdfBase64:Buffer.from('%PDF-1.4 synthetic').toString('base64')};
const text='Dirección de envío:\nCLIENTE DE PRUEBA LIMITADA\nCALLE 123\nFecha 03/11/2026\nPedido de ventas SM0000999911\n221343020361 PT PISTACHO C/C TOSTADO 04/11/2026 45,00 CSC 1.000,00\nSALADO 1X11,34 KG\nImporte del subtotal';
test('scanned sales-order text preserves customer, CSC unit and wrapped description',()=>{
 const x=parseOvDocument(text,input.filename);assert.equal(x.ovNumero,'SM0000999911');assert.equal(x.ovFecha,'2026-11-03');assert.equal(x.cliente,'CLIENTE DE PRUEBA LIMITADA');assert.equal(x.items.length,1);assert.equal(x.items[0].cantidad,'45,00');assert.equal(x.items[0].unidad,'CSC');assert.match(x.items[0].producto,/SALADO 1X11,34 KG$/);assert.equal(x.requiresReview,true);
});
test('orders and invoices are classified by content/name independently of sender',()=>{
 assert.equal(classifyMailDocument(text,input.filename,'retiro'),'ov');assert.equal(classifyMailDocument('','Factura Comercial 883.pdf','retiro'),'factura');assert.equal(classifyMailDocument('certificado de análisis','certificado.pdf','envío'),null);
});
test('valid signature binds the exact body; expired, future, missing or changed requests fail',()=>{
 const raw=JSON.stringify(input),time=String(now),signature=createHmac('sha256',secret).update(time+'\n'+raw).digest('hex'),headers={'x-acsa-mail-time':time,'x-acsa-mail-signature':signature};
 verifyMailSignature(headers,raw,secret,now);
 assert.throws(()=>verifyMailSignature(headers,raw+' ',secret,now),/signature/);
 assert.throws(()=>verifyMailSignature(headers,raw,secret,now+300001),/signature/);
 assert.throws(()=>verifyMailSignature(headers,raw,secret,now-300001),/signature/);
 assert.throws(()=>verifyMailSignature({},raw,secret,now),/signature/);
 assert.throws(()=>verifyMailSignature(headers,raw,undefined,now),/not configured/);
});
test('mailbox, sender, content type, encoding and size cannot be overridden',()=>{
 assert.equal(validateMailInput(input).bytes.length,18);
 for(const change of [{mailbox:'other@example.invalid'},{from:'spoof@example.invalid'},{filename:'attack.html'},{pdfBase64:Buffer.from('<html>').toString('base64')},{pdfBase64:'%%%'}])assert.throws(()=>validateMailInput({...input,...change}),/Invalid/);
});
test('retrying an imported source never repeats OCR; changed source is rejected',async()=>{
 const digest=createHash('sha256').update(Buffer.from(input.pdfBase64,'base64')).digest('hex');
 const pool={query:async()=>({rowCount:1,rows:[{data:{sha256:digest}}]})};
 assert.equal((await importMail(pool,input,()=>{throw Error('must not run OCR')})).status,'already-imported');
 await assert.rejects(importMail(pool,{...input,pdfBase64:Buffer.from('%PDF-1.4 changed').toString('base64')}),/cannot change/);
});
test('audit failure rolls back original, metadata and binary chunks',async()=>{
 const queries=[];let released=false;
 const client={query:async(sql)=>{queries.push(sql);if(sql.includes('INSERT INTO acsa_document_events'))throw Error('audit unavailable');return {rowCount:0,rows:sql.includes('RETURNING id')?[{id:'00000000-0000-4000-8000-000000000001'}]:[]};},release(){released=true}};
 const pool={query:client.query,connect:async()=>client};
 await assert.rejects(importMail(pool,input,async()=>({text,method:'ocr'})),/audit unavailable/);
 assert.equal(queries.at(-1),'ROLLBACK');assert.equal(queries.includes('COMMIT'),false);assert.equal(released,true);
});
test('background reader requests read-only Gmail and never uses Drive or modifies mail',async()=>{
 const manifest=JSON.parse(await readFile(new URL('../../integrations/gmail-reader/appsscript.json',import.meta.url),'utf8'));
 assert.equal(manifest.oauthScopes.includes('https://www.googleapis.com/auth/gmail.readonly'),true);
 assert.equal(manifest.oauthScopes.some(x=>/drive|gmail.modify|gmail.send|mail.google.com/.test(x)),false);
 const code=await readFile(new URL('../../integrations/gmail-reader/Code.gs',import.meta.url),'utf8');
 assert.doesNotMatch(code,/DriveApp|Drive\.Files|GmailApp|\.Messages\.(?:modify|trash|delete|send)/);assert.match(code,/everyMinutes\(5\)/);assert.match(code,/getScriptLock/);
});
