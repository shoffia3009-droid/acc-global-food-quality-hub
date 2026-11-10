// Reclamos a Proveedores (10-11-2026): registro RG-CL-114, informe mensual (PPT con gráficos editables) y registro RG-PL-140.
// Lógica pura (sin DOM) para poder probarla en Node; la interfaz vive en reclamos-ui.js.
// Formatos copiados de los archivos reales de la Jefatura de Calidad (10-11-2026):
// Los documentos se generan SOBRE los archivos originales, sin modificar su formato (reclamos-plantillas.js):
//  · RG-CL-114_RECLAMO_21-2026_WANYO.docx  → Word del reclamo.
//  · RECLAMOS_PROVEEDORES_OCTUBRE_2026.pptx → informe mensual (ACC Commerce a la izquierda, ACC Global Food a la derecha).
//  · RG-PL-140_NC_PROVEEDORES_E_INSUMOS.xls → registro anual (logo, títulos, 8 columnas, pie con firmas y sus estilos).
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
const serial=iso=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||'');return m?Math.round((Date.UTC(+m[1],+m[2]-1,+m[3])-Date.UTC(1899,11,30))/86400000):null};
const lineas=(text,width)=>String(text||'').split(/\n/).reduce((n,p)=>n+Math.max(1,Math.ceil(p.length/Math.max(4,(width-1)*1.15))),0);
// Estilos de celda tomados de la propia planilla: fila 14 = fila de reclamo, fila 21 = renglón vacío, fila 22 = último renglón.
const rowStyles=(xml,r)=>{const m=xml.match(new RegExp(`<row r="${r}"[^>]*>([\\s\\S]*?)</row>`));const out={};if(m)for(const c of m[1].matchAll(/<c r="([A-Z]+)\d+" s="(\d+)"/g))out[c[1]]=c[2];return out};
export async function fillRg140Template(JSZip,template,rows){
 const zip=await JSZip.loadAsync(template),path='xl/worksheets/sheet1.xml';let xml=await zip.file(path).async('string');
 const slots=20,n=Math.max(rows.length,slots),shift=n-slots,lastRow=2+n;
 const S={data:rowStyles(xml,14),pad:rowStyles(xml,21),last:rowStyles(xml,22)};
 const rowRe=/<row r="(\d+)"[^>]*>[\s\S]*?<\/row>|<row r="(\d+)"[^>]*\/>/g;
 const dataRows=rows.map((r,i)=>{const rr=3+i,st=rr===lastRow?S.last:S.data,cells=COLS.map((c,j)=>{const key=RG140_COLUMNS[j][0],ref=c+rr,s=st[c]?` s="${st[c]}"`:'';
   if(key==='fecha'){const v=serial(r.fecha);return v?`<c r="${ref}"${s}><v>${v}</v></c>`:`<c r="${ref}"${s}/>`}
   const v=r[key];return v===''||v===undefined||v===null?`<c r="${ref}"${s}/>`:`<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`}).join('');
  const h=Math.min(409,Math.max(19.5,13*Math.max(...COLS.map((c,j)=>lineas(r[RG140_COLUMNS[j][0]],WIDTH[c])))+4));
  return `<row r="${rr}" ht="${h}" customHeight="true">${cells}</row>`});
 for(let rr=3+rows.length;rr<=lastRow;rr++){const st=rr===lastRow?S.last:S.pad;dataRows.push(`<row r="${rr}" ht="19.5" customHeight="true">${COLS.map(c=>`<c r="${c}${rr}"${st[c]?` s="${st[c]}"`:''}/>`).join('')}</row>`)}
 const kept=[];let footer=[];
 xml=xml.replace(/<sheetData>([\s\S]*)<\/sheetData>/,(m,body)=>{for(const mm of body.matchAll(rowRe)){const r=+(mm[1]||mm[2]);if(r<=2)kept.push(mm[0]);else if(r>=23)footer.push(mm[0].replace(/(<row r=")(\d+)(")/,(a,p,q,s2)=>p+(+q+shift)+s2).replace(/(<c r="[A-Z]+)(\d+)(")/g,(a,p,q,s2)=>p+(+q+shift)+s2))}
  return `<sheetData>${kept.join('')}${dataRows.join('')}${footer.join('')}</sheetData>`});
 const mv=ref=>ref.replace(/([A-Z]+)(\d+)/g,(a,c,r)=>c+(+r>=23?+r+shift:+r));
 xml=xml.replace(/<mergeCell ref="([^"]+)"\/>/g,(a,ref)=>`<mergeCell ref="${mv(ref)}"/>`).replace(/<dimension ref="([^"]+)"\/>/,(a,ref)=>`<dimension ref="${mv(ref)}"/>`);
 zip.file(path,xml);
 const wb=await zip.file('xl/workbook.xml').async('string');zip.file('xl/workbook.xml',wb.replace(/(\$B\$1:\$J\$)(\d+)/,(a,p,q)=>p+(+q+shift)));
 return zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
}
