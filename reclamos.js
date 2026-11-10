// Reclamos a Proveedores (10-11-2026): registro RG-CL-114, informe mensual (PPT con gráficos editables) y registro RG-PL-140.
// Lógica pura (sin DOM) para poder probarla en Node; la interfaz vive en reclamos-ui.js.
// Formatos copiados de los archivos reales de la Jefatura de Calidad (10-11-2026):
//  · RG-CL-114_RECLAMO_21-2026_WANYO.docx  → PDF tamaño carta, mismo encabezado, mismos campos y orden.
//  · RECLAMOS_PROVEEDORES_OCTUBRE_2026.pptx → mismas 8 diapositivas: ACC Commerce (rojo) a la izquierda y ACC Global Food (amarillo) a la derecha.
//  · RG-PL-140_NC_PROVEEDORES_E_INSUMOS.xls → misma planilla (logo, títulos, 8 columnas, pie con firmas), rellenada desde la app.
export const MESES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
export const MES3=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
export const EMPRESAS=['ACC Global Food','ACC Commerce'];
export const GF=EMPRESAS[0],CM=EMPRESAS[1];
export const ESTADOS=['Abierto','En seguimiento','Cerrado'];
export const AREAS=['RECEPCIÓN','BODEGA','PROCESO','DESPACHO','CLIENTE'];
export const DEFECTOS=['Contaminación','Envase no conforme','No cumple envase','Especificación técnica','Materia extraña','Calidad del producto','Documentación','Cantidad / peso','Transporte','Rotulado','Otro'];
export const TIPOS=['Plagas','Materia extraña','Físico','Químico','Microbiológico','Sensorial','Envase / embalaje','Administrativo','Otro'];
export const RETENCION=['En retención/bloqueado','Liberado con observación','Rechazado / devuelto','No aplica'];
export const DOC_TRANSPORTE=['Guía de Despacho','B/L / Contenedor'];
export const SOLICITUD='el envío de las acciones correctivas y preventivas correspondientes';
export const FIRMA={nombre:'Geraldine Zamorano',cargo:'Jefe Gestión y Aseguramiento'};
export const FORM={codigo:'RG-CL-114',version:'0',fecha:'13-02-2023'};

const norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').trim().toLowerCase();
const up=s=>String(s??'').trim().replace(/\s+/g,' ').toUpperCase();
export const isReclamo=r=>r?.type==='reclamo'&&r.estado!=='Anulado'&&r.eliminado!==true;
export const empresaDe=r=>EMPRESAS.includes(r?.empresa)?r.empresa:GF;
const ym=r=>{const m=/^(\d{4})-(\d{2})/.exec(String(r.fecha||''));return m?{y:+m[1],m:+m[2]}:null};
export const dmy=iso=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso||''));return m?`${m[3]}-${m[2]}-${m[1]}`:String(iso||'')};

// N° correlativo del año y de la empresa: «NN-AAAA» (21-2026 → 22-2026). Nunca reutiliza el N° de un anulado.
export function nextNumero(records,year,empresa=GF){
 const used=(records||[]).filter(r=>r?.type==='reclamo'&&empresaDe(r)===empresa).map(r=>/^(\d{1,4})-(\d{4})$/.exec(String(r.numero||''))).filter(m=>m&&+m[2]===+year).map(m=>+m[1]);
 return `${String((used.length?Math.max(...used):0)+1).padStart(2,'0')}-${year}`;
}
const count=(list,key)=>{const map=new Map();for(const r of list){const k=up(key(r))||'SIN DATO';map.set(k,(map.get(k)||0)+1)}return [...map.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))};
export const pct=(a,b)=>b?Math.round(a*1000/b)/10:0;
export const fmtPct=v=>(Math.round(+v*10)/10).toFixed(1).replace('.',',')+'%';
const ofMonth=(records,year,month,empresa)=>(records||[]).filter(isReclamo).filter(r=>empresaDe(r)===empresa).filter(r=>{const d=ym(r);return d&&d.y===+year&&d.m===+month});

