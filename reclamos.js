// Reclamos a Proveedores (10-11-2026): registro RG-CL-114, informe mensual (PPT con gráficos editables) y registro RG-PL-140.
// Lógica pura (sin DOM) para poder probarla en Node; la interfaz vive en app.js.
export const MESES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
export const ESTADOS=['Abierto','En seguimiento','Cerrado'];
export const AREAS=['RECEPCIÓN','BODEGA','PROCESO','DESPACHO','CLIENTE'];
export const DEFECTOS=['Contaminación','Envase no conforme','Calidad del producto','Documentación','Cantidad / peso','Transporte','Rotulado','Otro'];
export const TIPOS=['Plagas','Materia extraña','Físico','Químico','Microbiológico','Sensorial','Envase / embalaje','Administrativo','Otro'];
export const RETENCION=['En retención/bloqueado','Liberado con observación','Rechazado / devuelto','No aplica'];
export const SOLICITUD='el envío de las acciones correctivas y preventivas correspondientes';
export const FIRMA={nombre:'Geraldine Zamorano',cargo:'Jefe Gestión y Aseguramiento'};
export const FORM={codigo:'RG-CL-114',version:'0',fecha:'13-02-2023'};

const norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const up=s=>String(s??'').trim().toUpperCase();
export const isReclamo=r=>r?.type==='reclamo'&&r.estado!=='Anulado'&&r.eliminado!==true;
const ym=r=>{const m=/^(\d{4})-(\d{2})/.exec(String(r.fecha||''));return m?{y:+m[1],m:+m[2]}:null};
export const dmy=iso=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso||''));return m?`${m[3]}-${m[2]}-${m[1]}`:String(iso||'')};

// N° correlativo del año: «NN-AAAA» (22-2026 → 23-2026).
export function nextNumero(records,year){
 const used=(records||[]).filter(r=>r?.type==='reclamo').map(r=>/^(\d{1,4})-(\d{4})$/.exec(String(r.numero||''))).filter(m=>m&&+m[2]===+year).map(m=>+m[1]);
 return `${String((used.length?Math.max(...used):0)+1).padStart(2,'0')}-${year}`;
}
const count=(list,key)=>{const map=new Map();for(const r of list){const k=up(key(r))||'SIN DATO';map.set(k,(map.get(k)||0)+1)}return [...map.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))};
const pct=(a,b)=>b?Math.round(a*1000/b)/10:0;
export const fmtPct=v=>String(v).replace('.',',')+'%';

// Estadística del mes (lo que muestra cada diapositiva).
export function monthStats(records,year,month){
 const list=(records||[]).filter(isReclamo).filter(r=>{const d=ym(r);return d&&d.y===+year&&d.m===+month});
 const total=list.length,porProducto=count(list,r=>r.tipoProducto||r.producto),porProveedor=count(list,r=>r.proveedor),porDefecto=count(list,r=>r.defectoPrincipal),porTipo=count(list,r=>r.tipoReclamo);
 const porEstado=ESTADOS.map(e=>[e,list.filter(r=>(r.estado||'Abierto')===e).length]);
 const top=(rows)=>rows[0]?{nombre:rows[0][0],n:rows[0][1],pct:pct(rows[0][1],total)}:null;
 return {year:+year,month:+month,mes:MESES[month-1],total,list,porProducto,porProveedor,porDefecto,porTipo,porEstado,
  topProveedor:top(porProveedor),topDefecto:top(porDefecto),
  // Sin tendencia si ningún proveedor repite (como en la PPT de octubre: «No existe una tendencia definida»).
  tendenciaProveedor:porProveedor[0]&&porProveedor[0][1]>1?`${fmtPct(pct(porProveedor[0][1],total))} de los reclamos pertenecen a ${porProveedor[0][0]}`:'No existe una tendencia definida'};
}
// Tendencia año anterior vs actual: el mes y el acumulado al mismo mes (criterio pedido por Gerencia).
// historico: {[año]: {[mes]: n}} para años sin registros en la app (p. ej. 2025 importado del RG-PL-140 o ingresado a mano).
export function trend(records,year,month,historico={}){
 const n=(y,m)=>{const h=historico?.[y]?.[m];if(h!==undefined&&h!==null&&h!=='')return +h;return (records||[]).filter(isReclamo).filter(r=>{const d=ym(r);return d&&d.y===y&&d.m===m}).length};
 const prev=+year-1,cur=+year;let ytdPrev=0,ytdCur=0;const serie=[];
 for(let m=1;m<=+month;m++){const a=n(prev,m),b=n(cur,m);ytdPrev+=a;ytdCur+=b;serie.push({mes:MESES[m-1],prev:a,cur:b})}
 const frase=(a,b,ref)=>!a?`Sin reclamos en ${ref} para comparar.`:b>=a?`Los reclamos aumentaron un ${fmtPct(pct(b-a,a))} respecto de ${ref}.`:`Los reclamos disminuyeron un ${fmtPct(pct(a-b,a))} respecto de ${ref}.`;
 const mPrev=n(prev,+month),mCur=n(cur,+month);
 return {prev,cur,mes:{prev:mPrev,cur:mCur,frase:frase(mPrev,mCur,prev)},acumulado:{prev:ytdPrev,cur:ytdCur,frase:frase(ytdPrev,ytdCur,prev)},serie};
}

