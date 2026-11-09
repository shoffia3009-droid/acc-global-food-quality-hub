import {test,expect} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {Pool} from 'pg';
test('new registration remains pending after retry and cannot enter the application',async({page})=>{
 const email='synthetic-pending-ui@example.invalid',password='Synthetic-Pending-Only-2026!';
 await page.goto('/');await page.locator('#showRegisterBtn').click();
 await page.locator('#registerName').fill('PRUEBA REGISTRO PENDIENTE');
 await page.locator('#registerEmail').fill(email);await page.locator('#registerPassword').fill(password);await page.locator('#registerPassword2').fill(password);
 await page.locator('#registerBtn').click();await expect(page.locator('#pendingView')).toBeVisible({timeout:45000});
 await expect(page.locator('#appView')).toBeHidden();
 const url='http://127.0.0.1:8080/v1/projects/demo-acsa-ui/databases/(default)/documents/usuariosAutorizados/'+encodeURIComponent(email);
 await expect.poll(async()=>{const r=await fetch(url,{headers:{authorization:'Bearer owner'}});return r.status===200?(await r.json()).fields.activo.booleanValue:null;},{timeout:45000}).toBe(false);
 await page.locator('#pendingRefreshBtn').click();await expect(page.locator('#pendingMsg')).toContainText('pendiente de autorización');
 const profile=await(await fetch(url,{headers:{authorization:'Bearer owner'}})).json();expect(profile.fields.activo.booleanValue).toBe(false);expect(profile.fields.rol.stringValue).toBe('consulta');
 await page.screenshot({path:'test-results/pending-registration.png',fullPage:true});
 await writeFile('test-results/pending-registration.json',JSON.stringify({scope:'Real browser, Firebase emulators and production control rules',active:false,role:'consulta',retryDidNotActivate:true,operationalAccess:false},null,2));
});
test('Reception PDF persists and reopens with matching bytes in a fresh session',async({browser,page})=>{
 const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:false});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 async function login(p){await p.goto('/');await p.locator('#email').fill('synthetic-ui@example.invalid');await p.locator('#password').fill('Synthetic-UI-Only-2026!');await p.locator('#loginBtn').click();await expect(p.locator('[data-go="recepcion"]').first()).toBeVisible({timeout:45000});}
 try{
 await login(page);await page.locator('[data-go="recepcion"]').first().click();await page.locator('[data-reception-section="materia"]').click();
 await page.locator('[data-reception-record-kind="rg-cl-001"]').click();
 const form=page.locator('#rg001Form');await expect(form).toBeVisible();
 // The actual form defines its RG-001 fields; fill required inputs rather than bypassing submission.
 for(const input of await form.locator('input[required]:visible,textarea[required]:visible').all()){
  const type=await input.getAttribute('type');if(type==='file'||type==='hidden'||await input.getAttribute('readonly')!==null)continue;
  await input.fill(type==='date'?'2026-11-02':type==='time'?'10:00':type==='number'?'9999910':'PRUEBA PDF CI');
 }
 await form.locator('[name="proveedor"]').fill('PRUEBA PDF CI');
 await form.locator('[name="fecha"]').fill('2026-11-02');
 await form.locator('[name="rg001_recepcion"]').fill('9999910');
 await form.locator('[name="variedad"]').fill('PRUEBA');
 await form.locator('input[name="adjuntos"]').setInputFiles(fileURLToPath(new URL('synthetic.pdf',import.meta.url)));
 await form.getByRole('button',{name:/Guardar registro/i}).click();
 await expect.poll(async()=>Number((await pool.query("SELECT count(*) AS n FROM acsa_files WHERE status='complete' AND filename='synthetic.pdf'")).rows[0].n),{timeout:60000}).toBe(1);
 await expect.poll(async()=>Number((await pool.query("SELECT count(*) AS n FROM acsa_documents WHERE collection_path='qualityEvidence'")).rows[0].n),{timeout:60000}).toBeGreaterThan(0);
 const context=await browser.newContext();await context.addInitScript(()=>{globalThis.__openedEvidenceBlobs=[];const original=URL.createObjectURL;URL.createObjectURL=function(blob){globalThis.__openedEvidenceBlobs.push(blob);return Reflect.apply(original,this,[blob]);};});const fresh=await context.newPage();fresh.on('dialog',d=>d.accept());await login(fresh);
 await fresh.locator('button[data-view="registros"]').first().click();await fresh.locator('#searchInput').fill('PRUEBA PDF CI');
 const row=fresh.locator('#recordsList .rec-card').filter({hasText:'PRUEBA PDF CI'}).first();await expect(row).toBeVisible({timeout:30000});
 await row.getByRole('button',{name:/Evidencias/}).click();const dialog=fresh.locator('.evidence-manager-dialog');await expect(dialog).toBeVisible();
 const downloaded=fresh.waitForResponse(r=>/\/api\/files\/[a-f0-9-]+$/.test(new URL(r.url()).pathname)&&r.request().method()==='GET'&&r.status()===200);
 await dialog.getByRole('button',{name:'Ver',exact:true}).click();const response=await downloaded;const expected=await readFile(new URL('synthetic.pdf',import.meta.url));
 // Attachment bodies can be unavailable to Chromium's network observer. Check the actual Blob opened by the UI.
 await expect.poll(()=>fresh.evaluate(()=>globalThis.__openedEvidenceBlobs.filter(b=>b.type==='application/pdf').length),{timeout:30000}).toBe(1);
 const browserBytes=await fresh.evaluate(async()=>Array.from(new Uint8Array(await globalThis.__openedEvidenceBlobs.find(b=>b.type==='application/pdf').arrayBuffer())));
 expect(Buffer.from(browserBytes).equals(expected)).toBe(true);
 // 09-11-2026: «Ver» abre el visor integrado (PDF dentro de la app); se cierra antes de usar «Descargar».
 const viewer=fresh.locator('.qhv-evidence');await expect(viewer.locator('iframe.qhv-pdf')).toBeVisible();await viewer.locator('[data-qhv-close]').click();await expect(viewer).toHaveCount(0);
 const pdfDownload=fresh.waitForEvent('download');
 await dialog.getByRole('button',{name:'Descargar',exact:true}).click();
 const savedPdf=await pdfDownload;
 expect(savedPdf.suggestedFilename()).toBe('synthetic.pdf');
 expect((await readFile(await savedPdf.path())).equals(expected)).toBe(true);
 expect(response.headers()['x-acsa-sha256']).toBe(createHash('sha256').update(expected).digest('hex'));
 const sha=createHash('sha256').update(expected).digest('hex');const {rows:[file]}=await pool.query("SELECT id,sha256,byte_length FROM acsa_files WHERE filename='synthetic.pdf' AND status='complete'");expect(file.sha256).toBe(sha);expect(file.byte_length).toBe(expected.length);
 const {rows:[audit]}=await pool.query('SELECT count(*) AS n FROM acsa_file_events WHERE file_id=$1 AND action=$2',[file.id,'complete']);expect(Number(audit.n)).toBe(1);
 await fresh.screenshot({path:'test-results/pdf-evidence.png',fullPage:true});await writeFile('test-results/pdf-verification.json',JSON.stringify({scope:'Isolated CI browser + real API + real local PostgreSQL + Firebase emulators',productionAccess:false,uiPdfRoundTrip:true,freshBrowserContext:true,bytes:expected.length,sha256:sha,pageErrors:errors},null,2));expect(errors).toEqual([]);await context.close();
 }finally{await pool.end();}
});


