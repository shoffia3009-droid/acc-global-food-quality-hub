// Background reader for calidad@chilefood.com. No Drive service or mailbox writes.
// Set script properties ACSA_URL, ACSA_MAIL_SECRET, ACSA_VERCEL_BYPASS before installation.
const ACSA_MAILBOX='calidad@chilefood.com';
const ACSA_SENDERS=['mfarias@acc-globalfood.com','calvarado@acc-globalfood.com','mdiaz@acc-globalfood.com','flehuede@acc-globalfood.com','cparraguez@acc-globalfood.com'];
function acsaPost_(path,data){
 const properties=PropertiesService.getScriptProperties(),base=properties.getProperty('ACSA_URL');
 if(base!=='https://acsa-quality-hub-backend-shoffia3009-4600.vercel.app')throw Error('Unexpected ACSA destination');
 const secret=properties.getProperty('ACSA_MAIL_SECRET'),bypass=properties.getProperty('ACSA_VERCEL_BYPASS');
 if(!secret||secret.length<32||!bypass)throw Error('Missing reader configuration');
 const payload=JSON.stringify(data),timestamp=String(Date.now());
 const signature=Utilities.computeHmacSha256Signature(timestamp+'\n'+payload,secret,Utilities.Charset.UTF_8).map(b=>('0'+((b+256)%256).toString(16)).slice(-2)).join('');
 const response=UrlFetchApp.fetch(base+path,{method:'post',contentType:'application/json',payload,headers:{'x-acsa-mail-time':timestamp,'x-acsa-mail-signature':signature,'x-vercel-protection-bypass':bypass},muteHttpExceptions:true,followRedirects:false});
 if(response.getResponseCode()!==200)throw Error('ACSA import HTTP '+response.getResponseCode());
 return JSON.parse(response.getContentText());
}
function acsaParts_(payload){
 let parts=[];if(payload&&payload.filename)parts.push(payload);
 (payload.parts||[]).forEach(p=>{parts=parts.concat(acsaParts_(p))});return parts;
}
function syncAcsaMail(){
 const lock=LockService.getScriptLock();if(!lock.tryLock(1000))return;
 const properties=PropertiesService.getScriptProperties();let errors=0,handled=0;
 try{
  if(String(Gmail.Users.getProfile('me').emailAddress).toLowerCase()!==ACSA_MAILBOX)throw Error('Connect only '+ACSA_MAILBOX);
  const query='has:attachment filename:pdf newer_than:30d -in:spam -in:trash {'+ACSA_SENDERS.map(x=>'from:'+x).join(' ')+'}';
  let pageToken;
  do{
   const page=Gmail.Users.Messages.list('me',{q:query,maxResults:100,pageToken:pageToken});
   for(const message of page.messages||[]){
    const mail=Gmail.Users.Messages.get('me',message.id,{format:'full'});
    const headers={};(mail.payload.headers||[]).forEach(h=>headers[h.name.toLowerCase()]=h.value);
    const from=(String(headers.from||'').match(/<([^>]+)>/)||[])[1]||String(headers.from||'').trim();
    if(ACSA_SENDERS.indexOf(from.toLowerCase())<0)continue;
    for(const part of acsaParts_(mail.payload)){
     if(!/\.pdf$/i.test(part.filename||''))continue;
     const attachmentId=part.body.attachmentId||part.partId||part.filename;
     const key='processed:'+Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,message.id+'\n'+attachmentId)).replace(/=+$/,'');
     if(properties.getProperty(key))continue;
     try{
      if(Number(part.body.size)>3145728)throw Error('PDF exceeds 3 MB');
      const encoded=part.body.data||(Gmail.Users.Messages.Attachments.get('me',message.id,part.body.attachmentId).data);
      const bytes=Utilities.base64DecodeWebSafe(encoded);
      const result=acsaPost_('/api/mail/ingest',{mailbox:ACSA_MAILBOX,from:from.toLowerCase(),messageId:message.id,attachmentId,filename:part.filename,subject:headers.subject||'',receivedAt:new Date(Number(mail.internalDate)).toISOString(),pdfBase64:Utilities.base64Encode(bytes)});
      if(['imported','already-imported','ignored'].indexOf(result.status)<0)throw Error('Incomplete import');
      properties.setProperty(key,String(Date.now()));
     }catch(e){errors++;console.warn('OV pendiente: '+part.filename+' — '+e.message);}
     handled++;if(handled>=10)break;
    }
    if(handled>=10)break;
   }
   pageToken=page.nextPageToken;
  }while(pageToken&&handled<10);
  const cutoff=Date.now()-35*86400000;
  const values=properties.getProperties();Object.keys(values).forEach(k=>{if(k.indexOf('processed:')===0&&Number(values[k])<cutoff)properties.deleteProperty(k)});
  acsaPost_('/api/mail/status',{mailbox:ACSA_MAILBOX,status:errors?'pendiente':'ok',errores:errors});
  console.log('ACSA: '+handled+' PDF revisados; '+errors+' pendientes');
 }finally{lock.releaseLock();}
}
function installAcsaReader(){
 // Prove permissions, mailbox identity and backend connection before creating the trigger.
 syncAcsaMail();
 if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='syncAcsaMail'))ScriptApp.newTrigger('syncAcsaMail').timeBased().everyMinutes(5).create();
}
