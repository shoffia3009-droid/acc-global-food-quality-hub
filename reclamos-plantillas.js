// Reclamos (10-11-2026): los documentos se generan SOBRE los archivos originales de la Jefatura de Calidad,
// sin rediseñarlos. Solo se reemplazan datos: textos, filas de tablas, datos de gráficos y fotos.
//  · assets/reclamos/PLANTILLA_RECLAMOS_PROVEEDORES.pptx  = RECLAMOS_PROVEEDORES_OCTUBRE_2026.pptx (tal cual)
//  · assets/reclamos/PLANTILLA_RG-CL-114.docx             = RG-CL-114_RECLAMO_21-2026_WANYO.docx (tal cual)
// Funciona en el navegador (JSZip y SheetJS globales) y en Node (pruebas).
import {MESES,SOLICITUD,dmy,pct} from './reclamos.js?v=20261110-3';

const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
const pctTxt=(v,dec)=>{const r=Math.round(v*10)/10;return (dec||!Number.isInteger(r)?r.toFixed(1):String(r)).replace('.',',')+'%'};

// ---------- utilidades DrawingML ----------
function shapeRange(xml,name,tag){const i=xml.indexOf(`name="${name}"`);if(i<0)return null;const start=xml.lastIndexOf(`<${tag}>`,i),end=xml.indexOf(`</${tag}>`,i);return start<0||end<0?null:[start,end+tag.length+3]}
// Cambia solo el texto de cada corrida (<a:t>) en orden; formato, saltos de línea y párrafos quedan como en la plantilla.
// Si el texto nuevo no cabe en el recuadro, se reduce la letra con el ajuste automático de PowerPoint (sin cambiar el recuadro).
export function setShapeLines(xml,name,lines){const rg=shapeRange(xml,name,'p:sp');if(!rg)throw new Error(`No está la forma «${name}» en la plantilla`);let sp=xml.slice(rg[0],rg[1]);
 const n=(sp.match(/<a:t>[^<]*<\/a:t>/g)||[]).length;let k=0;
 sp=sp.replace(/<a:t>[^<]*<\/a:t>/g,()=>{const i=k++;const t=lines.length===1?(i===0?lines[0]:''):i<n-1||lines.length<=n?(lines[i]??''):lines.slice(i).join(' ');return `<a:t>${esc(t)}</a:t>`});
 const ext=sp.match(/<a:ext cx="(\d+)" cy="(\d+)"\/>/),sz=+((sp.match(/sz="(\d+)"/)||[])[1]||1400)/100;
 if(ext){const w=ext[1]/914400*72-14,h=ext[2]/914400*72-7,perLine=Math.max(8,Math.floor(w/(sz*0.56))),avail=Math.max(1,Math.floor(h/(sz*1.2)));
  const need=lines.reduce((a,l)=>a+Math.max(1,Math.ceil(String(l).length/perLine)),0);
  if(need>avail){const scale=Math.max(55000,Math.floor(avail/need*100000/2500)*2500);sp=sp.replace(/<a:bodyPr([^>]*?)\/>/,`<a:bodyPr$1><a:normAutofit fontScale="${scale}"/></a:bodyPr>`).replace(/<a:bodyPr([^>]*)>(?!<a:normAutofit)/,(m,a)=>m)}}
 return xml.slice(0,rg[0])+sp+xml.slice(rg[1])}
