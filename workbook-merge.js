// Libro completo (10-11-2026): une varias planillas Excel en UN solo archivo, una pestaña por recepción,
// conservando el formato original de cada hoja (bordes, rellenos, fuentes, celdas combinadas, anchos, logos).
// Funciona a nivel del paquete .xlsx (JSZip), sin depender de DOMParser, para poder probarse en Node.
// Cada fuente aporta una hoja: {name, bytes, sheet?} (sheet = nombre de la hoja dentro del archivo; vacío = la primera).

const NS_MAIN='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const NS_REL='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const REL_WS=NS_REL+'/worksheet',REL_DRAW=NS_REL+'/drawing',REL_IMG=NS_REL+'/image',REL_HL=NS_REL+'/hyperlink';
const CT_WS='application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml';
const CT_DRAW='application/vnd.openxmlformats-officedocument.drawing+xml';
const IMG_TYPES={png:'image/png',jpeg:'image/jpeg',jpg:'image/jpeg',gif:'image/gif',emf:'image/x-emf',wmf:'image/x-wmf',bmp:'image/bmp',tif:'image/tiff',tiff:'image/tiff',svg:'image/svg+xml'};

const attr=(tag,name)=>{const m=new RegExp(`\\s${name.replace(':','\\:')}="([^"]*)"`).exec(tag);return m?m[1]:null};
const unesc=s=>String(s).replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const xesc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const section=(xml,tag)=>{const m=new RegExp(`<${tag}\\b[^>]*?(?:/>|>([\\s\\S]*?)</${tag}>)`).exec(xml||'');return m?(m[1]||''):''};
const items=(inner,tag)=>inner.match(new RegExp(`<${tag}\\b[^>]*?/>|<${tag}\\b[^>]*>[\\s\\S]*?</${tag}>`,'g'))||[];
function relsOf(xml){return items(xml||'','Relationship').map(t=>({id:attr(t,'Id'),type:attr(t,'Type'),target:attr(t,'Target'),external:attr(t,'TargetMode')==='External'}))}
function resolve(fromFile,target){if(target.startsWith('/'))return target.slice(1);const parts=fromFile.split('/').slice(0,-1);for(const s of target.split('/')){if(s==='..')parts.pop();else if(s&&s!=='.')parts.push(s)}return parts.join('/')}
const relsPath=file=>{const p=file.split('/');const f=p.pop();return [...p,'_rels',f+'.rels'].join('/')};

// Nombre de pestaña válido para Excel: máx. 31 caracteres, sin []:*?/\ y sin repetir.
export function safeSheetName(name,used){let base=String(name||'Hoja').replace(/[\[\]:*?\/\\]/g,'-').replace(/^'+|'+$/g,'').trim()||'Hoja';base=base.slice(0,31);let n=base,i=2;while(used.has(n.toLowerCase())){const suf=` (${i++})`;n=base.slice(0,31-suf.length)+suf}used.add(n.toLowerCase());return n}

async function parseSource(JSZip,bytes){
 const zip=await JSZip.loadAsync(bytes);const read=async p=>(await zip.file(p)?.async('string'))||'';
 const ctypes=await read('[Content_Types].xml');
 const rootRels=relsOf(await read('_rels/.rels'));const wbPath=resolve('',rootRels.find(r=>/officeDocument$/.test(r.type||''))?.target||'xl/workbook.xml');
 const wb=await read(wbPath);if(!wb)throw new Error('El archivo no es un Excel válido.');
 const wbRels=relsOf(await read(relsPath(wbPath)));
 const sheets=items(section(wb,'sheets'),'sheet').map((t,i)=>{const rel=wbRels.find(r=>r.id===attr(t,'r:id'));return {index:i,name:unesc(attr(t,'name')||''),path:rel?resolve(wbPath,rel.target):null}});
 const stylesRel=wbRels.find(r=>/\/styles$/.test(r.type||''));const st=stylesRel?await read(resolve(wbPath,stylesRel.target)):'';
 const sstRel=wbRels.find(r=>/\/sharedStrings$/.test(r.type||''));const sstXml=sstRel?await read(resolve(wbPath,sstRel.target)):'';
 const themeRel=wbRels.find(r=>/\/theme$/.test(r.type||''));
 const sst=items(sstXml,'si').map(si=>si.replace(/^<si\b[^>]*>|<\/si>$/g,'').replace(/^<si\b[^>]*\/>$/,''));
 const defaults=Object.fromEntries(items(ctypes,'Default').map(t=>[String(attr(t,'Extension')).toLowerCase(),attr(t,'ContentType')]));
 return {zip,read,wb,wbPath,sheets,sst,defaults,date1904:/<workbookPr\b[^>]*\bdate1904="(1|true)"/.test(wb),
  theme:themeRel?await read(resolve(wbPath,themeRel.target)):'',
  styles:{numFmts:items(section(st,'numFmts'),'numFmt').map(t=>({id:Number(attr(t,'numFmtId')),code:attr(t,'formatCode')})),
   fonts:items(section(st,'fonts'),'font'),fills:items(section(st,'fills'),'fill'),borders:items(section(st,'borders'),'border'),
   xfs:items(section(st,'cellXfs'),'xf'),dxfs:items(section(st,'dxfs'),'dxf')},
  definedNames:items(section(wb,'definedNames'),'definedName')};
}

