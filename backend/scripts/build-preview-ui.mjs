import {readdir,copyFile,mkdir,cp,readFile,writeFile,rm} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
if(process.env.VERCEL_ENV==='preview'){
 const backend=resolve(dirname(fileURLToPath(import.meta.url)),'..'),source=resolve(backend,'..'),target=join(backend,'public');
 await mkdir(target,{recursive:true});
 for(const file of await readdir(source)){if(file==='index.html'||/^[a-z][a-z0-9-]*\.(?:js|css)$/.test(file))await copyFile(join(source,file),join(target,file));}
 await cp(join(source,'assets'),join(target,'assets'),{recursive:true});
 await writeFile(join(target,'config.js'),(await readFile(join(target,'config.js'),'utf8'))+'\nwindow.ACSA_API_BASE_URL=location.origin;\n');
 const entries=[];async function walk(dir,prefix=''){for(const entry of await readdir(dir,{withFileTypes:true})){const relative=prefix+entry.name;if(entry.isDirectory())await walk(join(dir,entry.name),relative+'/');else entries.push([relative,(await readFile(join(dir,entry.name))).toString('base64')]);}}await walk(target);
 await writeFile(join(backend,'preview-ui.generated.mjs'),'export default '+JSON.stringify(Object.fromEntries(entries))+';\n');
 console.log('Prepared same-origin authenticated Preview UI');
}
