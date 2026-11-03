import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
export async function extractMailPdf(bytes){
 const canvas=await import('@napi-rs/canvas');
 globalThis.DOMMatrix ||= canvas.DOMMatrix;globalThis.Path2D ||= canvas.Path2D;globalThis.ImageData ||= canvas.ImageData;
 const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');
 const task=pdfjs.getDocument({data:new Uint8Array(bytes),isEvalSupported:false,maxImageSize:16000000});
 const pdf=await task.promise;
 let worker,usedOcr=false;const pages=[];
 try{
  if(pdf.numPages>5)throw Error('PDF supera el límite de 5 páginas; requiere revisión manual');
  for(let n=1;n<=pdf.numPages;n++){
   const page=await pdf.getPage(n),content=await page.getTextContent();
   let text=content.items.map(x=>x.str+(x.hasEOL?'\n':' ')).join('');
   if(text.replace(/\s/g,'').length<40){
    usedOcr=true;
    if(!worker){const {createWorker}=await import('tesseract.js');const cachePath=join(tmpdir(),'acsa-mail-ocr');await mkdir(cachePath,{recursive:true});worker=await createWorker('spa+eng',1,{cachePath,logger:()=>{}});}
    const size=page.getViewport({scale:1}),scale=Math.min(2,2400/Math.max(size.width,size.height));
    const viewport=page.getViewport({scale}),image=canvas.createCanvas(Math.ceil(viewport.width),Math.ceil(viewport.height));
    await page.render({canvas:image,canvasContext:image.getContext('2d'),viewport}).promise;
    text=(await worker.recognize(image.toBuffer('image/png'))).data.text||'';
   }
   pages.push(text);page.cleanup();
  }
  if(!pages.join('').trim())throw Error('No se pudo leer el PDF; requiere revisión manual');
  return {text:pages.join('\n'),method:usedOcr?'ocr':'pdf-text'};
 }finally{if(worker)await worker.terminate();await task.destroy();}
}