export function shapeText(xml,name){const rg=shapeRange(xml,name,'p:sp');if(!rg)return [];return (xml.slice(rg[0],rg[1]).match(/<a:t>[^<]*<\/a:t>/g)||[]).map(t=>t.slice(5,-6))}
const cellSet=(tc,text)=>{let first=true;return tc.replace(/<a:t>[^<]*<\/a:t>/g,()=>{if(first){first=false;return `<a:t>${esc(text)}</a:t>`}return '<a:t></a:t>'})};
// Tabla: se conserva la fila de títulos, la fila modelo de datos y la fila «Total general» con su formato exacto.
export function setTable(xml,name,rows){const rg=shapeRange(xml,name,'p:graphicFrame');if(!rg)throw new Error(`No está la tabla «${name}» en la plantilla`);let gf=xml.slice(rg[0],rg[1]);
 const trs=gf.match(/<a:tr [^>]*>[\s\S]*?<\/a:tr>/g);const head=trs[0],model=trs[1],total=trs[trs.length-1];
 const fill=(tr,vals)=>{const tcs=tr.match(/<a:tc>[\s\S]*?<\/a:tc>|<a:tc [^>]*>[\s\S]*?<\/a:tc>/g);let out=tr;tcs.forEach((tc,i)=>{out=out.replace(tc,cellSet(tc,vals[i]??''))});return out};
 const body=(rows.length?rows:[['Sin reclamos en el mes',0]]).map(r=>fill(model,[r[0],String(r[1])]));
 const tot=fill(total,['Total general',String(rows.reduce((a,r)=>a+r[1],0))]);
 const all=[head,...body,tot];gf=gf.replace(/(<a:tbl>[\s\S]*?<\/a:tblGrid>)[\s\S]*(<\/a:tbl>)/,(m,a,b)=>a+all.join('')+b);
 const h=all.reduce((a,tr)=>a+Number((tr.match(/<a:tr h="(\d+)"/)||[])[1]||0),0);gf=gf.replace(/(<p:xfrm>[\s\S]*?<a:ext cx="\d+" cy=")\d+(")/,(m,a,b)=>a+h+b);
 return xml.slice(0,rg[0])+gf+xml.slice(rg[1])}

// ---------- gráficos: caché del gráfico + planilla incrustada («Editar datos» en PowerPoint) ----------
const refParts=f=>{const m=/^(?:'?([^'!]+)'?)!\$([A-Z]+)\$(\d+)(?::\$([A-Z]+)\$(\d+))?$/.exec(f);return m?{sheet:m[1],col:m[2],row:+m[3]}:null};
const cache=(vals,num)=>`${num?'<c:formatCode>General</c:formatCode>':''}<c:ptCount val="${vals.length}"/>${vals.map((v,i)=>`<c:pt idx="${i}"><c:v>${esc(v)}</c:v></c:pt>`).join('')}`;
function setRef(part,vals,num,cells){const f=(part.match(/<c:f>([^<]*)<\/c:f>/)||[])[1];if(!f)return part;const p=refParts(f);if(!p)return part;
 const nf=vals.length>1||/:/.test(f)?`${p.sheet}!$${p.col}$${p.row}:$${p.col}$${p.row+Math.max(vals.length,1)-1}`:f;
 vals.forEach((v,i)=>cells.push({sheet:p.sheet,addr:p.col+(p.row+i),v,num}));
 const tag=num?'c:numCache':'c:strCache';return part.replace(/<c:f>[^<]*<\/c:f>/,`<c:f>${esc(nf)}</c:f>`).replace(new RegExp(`<${tag}>[\\s\\S]*?</${tag}>`),`<${tag}>${cache(vals,num)}</${tag}>`)}
export function setChart(xml,series,{percentLabels=false}={}){const cells=[];let i=0;
 xml=xml.replace(/<c:ser>[\s\S]*?<\/c:ser>/g,ser=>{const s=series[i++];if(!s)return ser;
  ser=ser.replace(/<c:tx>[\s\S]*?<\/c:tx>/,tx=>s.name===undefined?tx:setRef(tx,[s.name],false,cells));
  ser=ser.replace(/<c:cat>[\s\S]*?<\/c:cat>/,c=>setRef(c,s.labels,false,cells));ser=ser.replace(/<c:val>[\s\S]*?<\/c:val>/,v=>setRef(v,s.values,true,cells));
  // Etiquetas escritas a mano en la plantilla (p. ej. «100%») se reemplazan por el porcentaje real de cada parte.
  if(percentLabels){ser=ser.replace(/<c:dLbl>(?:(?!<\/c:dLbl>)[\s\S])*?<c:tx><c:rich>[\s\S]*?<\/c:dLbl>/g,'');ser=ser.replace(/(<c:dLbls>(?:(?!<\/c:dLbls>)[\s\S])*?)<c:showVal val="1"\/>((?:(?!<\/c:dLbls>)[\s\S])*?)<c:showPercent val="0"\/>/,'$1<c:showVal val="0"/>$2<c:showPercent val="1"/>')}
  return ser});
 return {xml,cells}}