// Estadística del mes de una empresa (lo que muestra cada lado de las diapositivas).
export function monthStats(records,year,month,empresa=GF){
 const list=ofMonth(records,year,month,empresa);
 const total=list.length,porProducto=count(list,r=>r.tipoProducto||r.producto),porProveedor=count(list,r=>r.proveedor),porDefecto=count(list,r=>r.defectoPrincipal),porTipo=count(list,r=>r.tipoReclamo);
 const porEstado=ESTADOS.map(e=>[e,list.filter(r=>(r.estado||'Abierto')===e).length]);
 const cerrados=porEstado[2][1];
 const top=rows=>rows[0]?{nombre:rows[0][0],n:rows[0][1],pct:pct(rows[0][1],total)}:null;
 const mes=MESES[month-1];
 return {empresa,year:+year,month:+month,mes,total,list,porProducto,porProveedor,porDefecto,porTipo,porEstado,cerrados,abiertos:total-cerrados,
  topProveedor:top(porProveedor),topDefecto:top(porDefecto),
  // Textos de los recuadros, con la misma redacción de la PPT de octubre 2026.
  textoTotal:`${total} reclamo${total===1?'':'s'} durante el mes de ${mes.toLowerCase()}`,
  textoProveedor:porProveedor[0]&&porProveedor[0][1]>1?`${fmtPct(pct(porProveedor[0][1],total))} de los reclamos pertenecen a ${titulo(porProveedor[0][0])}`:total?'No existe una tendencia definida':'Sin reclamos en el mes',
  textoDefecto:total&&porDefecto[0]?`${fmtPct(pct(porDefecto[0][1],total))} de los reclamos es por ${porDefecto[0][0].toLowerCase()}`:'Sin reclamos en el mes'};
}
const titulo=s=>String(s).toLowerCase().replace(/(^|[\s(])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase());

// Cifras de meses sin registros en la app (tomadas de la PPT de octubre 2026). La app manda cuando tiene reclamos de ese mes.
export const HISTORICO_BASE={
 [GF]:{2025:{1:3,2:0,3:1,4:0,5:2,6:1,7:1,8:1,9:0,10:1},2026:{1:3,2:0,3:1,4:0,5:2,6:1,7:3,8:2,9:3,10:5}},
 [CM]:{2025:{1:12,2:10,3:22,4:23,5:18,6:24},2026:{1:11,2:15,3:12,4:13,5:23,6:13}}};
export function mergeHistorico(base,extra){const out=JSON.parse(JSON.stringify(base||{}));for(const [e,ys] of Object.entries(extra||{})){if(!EMPRESAS.includes(e))continue;out[e]=out[e]||{};for(const [y,ms] of Object.entries(ys||{})){out[e][y]={...(out[e][y]||{}),...ms}}}return out}
// Tendencia año anterior vs actual de una empresa: barras por mes y recuadro con el acumulado (como la PPT).
// Meses incluidos: desde enero hasta el último mes con datos del año actual (≤ mes del informe).
export function trend(records,year,month,historico=HISTORICO_BASE,empresa=GF){
 const hist=historico?.[empresa]||{};
 const has=(y,m)=>ofMonth(records,y,m,empresa).length>0||(hist?.[y]?.[m]!==undefined&&hist[y][m]!==''&&hist[y][m]!==null);
 const n=(y,m)=>{const app=ofMonth(records,y,m,empresa).length;if(app)return app;const h=hist?.[y]?.[m];return h===undefined||h===null||h===''?0:+h};
 const prev=+year-1,cur=+year;let last=0;for(let m=1;m<=+month;m++)if(has(cur,m))last=m;if(!last)last=+month;
 const serie=[];let ytdPrev=0,ytdCur=0;for(let m=1;m<=last;m++){const a=n(prev,m),b=n(cur,m);ytdPrev+=a;ytdCur+=b;serie.push({mes:MESES[m-1],corto:MES3[m-1],prev:a,cur:b})}
 const frase=(a,b)=>!a?`Sin reclamos en ${prev} para comparar.`:b>=a?`Los reclamos aumentaron un ${fmtPct(pct(b-a,a))} respecto de ${prev}.`:`Los reclamos disminuyeron un ${fmtPct(pct(a-b,a))} respecto de ${prev}.`;
 return {empresa,prev,cur,hasta:last,mesHasta:MESES[last-1],acumulado:{prev:ytdPrev,cur:ytdCur,frase:frase(ytdPrev,ytdCur)},mes:{prev:n(prev,+month),cur:n(cur,+month),frase:frase(n(prev,+month),n(cur,+month))},serie};
}

// ---------- RG-PL-140: «Registro no conformidades proveedores M. prima e insumos» (ACC Global Food) ----------
// Mismas 8 columnas de la planilla oficial, en el mismo orden.
export const RG140_COLUMNS=[['fecha','Fecha'],['numero','N° de reclamo'],['proveedor','Nombre proveedor'],['producto','Insumo/ Materia Prima'],['kilos','Cantidad'],['guia','Guia o Factura'],['descripcion','No conformidad'],['observaciones','Observaciones']];
export function observacionesDe(r){if(r.observaciones)return String(r.observaciones);
 const partes=[r.estado||'Abierto'];if(r.retencion==='En retención/bloqueado'&&r.estado!=='Cerrado')partes[0]+='. Producto en retención';
 if(r.respuestaProveedor)partes.push(`Respuesta proveedor: ${r.respuestaProveedor}`);if(r.estado==='Cerrado'&&r.fechaCierre)partes.push(`Cerrado el ${dmy(r.fechaCierre)}`);return partes.join('. ')}
// Año del registro: el del N° (07-2026 es de 2026 aunque la fecha esté mal digitada); si no hay N°, el de la fecha.
export const anioDe=r=>{const m=/^\d{1,4}-(\d{4})$/.exec(String(r.numero||''));return m?+m[1]:ym(r)?.y};
export function rg140Rows(records,year,empresa=GF){return (records||[]).filter(isReclamo).filter(r=>empresaDe(r)===empresa).filter(r=>!year||anioDe(r)===+year)
 .sort((a,b)=>String(a.numero).localeCompare(String(b.numero),'es',{numeric:true})||String(a.fecha).localeCompare(String(b.fecha)))
 .map(r=>({fecha:r.fecha||'',numero:r.numero||'',proveedor:r.proveedor||'',producto:r.producto||'',kilos:r.kilos||'',guia:[r.guia,r.facturaOC].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(' / '),descripcion:r.descripcion||'',observaciones:observacionesDe(r)}))}

const HEADER_MAP=[['numero',/^(n|nro|numero|n°|no)\.?\s*(de\s*)?reclamo|^reclamo\s*n|^n°?$|^correlativo/],['fechaCierre',/fecha\s*(de\s*)?cierre|cierre/],['fecha',/^fecha/],['proveedor',/proveedor/],['tipoProducto',/tipo\s*(de\s*)?producto|categoria|familia/],['producto',/producto|materia\s*prima|insumo/],['area',/area/],['guia',/guia/],['facturaOC',/factura|\boc\b|orden\s*de\s*compra/],['lote',/lote/],['kilos',/kilo|cantidad|unidades/],['defectoPrincipal',/defecto/],['tipoReclamo',/tipo\s*(de\s*)?reclamo|motivo|causa/],['retencion',/retencion|bloque/],['descripcion',/descripcion|detalle|no\s*conformidad/],['observaciones',/observacion/],['estado',/estado|status|situacion/],['respuestaProveedor',/respuesta|accion|ac\/ap|capa/],['realizadoPor',/realizado|responsable|elaborado/]];
export function mapHeaders(headers){const used=new Set(),out={};headers.forEach((h,i)=>{const t=norm(h);if(!t)return;for(const [key,re] of HEADER_MAP){if(!used.has(key)&&re.test(t)){out[i]=key;used.add(key);break}}});return out}
const toIso=v=>{if(v instanceof Date&&!isNaN(v))return v.toISOString().slice(0,10);if(typeof v==='number'&&v>20000&&v<80000)return new Date(Date.UTC(1899,11,30)+v*86400000).toISOString().slice(0,10);const s=String(v??'').trim();let m=/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/.exec(s);if(m){const y=m[3].length===2?'20'+m[3]:m[3];return `${y}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`}m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s);return m?m[0]:''};
// Estado a partir de «Status» o, en el RG-PL-140, de la columna «Observaciones» («Abierto. Producto en retención», «Cerrado», respuesta del proveedor…).
const estadoDe=v=>{const t=norm(v);return /^cerr|finaliz|resuelt/.test(t)?'Cerrado':/segui|en proceso|respuesta proveedor/.test(t)?'En seguimiento':'Abierto'};
// Lee un RG-PL-140 existente (cualquier orden de columnas): encuentra la fila de títulos y convierte cada fila en un reclamo.
export function parseRg140(rows,{empresa=GF}={}){
 let hi=-1,map={};for(let i=0;i<Math.min(rows.length,30);i++){const m=mapHeaders(rows[i]||[]);const keys=Object.values(m);if(keys.includes('proveedor')&&(keys.includes('fecha')||keys.includes('numero'))&&keys.length>=3){hi=i;map=m;break}}
 if(hi<0)return {reclamos:[],avisos:[],error:'No se encontró la fila de títulos (se esperan columnas como Fecha, N° de reclamo y Nombre proveedor).'};
 const out=[],avisos=[];for(const row of rows.slice(hi+1)){if(!row||row.every(c=>String(c??'').trim()===''))continue;const r={empresa};for(const [i,k] of Object.entries(map)){const v=row[i];r[k]=k==='fecha'||k==='fechaCierre'?toIso(v):String(v??'').trim()}
  if(!r.proveedor||!r.fecha)continue;
  const fuente=r.estado||r.observaciones||'';r.estado=estadoDe(fuente);if(/retenc|bloque/.test(norm(fuente)))r.retencion='En retención/bloqueado';
  if(r.observaciones&&!/^(abierto|cerrado|sin respuesta)\b/i.test(r.observaciones.trim()))r.respuestaProveedor=r.observaciones;
  if(r.estado==='Cerrado'&&!r.fechaCierre)r.fechaCierre=r.fecha;
  const nm=/^(\d{1,4})-(\d{4})$/.exec(r.numero||'');if(nm&&r.fecha.slice(0,4)!==nm[2])avisos.push(`El reclamo ${r.numero} tiene fecha ${dmy(r.fecha)}: el año no coincide con el N°. Revise la fecha en el Excel.`);
  out.push(r)}
 // Números que faltan en la secuencia (por ejemplo 12 al 15): se informan, no se inventan.
 const porAnio=new Map();for(const r of out){const m=/^(\d{1,4})-(\d{4})$/.exec(r.numero||'');if(m){if(!porAnio.has(m[2]))porAnio.set(m[2],new Set());porAnio.get(m[2]).add(+m[1])}}
 for(const [y,set] of porAnio){const max=Math.max(...set),faltan=[];for(let i=1;i<max;i++)if(!set.has(i))faltan.push(String(i).padStart(2,'0')+'-'+y);if(faltan.length)avisos.push(`No aparecen en el archivo los N° ${faltan.join(', ')}.`)}
 return {reclamos:out,avisos,columnas:Object.values(map),filaTitulos:hi+1};
}

