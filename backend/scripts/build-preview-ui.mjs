import {readdir,copyFile,mkdir,cp,readFile,writeFile,rm} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {localFirebase} from './local-firebase.mjs';
if(['preview','production'].includes(process.env.VERCEL_ENV)||process.env.ACSA_SERVE_UI==='true'){
 const backend=resolve(dirname(fileURLToPath(import.meta.url)),'..'),source=resolve(backend,'..'),target=join(backend,'public');
 await mkdir(target,{recursive:true});
 for(const file of await readdir(source)){if(file==='index.html'||/^[a-z][a-z0-9-]*\.(?:js|css)$/.test(file))await copyFile(join(source,file),join(target,file));}
 await cp(join(source,'assets'),join(target,'assets'),{recursive:true});
 // Synthetic attachment for browser verification; never include it in a production build.
 await rm(join(target,'assets','prueba-publicacion.pdf'),{force:true});
if(process.env.VERCEL_ENV==='preview'){
await copyFile(join(backend,'tests','ui','synthetic.pdf'),join(target,'assets','prueba-publicacion.pdf'));
await writeFile(join(target,'index.html'),(await readFile(join(target,'index.html'),'utf8')).replace('</title>',' · Prueba</title>'));
await writeFile(join(target,'styles.css'),(await readFile(join(target,'styles.css'),'utf8'))+'\nbody::after{content: \"ENTORNO DE PRUEBA · No usar para operación real\";position:fixed;right:12px;bottom:12px;z-index:9999;background:#fff3cd;color:#614900;padding:8px 12px;border:1px solid #dcc46c;border-radius:8px;font:600 12px sans-serif;pointer-events:none}\n');
}
 await writeFile(join(target,'config.js'),(await readFile(join(target,'config.js'),'utf8'))+'\nwindow.ACSA_API_BASE_URL=location.origin;\n');
 await localFirebase(target);
 const entries=[];async function walk(dir,prefix=''){for(const entry of await readdir(dir,{withFileTypes:true})){const relative=prefix+entry.name;if(entry.isDirectory())await walk(join(dir,entry.name),relative+'/');else entries.push([relative,(await readFile(join(dir,entry.name))).toString('base64')]);}}await walk(target);
 await writeFile(join(backend,'preview-ui.generated.mjs'),'export default '+JSON.stringify(Object.fromEntries(entries))+';\n');
 console.log('Prepared same-origin authenticated application UI');
}