// ---------- RG-PL-140: registro consolidado ----------
export const RG140_COLUMNS=[['numero','N° Reclamo'],['fecha','Fecha'],['proveedor','Proveedor'],['producto','Producto'],['tipoProducto','Tipo producto'],['area','Área de no conformidad'],['guia','Guía de despacho'],['facturaOC','Factura / OC'],['lote','Lote'],['kilos','Kilos / unidades reclamadas'],['defectoPrincipal','Defecto principal'],['tipoReclamo','Tipo reclamo'],['retencion','En retención / bloqueado'],['descripcion','Descripción'],['estado','Estado'],['fechaCierre','Fecha cierre'],['respuestaProveedor','Respuesta proveedor (AC/AP)'],['realizadoPor','Realizado por']];
export function rg140Rows(records,year){return (records||[]).filter(isReclamo).filter(r=>!year||ym(r)?.y===+year).sort((a,b)=>String(a.fecha).localeCompare(String(b.fecha))||String(a.numero).localeCompare(String(b.numero),'es',{numeric:true})).map(r=>RG140_COLUMNS.map(([k])=>k==='fecha'||k==='fechaCierre'?dmy(r[k]):r[k]??''))}
const HEADER_MAP=[['numero',/^(n|nro|numero|n°|no)\.?\s*(de\s*)?reclamo|^reclamo\s*n|^n°?$|^correlativo/],['fechaCierre',/fecha\s*(de\s*)?cierre|cierre/],['fecha',/^fecha/],['proveedor',/proveedor/],['tipoProducto',/tipo\s*(de\s*)?producto|categoria|familia/],['producto',/producto|materia\s*prima|insumo/],['area',/area/],['guia',/guia/],['facturaOC',/factura|\boc\b|orden\s*de\s*compra/],['lote',/lote/],['kilos',/kilo|cantidad|unidades/],['defectoPrincipal',/defecto/],['tipoReclamo',/tipo\s*(de\s*)?reclamo|motivo|causa/],['retencion',/retencion|bloque/],['descripcion',/descripcion|detalle|observacion/],['estado',/estado|status|situacion/],['respuestaProveedor',/respuesta|accion|ac\/ap|capa/],['realizadoPor',/realizado|responsable|elaborado/]];
export function mapHeaders(headers){const used=new Set(),out={};headers.forEach((h,i)=>{const t=norm(h);if(!t)return;for(const [key,re] of HEADER_MAP){if(!used.has(key)&&re.test(t)){out[i]=key;used.add(key);break}}});return out}
const toIso=v=>{if(v instanceof Date&&!isNaN(v))return v.toISOString().slice(0,10);if(typeof v==='number'&&v>20000&&v<80000)return new Date(Date.UTC(1899,11,30)+v*86400000).toISOString().slice(0,10);const s=String(v??'').trim();let m=/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/.exec(s);if(m){const y=m[3].length===2?'20'+m[3]:m[3];return `${y}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`}m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s);return m?m[0]:''};
const estadoDe=v=>{const t=norm(v);return /cerr|finaliz|resuelt|ok/.test(t)?'Cerrado':/segui|proceso|pend.*resp|esper/.test(t)?'En seguimiento':'Abierto'};
// Lee un RG-PL-140 existente (cualquier orden de columnas): encuentra la fila de títulos y convierte cada fila en un reclamo.
export function parseRg140(rows){
 let hi=-1,map={};for(let i=0;i<Math.min(rows.length,30);i++){const m=mapHeaders(rows[i]||[]);const keys=Object.values(m);if(keys.includes('proveedor')&&(keys.includes('fecha')||keys.includes('numero'))&&keys.length>=3){hi=i;map=m;break}}
 if(hi<0)return {reclamos:[],error:'No se encontró la fila de títulos (se esperan columnas como Fecha, Proveedor, Producto).'};
 const out=[];for(const row of rows.slice(hi+1)){if(!row||row.every(c=>String(c??'').trim()===''))continue;const r={};for(const [i,k] of Object.entries(map)){const v=row[i];r[k]=k==='fecha'||k==='fechaCierre'?toIso(v):String(v??'').trim()}
  if(!r.proveedor||!r.fecha)continue;r.estado=estadoDe(r.estado);if(r.estado==='Cerrado'&&!r.fechaCierre)r.fechaCierre=r.fecha;out.push(r)}
 return {reclamos:out,columnas:Object.values(map),filaTitulos:hi+1};
}

