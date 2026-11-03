// Shared parser. Originals remain authoritative; extracted fields require review.
export function parseOvDocument(text='',filename=''){
 const raw=String(text),flat=raw.replace(/\s+/g,' ').trim();
 const ovNumero=flat.match(/Pedido\s+de\s+ventas?\s*[:#]?\s*(SM-?\d{6,})/i)?.[1]||flat.match(/\bSM-?\d{6,}\b/i)?.[0]||filename.match(/\bSM-?\d{6,}\b/i)?.[0]||'';
 const date=flat.match(/\bFecha\s*:?\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/i);
 let ovFecha='';if(date){const iso=`${date[3]}-${date[2].padStart(2,'0')}-${date[1].padStart(2,'0')}`;if(!Number.isNaN(Date.parse(iso))&&new Date(iso).toISOString().slice(0,10)===iso)ovFecha=iso;}
 const lines=raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const shipping=lines.findIndex(x=>/^Direcci[oó]n de env[ií]o\s*:?$/i.test(x));
 let cliente=shipping>=0?lines[shipping+1]||'':'';
 if(!cliente)cliente=flat.match(/Direcci[oó]n de env[ií]o\s*:?\s*(.+?)(?=\s+(?:Confirmaci[oó]n|P[aá]gina|REGION|SAN\s)|$)/i)?.[1]||'';
 cliente=cliente.replace(/\s+["“].*$/,'').trim();
 const items=[];
 const row=/(?<![\w-])(\d{5,})\s+(.+?)\s+(\d{1,2}\/\d{1,2}\/\d{4})\s+([\d.,]+)\s+(CSC|KG|KGS|UN|UND|CAJ|SAC|CJ|L|LT)\b/gi;
 for(const [index,line] of lines.entries()){
  row.lastIndex=0;let m;
  while((m=row.exec(line))){
   let producto=m[2].trim();const continuation=lines[index+1]||'';
   if(/^(?:SALADO|SIN\s+SAL|NATURAL|TOSTADO|\d+\s*[Xx])/i.test(continuation)&&!/^\d{5,}\s/.test(continuation))producto+=' '+continuation;
   items.push({codigo:m[1],producto,fechaEnvio:m[3],cantidad:m[4],unidad:m[5].toUpperCase()});
  }
 }
 if(!items.length){row.lastIndex=0;let m;while((m=row.exec(flat)))items.push({codigo:m[1],producto:m[2].trim(),fechaEnvio:m[3],cantidad:m[4],unidad:m[5].toUpperCase()});}
 return {ovNumero,ovFecha,cliente,items,raw,product:items[0]?.producto||'',cantidad:items[0]?.cantidad||'',requiresReview:true};
}
export function classifyMailDocument(text='',filename='',subject=''){
 const combined=`${text} ${filename} ${subject}`;
 if(/\bSM-?\d{6,}\b|Pedido\s+de\s+ventas?/i.test(combined))return 'ov';
 if(/\bFactura\b|\bInvoice\b/i.test(combined))return 'factura';
 return null;
}