function workbookFor(XLSX,cells){const wb=XLSX.utils.book_new();const bySheet=new Map();for(const c of cells){if(!bySheet.has(c.sheet))bySheet.set(c.sheet,{});const ws=bySheet.get(c.sheet);ws[c.addr]=c.num?{t:'n',v:Number(c.v)||0}:{t:'s',v:String(c.v)}}
 for(const [name,ws] of bySheet){const addrs=Object.keys(ws).map(a=>XLSX.utils.decode_cell(a));ws['!ref']=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:Math.max(...addrs.map(a=>a.r)),c:Math.max(...addrs.map(a=>a.c))}});XLSX.utils.book_append_sheet(wb,ws,name)}
 return XLSX.write(wb,{type:'array',bookType:'xlsx'})}

// ---------- Informe mensual ----------
const MONTH_RE=/\b(Enero|Febrero|Marzo|Abril|Mayo|Junio|Julio|Agosto|Septiembre|Octubre|Noviembre|Diciembre)\s+(\d{4})\b/gi;
export async function buildMonthlyPptxFromTemplate(JSZip,XLSX,template,{year,month,gf,cm}){
 const zip=await JSZip.loadAsync(template),mes=MESES[month-1],periodo=`${mes} ${year}`;
 const read=p=>zip.file(p).async('string'),write=(p,x)=>zip.file(p,x);
 const textoMes=st=>`${st.total} reclamo${st.total===1?'':'s'} durante el mes de ${mes.toLowerCase()}`;
 const textoDef=st=>st.total&&st.porDefecto[0]?`${pctTxt(pct(st.porDefecto[0][1],st.total))} de los reclamos es por ${st.porDefecto[0][0].toLowerCase()}`:'Sin reclamos en el mes';
 const textoProv=st=>st.porProveedor[0]&&st.porProveedor[0][1]>1?`${pctTxt(pct(st.porProveedor[0][1],st.total))} de los reclamos pertenecen a ${st.porProveedor[0][0]}`:st.total?'No existe una tendencia definida':'Sin reclamos en el mes';
 const textoTr=(old,tr)=>{const w=(i,y,n)=>(old[i]||`${y}: ${n} reclamos`).replace(/^\s*\d{4}\s*:\s*\d+/,`${y}: ${n}`);const f=tr.acumulado.prev?`Los reclamos ${tr.acumulado.cur>=tr.acumulado.prev?'aumentaron':'disminuyeron'} un ${pctTxt(pct(Math.abs(tr.acumulado.cur-tr.acumulado.prev),tr.acumulado.prev),true)} respecto de ${tr.prev}.`:`Sin reclamos en ${tr.prev} para comparar.`;return [w(0,tr.prev,tr.acumulado.prev),w(1,tr.cur,tr.acumulado.cur),f]};
 // Período y años en todas las diapositivas.
 for(let i=1;i<=8;i++){const p=`ppt/slides/slide${i}.xml`;let x=await read(p);x=x.replace(/<a:t>([^<]*)<\/a:t>/g,(m,t)=>`<a:t>${t.replace(MONTH_RE,periodo).replace(/\b20\d\d\/20\d\d\b/,`${year-1}/${year}`)}</a:t>`);write(p,x)}
 // 3. Por producto
 {const p='ppt/slides/slide3.xml';let x=await read(p);x=setTable(x,'Tabla 3',cm.st.porProducto);x=setTable(x,'Tabla 4',gf.st.porProducto);
  x=setShapeLines(x,'Rectángulo: esquinas redondeadas 5',[textoMes(cm.st)]);x=setShapeLines(x,'Rectángulo: esquinas redondeadas 12',[textoMes(gf.st)]);write(p,x)}
 // 4. Tipo de defecto
 {const p='ppt/slides/slide4.xml';let x=await read(p);x=setShapeLines(x,'Rectángulo: esquinas redondeadas 27',[textoDef(cm.st)]);x=setShapeLines(x,'Rectángulo: esquinas redondeadas 13',[textoDef(gf.st)]);write(p,x)}
 // 5. Proveedor
 {const p='ppt/slides/slide5.xml';let x=await read(p);x=setTable(x,'Tabla 5',cm.st.porProveedor);x=setTable(x,'Tabla 1',gf.st.porProveedor);
  x=setShapeLines(x,'Rectángulo: esquinas redondeadas 10',[textoProv(cm.st)]);x=setShapeLines(x,'Rectángulo: esquinas redondeadas 12',[textoProv(gf.st)]);write(p,x)}
 // 7. Tendencia
 {const p='ppt/slides/slide7.xml';let x=await read(p);x=setShapeLines(x,'Rectángulo: esquinas redondeadas 10',textoTr(shapeText(x,'Rectángulo: esquinas redondeadas 10'),cm.tr));x=setShapeLines(x,'Rectángulo: esquinas redondeadas 12',textoTr(shapeText(x,'Rectángulo: esquinas redondeadas 12'),gf.tr));write(p,x)}
 // Gráficos (chart2/1 defecto, chart5/4 status, chart6/7 tendencia) con su planilla incrustada.
 const larga=tr=>tr.serie.map(s=>s.mes),corta=tr=>tr.serie.map(s=>s.corto);
 const nombres=async(chart)=>[...(await read(chart)).matchAll(/<c:tx><c:strRef>[\s\S]*?<c:v>([^<]*)<\/c:v>/g)].map(m=>m[1]);
 const yr=(n,y)=>n.replace(/\b20\d\d\b/,y);
 const charts=[
  ['ppt/charts/chart2.xml',async()=>[{labels:cm.st.porDefecto.map(r=>r[0]),values:cm.st.porDefecto.map(r=>r[1])}]],
  ['ppt/charts/chart1.xml',async()=>[{labels:gf.st.porDefecto.map(r=>r[0]),values:gf.st.porDefecto.map(r=>r[1])}]],
  ['ppt/charts/chart5.xml',async()=>[{labels:['ABIERTO','CERRADO'],values:[cm.st.abiertos,cm.st.cerrados]}],{percentLabels:true}],
  ['ppt/charts/chart4.xml',async()=>[{labels:['Abierto','Cerrado'],values:[gf.st.abiertos,gf.st.cerrados]}],{percentLabels:true}],
  ['ppt/charts/chart6.xml',async n=>[{name:yr(n[0]||'2025',cm.tr.prev),labels:larga(cm.tr),values:cm.tr.serie.map(s=>s.prev)},{name:yr(n[1]||'2026',cm.tr.cur),labels:larga(cm.tr),values:cm.tr.serie.map(s=>s.cur)}]],
  ['ppt/charts/chart7.xml',async n=>[{name:yr(n[0]||'2025',gf.tr.prev),labels:corta(gf.tr),values:gf.tr.serie.map(s=>s.prev)},{name:yr(n[1]||'2026',gf.tr.cur),labels:corta(gf.tr),values:gf.tr.serie.map(s=>s.cur)}]]];
 for(const [p,make,opt] of charts){const series=await make(await nombres(p));const vacio=series.every(s=>!s.labels.length);
  const {xml,cells}=setChart(await read(p),vacio?series.map(s=>({...s,labels:['Sin reclamos'],values:[0]})):series,opt);write(p,xml);
  const rels=await read(p.replace('charts/','charts/_rels/')+'.rels');const emb=(rels.match(/Target="\.\.\/embeddings\/([^"]+\.xlsx)"/)||[])[1];if(emb&&XLSX)write('ppt/embeddings/'+emb,workbookFor(XLSX,cells))}
 return zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
}

// ---------- RG-CL-114 en Word, sobre el formulario original ----------
// Se reemplazan los valores después de cada etiqueta (Producto:, Proveedor:, …), la descripción y las fotos; encabezado, logo, recuadros y firma quedan iguales.
const LABELS=[['Producto:','producto',v=>String(v||'').toUpperCase()],['Proveedor:','proveedor'],['Fecha:','fecha',dmy],['Área de no conformidad:','area'],['N° Reclamo:','numero'],['B/L / Contenedor:','guia'],['Guía de Despacho:','guia'],['Kilos/unidades reclamadas:','kilos'],['Lote:','lote',v=>v||'No aplica'],['Factura / OC:','facturaOC'],['Realizado por:','realizadoPor'],
 ['Defecto Principal:','defectoPrincipal'],['Tipo Reclamo:','tipoReclamo'],['En retención/Bloqueado:','retencion']];
const paraText=p=>(p.match(/<w:t(?: [^>]*)?>[^<]*<\/w:t>/g)||[]).map(t=>t.replace(/<[^>]+>/g,'')).join('');
const RUN_RE=/<w:r>[\s\S]*?<\/w:r>|<w:r [^>]*>[\s\S]*?<\/w:r>/g;
const setRunText=(run,t)=>/<w:t[ >]/.test(run)?run.replace(/<w:t(?: [^>]*)?>[^<]*<\/w:t>/,`<w:t xml:space="preserve">${esc(t)}</w:t>`):run;
// Se trabaja sobre el texto completo del párrafo: cada valor es el tramo entre su etiqueta y la etiqueta siguiente (o el final),
// aunque Word lo haya partido en varias corridas («N° » + «Reclamo: », «2» + «1-2026»). El formato de cada corrida se conserva.
function fillLabels(p,values){const runs=p.match(RUN_RE)||[];if(!runs.length)return p;const texts=runs.map(paraText);const full=texts.join('');
 const hits=[];for(const [label,value,newLabel] of values){let i=full.indexOf(label);while(i>=0){hits.push({s:i,e:i+label.length,label,value,newLabel});i=full.indexOf(label,i+1)}}
 hits.sort((a,b)=>a.s-b.s);const ranges=[];hits.forEach((h,k)=>{const next=k+1<hits.length?hits[k+1].s:full.length;const region=full.slice(h.e,next);const trail=(region.match(/\s*$/)||[''])[0];
  ranges.push([h.e,next,` ${h.value}${trail}`]);if(h.newLabel&&h.newLabel!==h.label)ranges.push([h.s,h.e,h.newLabel])});
 ranges.sort((a,b)=>b[0]-a[0]);
 for(const [s0,e0,str] of ranges){let pos=0,placed=false;for(let i=0;i<texts.length;i++){const len=texts[i].length,rs=pos,re=pos+len;pos+=len;if(!/<w:t[ >]/.test(runs[i]))continue;
   if(re<=s0&&!(len===0&&rs===s0)||rs>=e0&&!(s0===e0&&rs===s0&&!placed)){if(!(re===s0&&!placed&&i===texts.length-1))continue}
   const a=Math.max(s0,rs)-rs,b=Math.min(e0,re)-rs;texts[i]=texts[i].slice(0,Math.max(0,a))+(placed?'':str)+texts[i].slice(Math.max(0,b));placed=true}}
 let res=p;runs.forEach((r,i)=>{const nt=setRunText(r,texts[i]);if(nt!==r)res=res.replace(r,nt)});return res}
export async function buildRg114Docx(JSZip,template,r,{fotos=[]}={}){
 const zip=await JSZip.loadAsync(template);let doc=await zip.file('word/document.xml').async('string');
 const docLabel=r.tipoDocumento==='Guía de Despacho'?'Guía de Despacho:':'B/L / Contenedor:';
 const values=LABELS.map(([label,key,f])=>{const v=String((f?f(r[key]):r[key])||'—');const nl=(label==='B/L / Contenedor:'||label==='Guía de Despacho:')?docLabel:label;return [label,v,nl]});
 for(const p of doc.match(/<w:p[ >][\s\S]*?<\/w:p>/g)||[]){const t=paraText(p);if(!values.some(([l])=>t.includes(l)))continue;const np=fillLabels(p,values);if(np!==p)doc=doc.replace(p,np)}
 let paras;
 // Descripción: los párrafos entre «Descripción del Reclamo:» y la primera foto se reemplazan por los del reclamo (mismo formato).
 paras=doc.match(/<w:p[ >][\s\S]*?<\/w:p>/g)||[];const di=paras.findIndex(p=>/Descripci[oó]n del Reclamo/.test(paraText(p)));
 if(di>=0){const desc=[];for(let i=di+1;i<paras.length;i++){if(/<w:drawing>|<pic:pic/.test(paras[i]))break;desc.push(paras[i])}
  const model=desc.find(p=>paraText(p).trim())||desc[0];const blankP=desc.find(p=>!paraText(p).trim());
  const texts=[...String(r.descripcion||'').split(/\n\s*\n|\n/).map(s=>s.trim()).filter(Boolean),`Solicitamos: ${r.solicitud||SOLICITUD}${/[.]$/.test(r.solicitud||SOLICITUD)?'':'.'}`].filter(Boolean);
  const mk=t=>{const runs=model.match(/<w:r>[\s\S]*?<\/w:r>|<w:r [^>]*>[\s\S]*?<\/w:r>/g)||[];const run=runs.find(x=>paraText(x).trim())||runs[0];const one=run.replace(/(<w:t(?: [^>]*)?>)[^<]*(<\/w:t>)/,`<w:t xml:space="preserve">${esc(t)}$2`);return model.replace(/<w:r>[\s\S]*<\/w:r>|<w:r [^>]*>[\s\S]*<\/w:r>/,one)};
  const repl=[];texts.forEach((t,i)=>{if(i&&blankP)repl.push(blankP);repl.push(mk(t))});if(blankP)repl.unshift(blankP);
  const start=doc.indexOf(desc[0]),last=desc[desc.length-1],end=doc.indexOf(last,start)+last.length;if(desc.length&&start>=0)doc=doc.slice(0,start)+repl.join('')+doc.slice(end)}
 // Fotos: el original trae 6 fotos de 800×600 en párrafos de a dos; se cambian las imágenes y se ocultan las sobrantes.
 const rels=await zip.file('word/_rels/document.xml.rels').async('string');
 const photoIds=[...doc.matchAll(/r:embed="(rId\d+)"/g)].map(m=>m[1]).filter((id,i,a)=>a.indexOf(id)===i).filter(id=>{const t=(rels.match(new RegExp(`Id="${id}"[^>]*Target="([^"]+)"`))||rels.match(new RegExp(`Target="([^"]+)"[^>]*Id="${id}"`))||[])[1]||'';return /media\/image\d+\.jpe?g$/i.test(t)});
 for(let i=0;i<photoIds.length;i++){const id=photoIds[i];const t=(rels.match(new RegExp(`Id="${id}"[^>]*Target="([^"]+)"`))||rels.match(new RegExp(`Target="([^"]+)"[^>]*Id="${id}"`)))[1];
  if(fotos[i])zip.file('word/'+t,fotos[i].bytes);
  else{const k=doc.indexOf(`r:embed="${id}"`);const ds=doc.lastIndexOf('<w:drawing>',k),de=doc.indexOf('</w:drawing>',k)+12;if(ds>=0&&de>ds)doc=doc.slice(0,ds)+doc.slice(de)}}
 zip.file('word/document.xml',doc);
 return {bytes:await zip.generateAsync({type:'uint8array',compression:'DEFLATE'}),fotosUsadas:Math.min(fotos.length,photoIds.length),capacidad:photoIds.length};
}