// ---------- Informe mensual en PowerPoint (gráficos nativos, editables en PowerPoint) ----------
const C={navy:'1F2A44',gold:'F2B705',ink:'222222',muted:'666666',line:'D9DCE3',bg:'F6F7F9',palette:['1F2A44','F2B705','5B7DB1','C9A227','8EA4C8','E3C766','3E5A8A','A68A1A']};
export function buildMonthlyPptx(PptxGenJS,st,tr,opts={}){
 const pptx=new PptxGenJS();pptx.layout='LAYOUT_WIDE';pptx.author='Departamento de Calidad · ACC Global Food';pptx.title=`Informe Consolidado Reclamos a Proveedores · ${st.mes} ${st.year}`;
 const W=13.33,periodo=`${st.mes} ${st.year}`;
 const frame=(s,title,sub)=>{s.background={color:'FFFFFF'};s.addShape(pptx.ShapeType.rect,{x:0,y:0,w:W,h:0.12,fill:{color:C.gold},line:{color:C.gold}});
  s.addText(title,{x:0.6,y:0.35,w:W-1.2,h:0.6,fontFace:'Calibri',fontSize:26,bold:true,color:C.navy});
  if(sub)s.addText(sub,{x:0.6,y:0.95,w:W-1.2,h:0.45,fontFace:'Calibri',fontSize:15,color:C.muted});
  s.addText(`Departamento de Calidad · ${periodo}`,{x:0.6,y:7.05,w:6,h:0.3,fontSize:10,color:C.muted});s.addText('ACC Global Food',{x:W-3.6,y:7.05,w:3,h:0.3,fontSize:10,color:C.muted,align:'right'})};
 const table=(s,head,rows,x,y,w)=>{const body=[[{text:head[0],options:{bold:true,color:'FFFFFF',fill:{color:C.navy}}},{text:head[1],options:{bold:true,color:'FFFFFF',fill:{color:C.navy},align:'center'}}],
  ...rows.map(([k,v],i)=>[{text:k,options:{fill:{color:i%2?'FFFFFF':C.bg}}},{text:String(v),options:{align:'center',fill:{color:i%2?'FFFFFF':C.bg}}}]),
  [{text:'Total general',options:{bold:true,fill:{color:'FFF3C4'}}},{text:String(rows.reduce((a,[,v])=>a+v,0)),options:{bold:true,align:'center',fill:{color:'FFF3C4'}}}]];
  s.addTable(body,{x,y,w,colW:[w-1.2,1.2],fontFace:'Calibri',fontSize:12,color:C.ink,border:{type:'solid',pt:0.5,color:C.line},rowH:0.34})};
 const bars=(s,rows,x,y,w,h,name)=>{if(!rows.length){s.addText('Sin reclamos en el período',{x,y:y+h/2-0.3,w,h:0.6,align:'center',color:C.muted,fontSize:14});return}
  s.addChart(pptx.ChartType.bar,[{name,labels:rows.map(r=>r[0]),values:rows.map(r=>r[1])}],{x,y,w,h,barDir:'bar',chartColors:[C.navy],showValue:true,dataLabelColor:C.ink,dataLabelFontSize:11,catAxisLabelFontSize:11,valAxisHidden:true,valGridLine:{style:'none'},catAxisOrientation:'maxMin'})};
 // 1. Portada
 {const s=pptx.addSlide();s.background={color:C.navy};s.addShape(pptx.ShapeType.rect,{x:0,y:5.9,w:W,h:0.14,fill:{color:C.gold},line:{color:C.gold}});
  s.addText('Informe Consolidado',{x:0.8,y:1.9,w:11,h:0.8,fontSize:40,bold:true,color:'FFFFFF',fontFace:'Calibri'});
  s.addText('Reclamos a Proveedores',{x:0.8,y:2.7,w:11,h:0.8,fontSize:36,color:C.gold,fontFace:'Calibri'});
  s.addText('Departamento de Calidad',{x:0.8,y:3.9,w:11,h:0.5,fontSize:20,color:'FFFFFF'});s.addText(periodo,{x:0.8,y:4.4,w:11,h:0.5,fontSize:20,color:'FFFFFF',bold:true})}
 // 2. Índice
 {const s=pptx.addSlide();frame(s,`Reclamos proveedores · ${periodo}`,'Se detalla a continuación, desglose de reclamos por:');
  s.addText(['Reclamos por producto','Reclamos por proveedor','Reclamos por tipo de defecto','Status del reclamo','Reclamos por defecto','Tendencia '+tr.prev+'/'+tr.cur].map(t=>({text:t,options:{bullet:{code:'25A0'},breakLine:true}})),{x:0.9,y:1.7,w:10,h:4.5,fontSize:20,color:C.ink,paraSpaceAfter:10})}
 // 3. Por producto
 {const s=pptx.addSlide();frame(s,'Reclamos proveedores por producto',`${st.total} reclamo${st.total===1?'':'s'} durante el mes de ${st.mes.toLowerCase()}`);table(s,['Tipo Producto','Total'],st.porProducto,0.6,1.7,5.4);bars(s,st.porProducto,6.4,1.6,6.3,5.2,'Reclamos')}
 // 4. Por tipo de defecto
 {const s=pptx.addSlide();frame(s,'Reclamos por tipo de defecto',st.topDefecto?`${fmtPct(st.topDefecto.pct)} de los reclamos es por ${st.topDefecto.nombre.toLowerCase()}`:'Sin reclamos en el período');
  if(st.porDefecto.length)s.addChart(pptx.ChartType.doughnut,[{name:'Defecto',labels:st.porDefecto.map(r=>r[0]),values:st.porDefecto.map(r=>r[1])}],{x:0.8,y:1.6,w:6.5,h:5.2,holeSize:55,chartColors:C.palette,showPercent:true,showLegend:true,legendPos:'r',legendFontSize:12,dataLabelColor:'FFFFFF',dataLabelFontSize:12});
  table(s,['Defecto principal','Total'],st.porDefecto,7.8,1.8,4.9);if(st.porTipo.length)table(s,['Tipo de reclamo','Total'],st.porTipo,7.8,1.8+0.34*(st.porDefecto.length+2)+0.4,4.9)}
 // 5. Por proveedor
 {const s=pptx.addSlide();frame(s,'Reclamos por proveedor',st.tendenciaProveedor);table(s,['Proveedor','Total'],st.porProveedor,0.6,1.7,5.4);bars(s,st.porProveedor,6.4,1.6,6.3,5.2,'Reclamos')}
 // 6. Status de cierre
 {const s=pptx.addSlide();const cerr=st.porEstado.find(e=>e[0]==='Cerrado')[1];frame(s,'Reclamos proveedores status de cierre',st.total?`${cerr} de ${st.total} reclamos cerrados (${fmtPct(pct(cerr,st.total))})`:'Sin reclamos en el período');
  s.addChart(pptx.ChartType.bar,[{name:'Reclamos',labels:st.porEstado.map(e=>e[0]),values:st.porEstado.map(e=>e[1])}],{x:0.6,y:1.6,w:4.6,h:4.8,barDir:'col',chartColors:[C.navy,C.gold,'5B7DB1'],showValue:true,valAxisHidden:true,valGridLine:{style:'none'},catAxisLabelFontSize:12});
  const rows=[['N°','Proveedor','Producto','Estado'].map(t=>({text:t,options:{bold:true,color:'FFFFFF',fill:{color:C.navy}}})),...st.list.slice(0,14).map((r,i)=>[r.numero||'',r.proveedor||'',r.producto||'',r.estado||'Abierto'].map(t=>({text:String(t),options:{fill:{color:i%2?'FFFFFF':C.bg},color:t==='Cerrado'?'1F7A3A':C.ink}})))];
  s.addTable(rows,{x:5.6,y:1.7,w:7.1,colW:[1.0,2.6,2.3,1.2],fontSize:10.5,border:{type:'solid',pt:0.5,color:C.line},rowH:0.3});if(st.list.length>14)s.addText(`+ ${st.list.length-14} más en el registro RG-PL-140`,{x:5.6,y:6.6,w:7,h:0.3,fontSize:10,color:C.muted})}
 // 7. Tendencia año anterior / actual
 {const s=pptx.addSlide();frame(s,`Reclamos proveedores tendencia ${tr.prev}/${tr.cur}`,`Comparación a ${st.mes.toLowerCase()} de cada año`);
  s.addChart(pptx.ChartType.bar,[{name:String(tr.prev),labels:tr.serie.map(x=>x.mes.slice(0,3)),values:tr.serie.map(x=>x.prev)},{name:String(tr.cur),labels:tr.serie.map(x=>x.mes.slice(0,3)),values:tr.serie.map(x=>x.cur)}],{x:0.6,y:1.6,w:7.6,h:5.2,barDir:'col',barGrouping:'clustered',chartColors:['8EA4C8',C.navy],showLegend:true,legendPos:'b',showValue:true,dataLabelFontSize:9,valGridLine:{color:'EEEEEE'}});
  const box=(y,t1,t2,t3)=>{s.addShape(pptx.ShapeType.roundRect,{x:8.6,y,w:4.1,h:2.4,fill:{color:C.bg},line:{color:C.line},rectRadius:0.08});
   s.addText(t1,{x:8.8,y:y+0.15,w:3.7,h:0.35,fontSize:12,bold:true,color:C.muted});s.addText(t2,{x:8.8,y:y+0.55,w:3.7,h:0.9,fontSize:20,bold:true,color:C.navy});s.addText(t3,{x:8.8,y:y+1.45,w:3.7,h:0.8,fontSize:12,color:C.ink})};
  box(1.6,`Mes de ${st.mes.toLowerCase()}`,`${tr.prev}: ${tr.mes.prev} · ${tr.cur}: ${tr.mes.cur}`,tr.mes.frase);
  box(4.2,`Acumulado enero–${st.mes.toLowerCase()}`,`${tr.prev}: ${tr.acumulado.prev} · ${tr.cur}: ${tr.acumulado.cur}`,tr.acumulado.frase)}
 // 8. Cierre
 {const s=pptx.addSlide();s.background={color:C.navy};s.addShape(pptx.ShapeType.rect,{x:0,y:5.9,w:W,h:0.14,fill:{color:C.gold},line:{color:C.gold}});
  s.addText('Cierre',{x:0.8,y:1.5,w:11,h:0.8,fontSize:40,bold:true,color:'FFFFFF'});s.addText(`Departamento de Calidad · ${periodo}`,{x:0.8,y:2.3,w:11,h:0.5,fontSize:18,color:C.gold});
  s.addText(['Seguimos comprometidos con la calidad,','la mejora continua y la satisfacción de nuestros clientes.'].map(t=>({text:t,options:{breakLine:true}})),{x:0.8,y:3.2,w:11,h:1.4,fontSize:20,color:'FFFFFF'})}
 return pptx;
}