// Rellena la planilla oficial RG-PL-140 (assets/reclamos/RG-PL-140-plantilla.xlsx, hecha desde el .xls real).
// Mantiene logo, título, código, anchos, pie (INSUMOS / MP, responsables y firmas). Filas 3–22 = 20 renglones; si hay más, el pie baja.
const xmlEsc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
const COLS=['B','C','D','E','F','G','H','I'],WIDTH={B:13.4,C:13.4,D:31.2,E:22.4,F:14.8,G:14.8,H:46.9,I:78.3};
export const RG140_STYLE={fecha:73,centro:74,texto:75};
const serial=iso=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||'');return m?Math.round((Date.UTC(+m[1],+m[2]-1,+m[3])-Date.UTC(1899,11,30))/86400000):null};
const lineas=(text,width)=>String(text||'').split(/\n/).reduce((n,p)=>n+Math.max(1,Math.ceil(p.length/Math.max(4,(width-1)*1.15))),0);
export async function fillRg140Template(JSZip,template,rows){
 const zip=await JSZip.loadAsync(template),path='xl/worksheets/sheet1.xml';let xml=await zip.file(path).async('string');
 const slots=20,n=Math.max(rows.length,slots),shift=n-slots,lastRow=2+n;
 const rowRe=/<row r="(\d+)"[^>]*>[\s\S]*?<\/row>|<row r="(\d+)"[^>]*\/>/g;
 const dataRows=rows.map((r,i)=>{const rr=3+i,cells=COLS.map((c,j)=>{const key=RG140_COLUMNS[j][0],ref=c+rr;
   if(key==='fecha'){const s=serial(r.fecha);return s?`<c r="${ref}" s="${RG140_STYLE.fecha}"><v>${s}</v></c>`:`<c r="${ref}" s="${RG140_STYLE.fecha}"/>`}
   const st=['descripcion','observaciones','proveedor','producto'].includes(key)?RG140_STYLE.texto:RG140_STYLE.centro;const v=r[key];
   return v===''||v===undefined||v===null?`<c r="${ref}" s="${st}"/>`:`<c r="${ref}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`}).join('');
  const h=Math.min(409,Math.max(19.5,13*Math.max(...COLS.map((c,j)=>lineas(r[RG140_COLUMNS[j][0]],WIDTH[c])))+4));
  return `<row r="${rr}" ht="${h}" customHeight="true">${cells}</row>`});
 for(let rr=3+rows.length;rr<=lastRow;rr++)dataRows.push(`<row r="${rr}" ht="19.5" customHeight="true">${COLS.map((c,j)=>`<c r="${c}${rr}" s="${j===0?RG140_STYLE.fecha:RG140_STYLE.centro}"/>`).join('')}</row>`);
 const kept=[];let footer=[];
 xml=xml.replace(/<sheetData>([\s\S]*)<\/sheetData>/,(m,body)=>{for(const mm of body.matchAll(rowRe)){const r=+(mm[1]||mm[2]);if(r<=2)kept.push(mm[0]);else if(r>=23)footer.push(mm[0].replace(/(<row r=")(\d+)(")/,(a,p,q,s2)=>p+(+q+shift)+s2).replace(/(<c r="[A-Z]+)(\d+)(")/g,(a,p,q,s2)=>p+(+q+shift)+s2))}
  return `<sheetData>${kept.join('')}${dataRows.join('')}${footer.join('')}</sheetData>`});
 const mv=ref=>ref.replace(/([A-Z]+)(\d+)/g,(a,c,r)=>c+(+r>=23?+r+shift:+r));
 xml=xml.replace(/<mergeCell ref="([^"]+)"\/>/g,(a,ref)=>`<mergeCell ref="${mv(ref)}"/>`).replace(/<dimension ref="([^"]+)"\/>/,(a,ref)=>`<dimension ref="${mv(ref)}"/>`);
 zip.file(path,xml);
 const wb=await zip.file('xl/workbook.xml').async('string');zip.file('xl/workbook.xml',wb.replace(/(\$B\$1:\$J\$)(\d+)/,(a,p,q)=>p+(+q+shift)).replace(/<sheet name="[^"]*"/,'<sheet name="RG-PL-140"'));
 return zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
}

// ---------- Informe mensual en PowerPoint: réplica de RECLAMOS_PROVEEDORES_OCTUBRE_2026.pptx ----------
// Gráficos nativos (se editan en PowerPoint con «Editar datos»). img: {clave:{data:'image/png;base64,…'}|{path}} con los recursos de assets/reclamos.
export const PPT_IMAGES=['acc-company','flechas','puntos-1','puntos-2','global-food','barra-inferior','paralelogramo','subrayado','linea-roja','commerce','check','calendario'];
const ROJO='C00000',AMARILLO='F2A900',AMARILLO2='FFC000',GRIS='595959',GRIS_CLARO='A6A6A6';
export function buildMonthlyPptx(PptxGenJS,{year,month,gf,cm},img={}){
 const pptx=new PptxGenJS();pptx.layout='LAYOUT_WIDE';pptx.author='Departamento de Calidad · ACC Global Food';
 const mes=MESES[month-1],periodo=`${mes} ${year}`;pptx.title=`Informe Consolidado Reclamos a Proveedores · ${periodo}`;
 const pic=(s,k,o)=>{if(img[k])s.addImage({...img[k],...o})};
 const F='Arial';
 const frame=(s,title)=>{pic(s,'flechas',{x:0.16,y:0,w:2.14,h:1.16});pic(s,'barra-inferior',{x:0,y:7.27,w:13.33,h:0.23});pic(s,'paralelogramo',{x:11.93,y:0,w:1.41,h:0.64});pic(s,'subrayado',{x:2.3,y:1.08,w:1.89,h:0.12});
  s.addText(title,{x:2.13,y:0.34,w:9.6,h:0.61,fontFace:F,fontSize:24,color:'000000',valign:'middle'})};
 const LADOS=[{st:cm.st,tr:cm.tr,logo:'commerce',color:ROJO,x:0.75},{st:gf.st,tr:gf.tr,logo:'global-food',color:AMARILLO,x:7.0}];const PW=5.6;
 const logo=(s,L,y=1.3)=>pic(s,L.logo,L.logo==='commerce'?{x:L.x+PW/2-1.55,y,w:3.17,h:1.23}:{x:L.x+PW/2-2.0,y:y+0.05,w:4.0,h:1.19});
 const callout=(s,L,lines,y,w=3.3)=>s.addText(lines.map((t,i)=>({text:t,options:{breakLine:i<lines.length-1}})),{shape:pptx.ShapeType.roundRect,rectRadius:0.12,x:L.x+PW/2-w/2,y,w,h:0.28+0.24*lines.length,fill:{color:L.color},line:{color:L.color},color:'FFFFFF',bold:true,fontFace:F,fontSize:12,align:'center',valign:'middle'});
 const tabla=(s,L,head,rows,y)=>{const top=rows.slice(0,10);if(rows.length>10)top.push(['OTROS ('+(rows.length-10)+')',rows.slice(10).reduce((a,[,v])=>a+v,0)]);
  const H={bold:true,color:'FFFFFF',fill:{color:'000000'}},T={bold:true,color:'FFFFFF',fill:{color:'000000'}};
  const body=[[{text:head,options:{...H,align:'center'}},{text:'Total',options:{...H,align:'center'}}],...(top.length?top:[['Sin reclamos en el mes',0]]).map(([k,v])=>[{text:k},{text:String(v),options:{align:'center'}}]),
   [{text:'Total general',options:{...T,align:'left'}},{text:String(rows.reduce((a,[,v])=>a+v,0)),options:{...T,align:'center'}}]];
  const rowH=0.27;s.addTable(body,{x:L.x+0.2,y,w:PW-0.4,colW:[PW-1.4,1.0],fontFace:'Calibri',fontSize:13,color:'000000',border:{type:'solid',pt:0.75,color:'000000'},rowH,valign:'middle'});return y+rowH*body.length};
 const caja=(s,L,y,h)=>s.addShape(pptx.ShapeType.rect,{x:L.x+0.15,y,w:PW-0.3,h,fill:{color:'FFFFFF'},line:{color:L.logo==='commerce'?'D9D9D9':'2F5597',width:0.75}});
 const vacio=(s,L,y,h)=>s.addText('Sin reclamos en el mes',{x:L.x+0.15,y:y+h/2-0.3,w:PW-0.3,h:0.6,align:'center',fontFace:F,fontSize:13,color:GRIS});
 // 1. Portada
 {const s=pptx.addSlide();s.addShape(pptx.ShapeType.rect,{x:0,y:0,w:1.76,h:7.5,fill:{color:ROJO},line:{color:ROJO}});
  s.addShape(pptx.ShapeType.rtTriangle,{x:0,y:5.9,w:1.76,h:1.6,fill:{color:'000000'},line:{color:'000000'},flipH:false});
  s.addShape(pptx.ShapeType.line,{x:0,y:5.9,w:2.3,h:1.6,line:{color:'FFFFFF',width:6},flipV:true});
  pic(s,'puntos-2',{x:0,y:-0.15,w:2.13,h:2.13});pic(s,'flechas',{x:1.69,y:0,w:2.5,h:1.16});s.addShape(pptx.ShapeType.line,{x:4.19,y:0.73,w:9.15,h:0,line:{color:ROJO,width:0.75}});
  s.addText('Departamento de Calidad',{x:2.1,y:1.44,w:5.8,h:0.63,fontFace:F,fontSize:20,italic:true,color:'000000',align:'left'});pic(s,'linea-roja',{x:2.2,y:2.13,w:4.59,h:0.08});
  s.addText([{text:'Informe Consolidado',options:{breakLine:true}},{text:'Reclamos a Proveedores'}],{x:1.84,y:2.32,w:10.81,h:1.7,fontFace:F,fontSize:40,bold:true,color:'000000',align:'center',valign:'middle'});
  pic(s,'acc-company',{x:3.28,y:4.19,w:2.96,h:1.66});pic(s,'global-food',{x:7.3,y:4.55,w:3.6,h:1.07});
  s.addShape(pptx.ShapeType.line,{x:2.34,y:5.71,w:2.34,h:0,line:{color:'000000',width:1}});s.addText(periodo,{x:2.1,y:5.87,w:5,h:1.0,fontFace:F,fontSize:32,color:'595959'})}
 // 2. Índice
 {const s=pptx.addSlide();frame(s,`Reclamos proveedores · ${periodo}`);
  s.addText([{text:'Se detalla a continuación, desglose de reclamos por:',options:{bold:true,breakLine:true}},{text:' ',options:{breakLine:true}},
   ...['Reclamos por Producto','Reclamos por proveedor','Reclamos por tipo de defecto','Status del reclamo','Reclamos por defecto',`Tendencia ${year-1}/${year}`].map((t,i,a)=>({text:t,options:{bullet:true,breakLine:i<a.length-1}}))],
   {x:2.2,y:1.75,w:9.2,h:3.9,fontFace:F,fontSize:20,color:'000000',valign:'top',paraSpaceAfter:4});
  pic(s,'commerce',{x:0.9,y:5.8,w:3.17,h:1.23});pic(s,'global-food',{x:7.97,y:5.95,w:3.96,h:1.18})}
 // 3. Por producto
 {const s=pptx.addSlide();frame(s,'Reclamos proveedores por producto');for(const L of LADOS){logo(s,L);const end=tabla(s,L,'Tipo Producto',L.st.porProducto,2.75);callout(s,L,[L.st.textoTotal],Math.max(4.9,end+0.4))}}
 // 4. Por tipo de defecto
 {const s=pptx.addSlide();frame(s,'Reclamos por tipo de defecto');for(const L of LADOS){logo(s,L);caja(s,L,2.7,2.9);
   if(L.st.porDefecto.length)s.addChart(pptx.ChartType.bar,[{name:'Total',labels:L.st.porDefecto.map(r=>r[0]),values:L.st.porDefecto.map(r=>r[1])}],{x:L.x+0.25,y:2.75,w:PW-0.5,h:2.8,barDir:'col',chartColors:[GRIS],showValue:true,dataLabelFontSize:9,dataLabelColor:'000000',catAxisLabelFontSize:8,valAxisLabelFontSize:8,valGridLine:{color:'E7E6E6',size:0.5},showTitle:true,title:'Reclamos por tipo de defecto',titleFontSize:10,titleColor:'595959',barGapWidthPct:80});else vacio(s,L,2.7,2.9);
   callout(s,L,[L.st.textoDefecto],5.8)}}
 // 5. Por proveedor
 {const s=pptx.addSlide();frame(s,'Reclamos por proveedor');for(const L of LADOS){logo(s,L);const end=tabla(s,L,'Proveedor',L.st.porProveedor,2.65);callout(s,L,[L.st.textoProveedor],Math.max(4.9,end+0.4))}}
 // 6. Status de cierre
 {const s=pptx.addSlide();frame(s,'Reclamos proveedores status de cierre');for(const L of LADOS){logo(s,L);caja(s,L,2.6,3.9);
   const st=L.st;if(st.total)s.addChart(pptx.ChartType.pie,[{name:'Estado',labels:['Abierto','Cerrado'],values:[st.abiertos,st.cerrados]}],{x:L.x+0.25,y:2.65,w:PW-0.5,h:3.8,chartColors:[GRIS,L.color],showPercent:true,showValue:false,showLegend:true,legendPos:'r',legendFontSize:9,dataLabelColor:'FFFFFF',dataLabelFontSize:10,showTitle:true,title:'Status de cierre',titleFontSize:10,titleColor:'595959'});else vacio(s,L,2.6,3.9)}}
 // 7. Tendencia año anterior / actual
 {const s=pptx.addSlide();frame(s,`Reclamos Proveedores tendencia ${year-1}/${year}`);for(const L of LADOS){logo(s,L);caja(s,L,2.75,3.05);const tr=L.tr;
   s.addChart(pptx.ChartType.bar,[{name:String(tr.prev),labels:tr.serie.map(x=>x.corto),values:tr.serie.map(x=>x.prev)},{name:String(tr.cur),labels:tr.serie.map(x=>x.corto),values:tr.serie.map(x=>x.cur)}],
    {x:L.x+0.2,y:2.8,w:PW-0.4,h:2.95,barDir:'col',barGrouping:'clustered',chartColors:L.logo==='commerce'?['7F7F7F',ROJO]:['404040',AMARILLO2],showValue:true,dataLabelFontSize:8,dataLabelColor:'000000',catAxisLabelFontSize:8,valAxisLabelFontSize:8,valGridLine:{color:'E7E6E6',size:0.5},showLegend:true,legendPos:'b',legendFontSize:8,showTitle:true,title:'Tendencia',titleFontSize:10,titleColor:'595959',barGapWidthPct:60});
   const hasta=tr.hasta<12?` (enero–${tr.mesHasta.toLowerCase()})`:'';
   callout(s,L,[`${tr.prev}: ${tr.acumulado.prev} reclamos${hasta}`,`${tr.cur}: ${tr.acumulado.cur} reclamos`,tr.acumulado.frase],5.95,3.6)}}
 // 8. Cierre
 {const s=pptx.addSlide();s.addShape(pptx.ShapeType.rect,{x:0,y:0,w:1.76,h:7.5,fill:{color:ROJO},line:{color:ROJO}});
  s.addShape(pptx.ShapeType.rtTriangle,{x:0,y:5.9,w:1.76,h:1.6,fill:{color:'000000'},line:{color:'000000'}});s.addShape(pptx.ShapeType.line,{x:0,y:5.9,w:2.3,h:1.6,line:{color:'FFFFFF',width:6},flipV:true});
  pic(s,'puntos-2',{x:0,y:-0.15,w:2.13,h:2.13});pic(s,'flechas',{x:1.69,y:0,w:2.5,h:1.16});s.addShape(pptx.ShapeType.line,{x:4.19,y:0.73,w:9.15,h:0,line:{color:'000000',width:0.75}});
  s.addText('Departamento de Calidad',{x:4.58,y:1.42,w:5.83,h:0.63,fontFace:F,fontSize:20,italic:true,color:'000000',align:'center'});pic(s,'linea-roja',{x:5.21,y:2.12,w:4.59,h:0.08});
  s.addText('Cierre',{x:2.76,y:2.5,w:9.75,h:1.2,fontFace:F,fontSize:44,bold:true,color:'000000',align:'center'});
  s.addText('Cerramos esta presentación',{x:4.74,y:3.6,w:5.83,h:0.63,fontFace:F,fontSize:20,color:ROJO,align:'center'});
  s.addShape(pptx.ShapeType.line,{x:4.0,y:5.01,w:7.26,h:0,line:{color:'000000',width:2.25}});pic(s,'check',{x:7.13,y:4.53,w:0.96,h:0.96});
  s.addText([{text:'Seguimos comprometidos con la calidad',options:{breakLine:true}},{text:'La mejora continua y la satisfacción de nuestros clientes'}],{x:4.0,y:5.7,w:7.26,h:0.81,fontFace:F,fontSize:12,italic:true,color:'000000',align:'center'});
  pic(s,'calendario',{x:2.26,y:6.59,w:0.65,h:0.65});s.addText(periodo,{x:3.01,y:6.63,w:2.6,h:0.6,fontFace:F,fontSize:14,color:'595959'});s.addShape(pptx.ShapeType.line,{x:3.11,y:7.12,w:1.48,h:0,line:{color:ROJO,width:2.25}});
  pic(s,'acc-company',{x:10.73,y:6.11,w:2.42,h:1.36})}
 return pptx;
}

// ---------- RG-CL-114 en PDF: réplica del formulario Word (carta, encabezado en cada hoja, fotos de a dos) ----------
export function buildRg114Pdf(jsPDF,r,{fotos=[],logo=null}={}){
 const doc=new jsPDF({unit:'mm',format:'letter'}),W=215.9,H=279.4,ML=15,MR=11,CW=W-ML-MR;let y=0;
 const header=()=>{const top=12,h=21,c1=34,c3=48;doc.setDrawColor(0);doc.setLineWidth(0.3);doc.rect(ML,top,CW,h);doc.line(ML+c1,top,ML+c1,top+h);doc.line(W-MR-c3,top,W-MR-c3,top+h);
  if(logo)try{doc.addImage(logo.data||logo,logo.format||'JPEG',ML+3,top+4.5,28,11.3)}catch{}
  doc.setFont('helvetica','bold');doc.setFontSize(12);doc.text('RECLAMO A PROVEEDORES',(ML+c1+W-MR-c3)/2,top+8,{align:'center'});
  [['CODIGO:',FORM.codigo],['VERSIÓN:',FORM.version],['FECHA:',FORM.fecha]].forEach(([a,b],i)=>{const yy=top+i*7;if(i)doc.line(W-MR-c3,yy,W-MR,yy);doc.setFont('helvetica','bold');doc.setFontSize(8);doc.text(a,W-MR-c3+3,yy+4.8);doc.setFont('helvetica','normal');doc.text(b,W-MR-c3+3+doc.getTextWidth(a)+2,yy+4.8)});
  y=top+h+7};
 const newPage=()=>{doc.addPage('letter');header()};
 header();
 // Recuadro de datos: una línea por campo, etiqueta en negrita (como el Word).
 const box0=y;doc.setFontSize(9);const doc2=r.tipoDocumento==='B/L / Contenedor'?'B/L / Contenedor:':'Guía de Despacho:';
 const datos=[['Producto:',up(r.producto)],['Proveedor:',r.proveedor],['Fecha:',dmy(r.fecha)],['Área de no conformidad:',r.area],['N° Reclamo:',r.numero],[doc2,r.guia],['Kilos/unidades reclamadas:',r.kilos],['Lote:',r.lote||'No aplica'],['Factura / OC:',r.facturaOC],['Realizado por:',r.realizadoPor]];
 y+=4.2;for(const [a,b] of datos){doc.setFont('helvetica','bold');doc.text(a,ML+2,y);const lw=doc.getTextWidth(a);doc.setFont('helvetica','normal');doc.text(doc.splitTextToSize(String(b||'—'),CW-lw-6)[0]||'',ML+3.5+lw,y);y+=4.6}
 y-=2.2;doc.line(ML,y,W-MR,y);y+=4;doc.setFont('helvetica','bold');doc.text('Descripción del Reclamo:',ML+2,y);y+=7;
 doc.setFont('helvetica','normal');doc.setFontSize(10);
 const parrafos=[...String(r.descripcion||'').split(/\n\s*\n|\n/).filter(p=>p.trim()),`Solicitamos: ${r.solicitud||SOLICITUD}.`.replace(/\.\.$/,'.')];
 const pageBox=(from,to)=>doc.rect(ML,from,CW,to-from);
 let boxTop=box0;
 for(const p of parrafos){for(const line of doc.splitTextToSize(p,CW-4)){if(y>H-16){pageBox(boxTop,H-10);newPage();boxTop=y-2;y+=3}doc.text(line,ML+2,y);y+=4.6}y+=3}
 // Fotos de a dos, del mismo tamaño (el Word las pone a continuación de la descripción).
 const fw=(CW-14)/2,fh=fw*0.75;fotos.forEach((f,i)=>{if(i%2===0){if(y+fh>H-14){pageBox(boxTop,H-10);newPage();boxTop=y-2;y+=2}}const x=ML+5+(i%2)*(fw+4);try{doc.addImage(f.data,f.format||'JPEG',x,y,fw,fh,undefined,'FAST')}catch{doc.rect(x,y,fw,fh)}if(i%2===1||i===fotos.length-1)y+=fh+3});
 {const end=Math.min(H-10,Math.max(y+2,boxTop+40));pageBox(boxTop,end);y=end+6}
 // Recuadro final: defecto, tipo, retención y firma.
 if(y+62>H-10)newPage();
 const b0=y;doc.rect(ML,b0,CW,5);y=b0+12;doc.setFontSize(9);doc.setFont('helvetica','normal');
 for(const [a,b] of [['Defecto Principal:',r.defectoPrincipal],['Tipo Reclamo:',r.tipoReclamo],['En retención/Bloqueado:',r.retencion]]){doc.text(`${a} ${b||'—'}`,ML+2,y);y+=4.6}
 y+=16;doc.setLineWidth(0.2);doc.line(W/2-28,y,W/2+28,y);y+=5;doc.setFont('helvetica','bold');doc.text(FIRMA.nombre,W/2,y,{align:'center'});y+=4.5;doc.setFont('helvetica','normal');doc.text(FIRMA.cargo,W/2,y,{align:'center'});
 if(r.estado==='Cerrado'){y+=7;doc.setFontSize(8.5);doc.setTextColor(31,122,58);doc.text(doc.splitTextToSize(`Cerrado el ${dmy(r.fechaCierre)}${r.respuestaProveedor?' · Respuesta del proveedor: '+String(r.respuestaProveedor).slice(0,240):''}`,CW-6),ML+2,y);doc.setTextColor(0);y+=8}
 doc.setLineWidth(0.3);doc.rect(ML,b0+5,CW,Math.max(y+8,b0+60)-(b0+5));
 return doc;
}