class StyleBook{
 constructor(){this.lists={fonts:[],fills:[],borders:[],xfs:[],dxfs:[]};this.idx={fonts:new Map(),fills:new Map(),borders:new Map(),xfs:new Map(),dxfs:new Map()};this.numFmts=new Map();this.nextFmt=164;
  this.add('fonts','<font><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font>');
  this.add('fills','<fill><patternFill patternType="none"/></fill>');this.add('fills','<fill><patternFill patternType="gray125"/></fill>');
  this.add('borders','<border><left/><right/><top/><bottom/><diagonal/></border>');
  this.add('xfs','<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>');}
 add(list,xml){const k=xml.replace(/>\s+</g,'><').trim();if(this.idx[list].has(k))return this.idx[list].get(k);const i=this.lists[list].length;this.lists[list].push(k);this.idx[list].set(k,i);return i}
 fmt(id,code){if(id<164||code==null)return id;if(!this.numFmts.has(code))this.numFmts.set(code,this.nextFmt++);return this.numFmts.get(code)}
 // Devuelve los mapas índice-origen → índice-destino de una fuente (se calcula una vez por archivo).
 mapSource(s){
  const codes=new Map(s.styles.numFmts.map(n=>[n.id,n.code]));
  const font=s.styles.fonts.map(x=>this.add('fonts',x)),fill=s.styles.fills.map(x=>this.add('fills',x)),border=s.styles.borders.map(x=>this.add('borders',x));
  const pick=(arr,v)=>arr[Number(v)]??0;
  const xf=s.styles.xfs.map(x=>this.add('xfs',x.replace(/^<xf\b[^>]*?(?=\/?>)/,tag=>{let t=tag;
   const set=(n,v)=>{t=new RegExp(`\\s${n}="`).test(t)?t.replace(new RegExp(`\\s${n}="[^"]*"`),` ${n}="${v}"`):t+` ${n}="${v}"`};
   const nf=Number(attr(tag,'numFmtId')||0);set('numFmtId',this.fmt(nf,codes.get(nf)));set('fontId',pick(font,attr(tag,'fontId')||0));set('fillId',pick(fill,attr(tag,'fillId')||0));set('borderId',pick(border,attr(tag,'borderId')||0));set('xfId',0);return t})));
  const dxf=s.styles.dxfs.map(x=>this.add('dxfs',x));
  return {xf,dxf};
 }
 xml(){const L=this.lists;const fm=[...this.numFmts].map(([code,id])=>`<numFmt numFmtId="${id}" formatCode="${xesc(unesc(code))}"/>`);
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="${NS_MAIN}">${fm.length?`<numFmts count="${fm.length}">${fm.join('')}</numFmts>`:''}<fonts count="${L.fonts.length}">${L.fonts.join('')}</fonts><fills count="${L.fills.length}">${L.fills.join('')}</fills><borders count="${L.borders.length}">${L.borders.join('')}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${L.xfs.length}">${L.xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><dxfs count="${L.dxfs.length}">${L.dxfs.join('')}</dxfs><tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/></styleSheet>`}
}

// Reescribe una hoja para el libro destino: estilos remapeados, textos compartidos → texto en la celda, sin piezas huérfanas.
export function rewriteSheetXml(xml,{xf,dxf,sst,keepRel}){
 const s=v=>xf[Number(v)]??0;
 let out=xml.replace(/<c\b([^>]*?)(\/>|>([\s\S]*?)<\/c>)/g,(m,a,end,body)=>{
  let at=a.replace(/\ss="(\d+)"/,(_,v)=>` s="${s(v)}"`);
  if(/\st="s"/.test(at)){const v=/<v>\s*(\d+)\s*<\/v>/.exec(body||'');at=at.replace(/\st="s"/,'');if(!v)return `<c${at}/>`;const si=sst[Number(v[1])];return si==null?`<c${at}/>`:`<c${at} t="inlineStr"><is>${si}</is></c>`}
  return `<c${at}${end}`});
 out=out.replace(/<row\b[^>]*>/g,t=>t.replace(/\ss="(\d+)"/,(_,v)=>` s="${s(v)}"`)).replace(/<col\b[^>]*\/?>/g,t=>t.replace(/\sstyle="(\d+)"/,(_,v)=>` style="${s(v)}"`));
 out=out.replace(/(<cfRule\b[^>]*?\sdxfId=")(\d+)"/g,(_,p,v)=>`${p}${dxf[Number(v)]??0}"`);
 // Piezas que no se copian (configuración de impresora, comentarios, controles, tablas): se quitan sus referencias.
 out=out.replace(/(<pageSetup\b[^>]*?)\sr:id="[^"]*"/g,'$1');
 out=out.replace(/<mc:AlternateContent\b[\s\S]*?<\/mc:AlternateContent>/g,'');
 for(const tag of ['legacyDrawing','legacyDrawingHF','picture','drawingHF'])out=out.replace(new RegExp(`<${tag}\\b[^>]*\\/>`,'g'),m=>keepRel(attr(m,'r:id'))?m:'');
 out=out.replace(/<(tableParts|oleObjects|controls)\b[\s\S]*?<\/\1>|<(tableParts|oleObjects|controls)\b[^>]*\/>/g,'');
 out=out.replace(/<drawing\b[^>]*\/>/g,m=>keepRel(attr(m,'r:id'))?m:'');
 out=out.replace(/<hyperlink\b[^>]*\/>/g,m=>{const id=attr(m,'r:id');return !id||keepRel(id)?m:m.replace(/\sr:id="[^"]*"/,'')});
 out=out.replace(/\stabSelected="[^"]*"/g,'');
 return out;
}

// sources: [{name, load:async()=>({bytes, sheet}), key?}] · key: identifica el archivo para no volver a leerlo (p. ej. el Excel importado).
export async function buildBook(JSZip,sources,{onProgress}={}){
 if(!JSZip)throw new Error('No se pudo cargar la herramienta para armar el Excel.');
 if(!sources?.length)throw new Error('No hay recepciones para el libro.');
 const out=new JSZip(),styles=new StyleBook(),used=new Set(),parsed=new Map(),maps=new Map(),media=new Map();
 const sheetsXml=[],relsXml=[],overrides=[],defaults={...IMG_TYPES},defined=[];const skipped=[];
 let theme='',nSheet=0,nDraw=0,nImg=0,date1904=false;
 for(let i=0;i<sources.length;i++){
  const src=sources[i];onProgress?.(i,sources.length,src.name);
  try{
   let s=src.key?parsed.get(src.key):null;let wanted=src.sheet??null;
   if(!s){const r=src.bytes?{bytes:src.bytes,sheet:src.sheet}:await src.load();wanted=src.sheet??r.sheet??null;s=await parseSource(JSZip,r.bytes);if(src.key)parsed.set(src.key,s)}
   const sh=wanted?s.sheets.find(x=>x.name===wanted):s.sheets[0];if(!sh?.path)throw new Error(`No existe la hoja «${wanted}»`);
   if(!maps.has(s))maps.set(s,styles.mapSource(s));const {xf,dxf}=maps.get(s);
   if(!theme&&s.theme)theme=s.theme;if(i===0)date1904=s.date1904;Object.assign(defaults,s.defaults);
   const xml=await s.read(sh.path);if(!xml)throw new Error('Hoja vacía');
   const srcRels=relsOf(await s.read(relsPath(sh.path)));const newRels=[];const keep=new Set();
   for(const r of srcRels){
    if(r.type===REL_HL&&r.external){newRels.push(`<Relationship Id="${r.id}" Type="${r.type}" Target="${xesc(unesc(r.target))}" TargetMode="External"/>`);keep.add(r.id);continue}
    if(r.type!==REL_DRAW||r.external)continue;
    const dPath=resolve(sh.path,r.target);let dXml=await s.read(dPath);if(!dXml)continue;
    const dRels=relsOf(await s.read(relsPath(dPath)));const nd=[];
    for(const dr of dRels){
     if(dr.type===REL_IMG&&!dr.external){const iPath=resolve(dPath,dr.target);const mk=(src.key||i)+'|'+iPath;
      if(!media.has(mk)){const f=s.zip.file(iPath);if(!f)continue;const ext=(iPath.split('.').pop()||'png').toLowerCase();const name=`xl/media/image${++nImg}.${ext}`;out.file(name,await f.async('uint8array'));media.set(mk,name)}
      nd.push(`<Relationship Id="${dr.id}" Type="${REL_IMG}" Target="../media/${media.get(mk).split('/').pop()}"/>`)}
     else if(dr.external)nd.push(`<Relationship Id="${dr.id}" Type="${dr.type}" Target="${xesc(unesc(dr.target))}" TargetMode="External"/>`);
    }
    // Anclas que apuntan a piezas no copiadas (gráficos, etc.) se retiran para no dañar el archivo.
    const ok=new Set(nd.map(x=>attr(x,'Id')));
    dXml=dXml.replace(/<xdr:(twoCellAnchor|oneCellAnchor|absoluteAnchor)\b[\s\S]*?<\/xdr:\1>/g,a=>{const ids=[...a.matchAll(/r:(?:embed|link|id)="([^"]+)"/g)].map(m=>m[1]);return ids.every(id=>ok.has(id))?a:''});
    const dn=`xl/drawings/drawing${++nDraw}.xml`;out.file(dn,dXml);if(nd.length)out.file(relsPath(dn),`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${nd.join('')}</Relationships>`);
    overrides.push(`<Override PartName="/${dn}" ContentType="${CT_DRAW}"/>`);
    newRels.push(`<Relationship Id="${r.id}" Type="${REL_DRAW}" Target="../drawings/drawing${nDraw}.xml"/>`);keep.add(r.id);
   }
   let sheetXml=rewriteSheetXml(xml,{xf,dxf,sst:s.sst,keepRel:id=>keep.has(id)});
   const num=++nSheet;if(num===1)sheetXml=sheetXml.replace(/<sheetView\b/,'<sheetView tabSelected="1"');
   const path=`xl/worksheets/sheet${num}.xml`;out.file(path,sheetXml);
   if(newRels.length)out.file(relsPath(path),`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${newRels.join('')}</Relationships>`);
   overrides.push(`<Override PartName="/${path}" ContentType="${CT_WS}"/>`);
   const name=safeSheetName(src.name,used);
   sheetsXml.push(`<sheet name="${xesc(name)}" sheetId="${num}" r:id="rIdS${num}"/>`);relsXml.push(`<Relationship Id="rIdS${num}" Type="${REL_WS}" Target="worksheets/sheet${num}.xml"/>`);
   // Área de impresión y títulos de la hoja original.
   for(const d of s.definedNames){const n=attr(d,'name');if(!/^_xlnm\.(Print_Area|Print_Titles)$/.test(n||'')||Number(attr(d,'localSheetId'))!==sh.index)continue;
    const body=unesc(d.replace(/^<definedName\b[^>]*>|<\/definedName>$/g,''));const q=sh.name.replace(/'/g,"''");
    const ref=body.split(`'${q}'!`).join(`'${name.replace(/'/g,"''")}'!`).split(`${sh.name}!`).join(`'${name.replace(/'/g,"''")}'!`);
    if(/#REF!/.test(ref))continue;defined.push(`<definedName name="${n}" localSheetId="${num-1}">${xesc(ref)}</definedName>`)}
  }catch(e){skipped.push({name:src.name,error:e.message||String(e)})}
 }
 if(!nSheet)throw new Error('No se pudo armar ninguna pestaña: '+(skipped[0]?.error||''));
 const ct=Object.entries(defaults).filter(([e])=>e&&!['xml','rels'].includes(e)).map(([e,t])=>`<Default Extension="${e}" ContentType="${t}"/>`).join('');
 out.file('[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${ct}<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${theme?'<Override PartName="/xl/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>':''}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>${overrides.join('')}</Types>`);
 out.file('_rels/.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${NS_REL}/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`);
 out.file('docProps/core.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:creator>ACC Global Food · Quality Hub</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0,19)}Z</dcterms:created></cp:coreProperties>`);
 out.file('xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="${NS_MAIN}" xmlns:r="${NS_REL}"><workbookPr${date1904?' date1904="1"':''}/><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheetsXml.join('')}</sheets>${defined.length?`<definedNames>${defined.join('')}</definedNames>`:''}<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`);
 out.file('xl/_rels/workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relsXml.join('')}<Relationship Id="rIdSt" Type="${NS_REL}/styles" Target="styles.xml"/>${theme?`<Relationship Id="rIdTh" Type="${NS_REL}/theme" Target="theme/theme1.xml"/>`:''}</Relationships>`);
 out.file('xl/styles.xml',styles.xml());if(theme)out.file('xl/theme/theme1.xml',theme);
 onProgress?.(sources.length,sources.length,'');
 return {bytes:await out.generateAsync({type:'uint8array',compression:'DEFLATE'}),sheets:nSheet,skipped};
}