// ---------- RG-CL-114 en PDF (mismo contenido y orden del formulario oficial) ----------
export function buildRg114Pdf(jsPDF,r,{fotos=[],logo=null}={}){
 const doc=new jsPDF({unit:'mm',format:'a4'}),W=210,M=14;let y=14;
 const header=()=>{doc.setDrawColor(60);doc.setLineWidth(0.3);doc.rect(M,y,W-2*M,20);if(logo)try{doc.addImage(logo,'PNG',M+2,y+3,34,14)}catch{}
  doc.setFont('helvetica','bold');doc.setFontSize(14);doc.text('RECLAMO A PROVEEDORES',W/2,y+12,{align:'center'});
  doc.setFontSize(8.5);doc.setFont('helvetica','normal');doc.line(W-M-48,y,W-M-48,y+20);[`CÓDIGO: ${FORM.codigo}`,`VERSIÓN: ${FORM.version}`,`FECHA: ${FORM.fecha}`].forEach((t,i)=>{doc.text(t,W-M-46,y+5.5+i*5.5);if(i<2)doc.line(W-M-48,y+7+i*5.5,W-M,y+7+i*5.5)});y+=26};
 header();
 const cell=(label,value,x,w)=>{doc.setFont('helvetica','bold');doc.setFontSize(9);doc.text(label,x+2,y+5);const lw=doc.getTextWidth(label)+3;doc.setFont('helvetica','normal');doc.text(doc.splitTextToSize(String(value||'—'),w-lw-3)[0]||'',x+lw+1,y+5);doc.rect(x,y,w,8)};
 const half=(W-2*M)/2;
 cell('Producto:',r.producto,M,W-2*M);y+=8;cell('Proveedor:',r.proveedor,M,W-2*M);y+=8;
 [[['Fecha:',dmy(r.fecha)],['Área de no conformidad:',r.area]],[['N° Reclamo:',r.numero],['Guía de Despacho:',r.guia]],[['Kilos/unidades reclamadas:',r.kilos],['Lote:',r.lote||'No aplica']],[['Factura / OC:',r.facturaOC],['Realizado por:',r.realizadoPor]]]
  .forEach(([a,b])=>{cell(a[0],a[1],M,half);cell(b[0],b[1],M+half,half);y+=8});
 y+=4;doc.setFont('helvetica','bold');doc.setFontSize(10);doc.text('Descripción del Reclamo:',M,y+4);y+=7;doc.setFont('helvetica','normal');doc.setFontSize(9.5);
 const desc=doc.splitTextToSize(String(r.descripcion||''),W-2*M-4);doc.rect(M,y,W-2*M,Math.max(30,desc.length*4.4+6));doc.text(desc,M+2,y+5);y+=Math.max(30,desc.length*4.4+6)+5;
 doc.setFont('helvetica','bold');doc.text('Solicitamos:',M,y+4);doc.setFont('helvetica','normal');doc.text(doc.splitTextToSize(r.solicitud||SOLICITUD,W-2*M-26),M+24,y+4);y+=12;
 // Fotos en hoja 2 (registro fotográfico), como en el formulario original.
 if(fotos.length){doc.addPage();y=14;header();doc.setFont('helvetica','bold');doc.setFontSize(10);doc.text('Registro fotográfico',M,y+2);y+=6;
  const cw=(W-2*M-6)/2,ch=62;fotos.slice(0,6).forEach((f,i)=>{const x=M+(i%2)*(cw+6),yy=y+Math.floor(i/2)*(ch+6);try{doc.addImage(f.data,f.format||'JPEG',x,yy,cw,ch,undefined,'FAST')}catch{doc.rect(x,yy,cw,ch)}});y+=Math.ceil(Math.min(fotos.length,6)/2)*(ch+6)}
 if(y>235){doc.addPage();y=14;header()}
 y+=4;[['Defecto Principal:',r.defectoPrincipal],['Tipo Reclamo:',r.tipoReclamo],['En retención/Bloqueado:',r.retencion]].forEach(([a,b])=>{cell(a,b,M,W-2*M);y+=8});
 y+=18;doc.line(W/2-35,y,W/2+35,y);doc.setFont('helvetica','bold');doc.setFontSize(10);doc.text(FIRMA.nombre,W/2,y+5,{align:'center'});doc.setFont('helvetica','normal');doc.text(FIRMA.cargo,W/2,y+10,{align:'center'});
 if(r.estado==='Cerrado'){y+=18;doc.setFontSize(9);doc.setTextColor(31,122,58);doc.text(`Cerrado el ${dmy(r.fechaCierre)}${r.respuestaProveedor?' · Respuesta del proveedor: '+String(r.respuestaProveedor).slice(0,160):''}`,M,y);doc.setTextColor(0)}
 return doc;
}
