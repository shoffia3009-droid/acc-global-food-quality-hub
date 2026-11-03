import {createHash,createHmac,timingSafeEqual,randomUUID} from 'node:crypto';
import {parseOvDocument,classifyMailDocument} from '../mail-documents.js';
import {extractMailPdf} from './mail-pdf.mjs';
const mailbox='calidad@chilefood.com',actor='service:gmail:'+mailbox;
const senders=new Set(['mfarias@acc-globalfood.com','calvarado@acc-globalfood.com','mdiaz@acc-globalfood.com','flehuede@acc-globalfood.com','cparraguez@acc-globalfood.com']);
const sha=b=>createHash('sha256').update(b).digest('hex');
export async function recordMailStatus(pool,input){
 if(input?.mailbox!==mailbox||!['ok','pendiente'].includes(input.status)||!Number.isInteger(input.errores)||input.errores<0||input.errores>1000)throw Object.assign(Error('Invalid mail status'),{status:400});
 const data={mailbox,status:input.status,errores:input.errores,lastRun:new Date().toISOString(),source:'gmail-background'};
 await pool.query("INSERT INTO acsa_documents(collection_path,document_id,data,owner_uid) VALUES('systemStatus','mailBridge',$1,$2) ON CONFLICT(collection_path,document_id) DO UPDATE SET data=EXCLUDED.data,updated_at=now(),version=acsa_documents.version+1",[JSON.stringify(data),actor]);
 return {status:'recorded'};
}
export function verifyMailSignature(headers,raw,secret,now=Date.now()){
 if(typeof secret!=='string'||secret.length<32)throw Object.assign(Error('Mail reader not configured'),{status:503});
 const timestamp=String(headers['x-acsa-mail-time']||''),signature=String(headers['x-acsa-mail-signature']||'');
 if(!/^\d{13}$/.test(timestamp)||Math.abs(now-Number(timestamp))>300000||! /^[a-f0-9]{64}$/.test(signature))throw Object.assign(Error('Invalid mail reader signature'),{status:401});
 const expected=createHmac('sha256',secret).update(timestamp+'\n'+raw).digest();
 if(!timingSafeEqual(expected,Buffer.from(signature,'hex')))throw Object.assign(Error('Invalid mail reader signature'),{status:401});
}
export function validateMailInput(x){
 if(x?.mailbox!==mailbox||!senders.has(String(x.from||'').toLowerCase())||! /^[a-zA-Z0-9_-]{1,150}$/.test(x.messageId||'')||typeof x.attachmentId!=='string'||!x.attachmentId||x.attachmentId.length>2000||typeof x.filename!=='string'||! /\.pdf$/i.test(x.filename)||x.filename.length>250||/[\u0000-\u001f]/.test(x.filename)||typeof x.subject!=='string'||x.subject.length>1000||!Number.isFinite(Date.parse(x.receivedAt))||typeof x.pdfBase64!=='string'||x.pdfBase64.length>4194304)throw Object.assign(Error('Invalid mail import'),{status:400});
 const bytes=Buffer.from(x.pdfBase64,'base64');if(!bytes.length||bytes.length>3145728||bytes.toString('base64')!==x.pdfBase64||!bytes.subarray(0,5).equals(Buffer.from('%PDF-')))throw Object.assign(Error('Invalid PDF content'),{status:400});
 return {bytes,id:'gmail-'+sha(mailbox+'\n'+x.messageId+'\n'+x.attachmentId),digest:sha(bytes)};
}
export async function importMail(pool,input,extract=extractMailPdf){
 const {bytes,id,digest}=validateMailInput(input);
 const previous=await pool.query("SELECT data FROM acsa_documents WHERE collection_path='mailInbox' AND document_id=$1",[id]);
 if(previous.rowCount){if(previous.rows[0].data.sha256!==digest)throw Object.assign(Error('Imported source cannot change'),{status:409});return {id,status:'already-imported'};}
 const extracted=await extract(bytes),kind=classifyMailDocument(extracted.text,input.filename,input.subject);
 if(!kind)return {id,status:'ignored',reason:'not-an-order-or-invoice'};
 const parsed=kind==='ov'?parseOvDocument(extracted.text,input.filename):{};
 const fileId=randomUUID();
 const data={kind,mailbox,from:input.from,senderVerification:input.from==='cparraguez@acc-globalfood.com'?'reenvio-declarado':'remitente-directo',subject:input.subject,messageId:input.messageId,filename:input.filename,receivedAt:input.receivedAt,text:extracted.text,sha256:digest,extractionMethod:extracted.method,requiresReview:true,source:'gmail',storageRef:'neon:'+fileId,number:parsed.ovNumero||extracted.text.match(/(?:Factura|Invoice)\s*(?:N[°ºo.]*)?\s*[:#-]?\s*([A-Z0-9-]{3,})/i)?.[1]||'',...parsed};
 const client=await pool.connect();
 try{
  await client.query('BEGIN');
  // Serialize duplicate deliveries; retrying a timed-out request never duplicates files/audit.
  await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[id]);
  const existing=await client.query("SELECT data FROM acsa_documents WHERE collection_path='mailInbox' AND document_id=$1",[id]);
  if(existing.rowCount){if(existing.rows[0].data.sha256!==digest)throw Object.assign(Error('Imported source cannot change'),{status:409});await client.query('ROLLBACK');return {id,status:'already-imported'};}
  await client.query("INSERT INTO acsa_documents(collection_path,document_id,data,owner_uid) VALUES('mailInbox',$1,$2,$3)",[id,JSON.stringify(data),actor]);
  const chunkSize=262144,chunkCount=Math.ceil(bytes.length/chunkSize);
  const {rows:[file]}=await client.query("INSERT INTO acsa_files(id,parent_collection,parent_id,owner_uid,filename,content_type,storage_path,byte_length,sha256,chunk_count,status,completed_at) VALUES($8,'mailInbox',$1,$2,$3,'application/pdf',$4,$5,$6,$7,'complete',now()) RETURNING id",[id,actor,input.filename,'gmail/'+id,bytes.length,digest,chunkCount,fileId]);
  for(let i=0;i<chunkCount;i++){const part=bytes.subarray(i*chunkSize,(i+1)*chunkSize),hash=sha(part);await client.query('INSERT INTO acsa_binary_chunks(sha256,bytes,byte_length) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[hash,part,part.length]);await client.query('INSERT INTO acsa_file_parts(file_id,part_index,sha256) VALUES($1,$2,$3)',[file.id,i,hash]);}
  await client.query("INSERT INTO acsa_file_events(file_id,actor_uid,action,sha256) VALUES($1,$2,'complete',$3)",[file.id,actor,digest]);
  await client.query("INSERT INTO acsa_document_events(collection_path,document_id,version,actor_uid,actor_email,actor_role,action,after_data) VALUES('mailInbox',$1,1,$2,$3,'service','mail.import',$4)",[id,actor,mailbox,JSON.stringify(data)]);
  const status={status:'ok',lastRun:new Date().toISOString(),mailbox,source:'gmail-background'};
  await client.query("INSERT INTO acsa_documents(collection_path,document_id,data,owner_uid) VALUES('systemStatus','mailBridge',$1,$2) ON CONFLICT(collection_path,document_id) DO UPDATE SET data=EXCLUDED.data,updated_at=now(),version=acsa_documents.version+1",[JSON.stringify(status),actor]);
  await client.query('COMMIT');return {id,status:'imported',kind,method:extracted.method,requiresReview:true};
 }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}
