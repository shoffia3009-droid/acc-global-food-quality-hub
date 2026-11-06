import {mkdir,writeFile,copyFile,readdir} from 'node:fs/promises';import {resolve,dirname,join} from 'node:path';import {fileURLToPath} from 'node:url';
const [output,target,...flags]=process.argv.slice(2);
if(!output||!target)throw Error('Output directory and protected application origin required');
if(flags.some(flag=>flag!=='--preview'))throw Error('Unknown Hosting entry option');
const preview=flags.includes('--preview'),url=new URL(target);
if(url.protocol!=='https:'||url.origin!==target||(!/^acsa-quality-hub-backend(?:-[a-z0-9-]+)?-shoffia3009-4600\.vercel\.app$/.test(url.hostname)&&url.hostname!=='acsa-quality-hub-backend.vercel.app'))throw Error('Expected the exact ACSA Vercel origin');
const isPreviewDeployment=url.hostname.includes('-git-');
if(preview&&!isPreviewDeployment)throw Error('Preview must target an ACSA Preview deployment');
if(!preview&&isPreviewDeployment)throw Error('Production must not target a temporary ACSA Preview deployment');
const base=resolve(output),pub=join(base,'public');
await mkdir(pub,{recursive:true});
// Never publish leftover application files or credentials from an earlier build.
if((await readdir(pub)).length)throw Error('Hosting public directory must be empty');
const source=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
await copyFile(join(source,'assets/globalfood-logo.svg'),join(pub,'logo.svg'));
await writeFile(join(pub,'index.html'),'<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ACSA · Acceso protegido</title><link rel="stylesheet" href="entry.css"></head><body><main><img src="logo.svg" alt="ACC Global Food"><p class="eyebrow">DEPARTAMENTO DE CALIDAD</p><h1>ACSA Quality Hub</h1><p>Recepciones, despachos, archivos y trazabilidad en un acceso protegido.</p><a href="'+target+'">Entrar a ACSA</a><p class="detail">Se conserva la protección de Vercel. Después de acceder, inicia sesión con tu cuenta autorizada de Calidad.</p>'+(preview?'<p class="notice">ENTORNO DE PRUEBA · Los cambios no afectan producción.</p>':'')+'</main></body></html>');
await writeFile(join(pub,'entry.css'),'body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f5f6f7;color:#20262b;font:17px/1.5 Arial,sans-serif}main{width:min(85vw,540px);padding:40px;background:white;border-radius:20px;box-shadow:0 12px 50px #172d4212}img{width:220px;max-width:80%;height:auto}.eyebrow{margin-top:34px;font-size:12px;letter-spacing:.13em;color:#715700;font-weight:bold}h1{font-size:34px;line-height:1.2}a{display:block;padding:15px 22px;margin:28px 0;background:#ffd526;color:#151515;text-decoration:none;font-weight:bold;border-radius:10px;text-align:center}a:focus-visible{outline:3px solid #185a9d;outline-offset:4px}.detail{font-size:14px;color:#59636b}.notice{font-size:13px;background:#fff3cd;padding:12px;border-radius:8px}');
await writeFile(join(base,'firebase.json'),JSON.stringify({hosting:{site:'recepciones-despachos',public:'public',ignore:['firebase.json','**/.*'],headers:[{source:'**',headers:[{key:'Cache-Control',value:'no-store'},{key:'X-Content-Type-Options',value:'nosniff'},{key:'X-Frame-Options',value:'DENY'},{key:'Referrer-Policy',value:'no-referrer'},{key:'Content-Security-Policy',value: "default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'"}]}]}},null,2));console.log('Protected Hosting entry prepared; no API proxy or protection exception');

