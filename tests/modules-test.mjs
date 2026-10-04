import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {resolveAql,decideAql,resolveAqlInspection,decideAqlInspection} from '../aql-engine.js';
import {lifeStatus,calendarDay} from '../life-engine.js';
import {MASTER_POOL_IDS,DAILY_POOL_CONDITIONS,dailyReviewId,dailyReviewProgress,isDuplicateDailyReview} from '../piscinas.js';

for(const file of ['app.js','piscinas.js','aql-engine.js','life-engine.js','sync-store.js','ai-expert.js','sw.js','config.js']){
 execFileSync(process.execPath,['--check',fileURLToPath(new URL(`../${file}`,import.meta.url))]);
}

const context={window:{}};vm.runInNewContext(fs.readFileSync(new URL('../assets/nch44-data.js',import.meta.url),'utf8'),context);
const data=context.window.NCH44_DATA;

for(const [lot,n] of [[500,50],[1000,80],[2000,125],[5000,200],[20000,315]])assert.equal(resolveAql(data,lot,'II','Normal','1.0').sample,n);
assert.equal(resolveAql(data,100,'II','Normal','2.5').sample,20);
const arrow=resolveAql(data,100,'II','Normal','1.0');assert.ok(arrow.sample>0);assert.equal(arrow.re,arrow.ac+1);
for(const n of [0,1,-10,2.5,NaN])assert.throws(()=>resolveAql(data,n,'II','Normal','1.0'));
const plan={sample:20,ac:1,re:2};assert.equal(decideAql(plan,''),'PENDIENTE');assert.equal(decideAql(plan,1),'ACEPTAR');assert.equal(decideAql(plan,2),'RECHAZAR');assert.throws(()=>decideAql(plan,21));
const inspection=resolveAqlInspection(data,{lot:1000,level:'II',type:'Normal',critical:'0',major:'2.5',minor:'4.0'});
assert.equal(decideAqlInspection(inspection,{critical:0,major:0,minor:0}).overall,'ACEPTAR');
assert.equal(decideAqlInspection(inspection,{critical:1,major:0,minor:0}).overall,'RECHAZAR');

assert.equal(calendarDay('2026-02-30'),null);
assert.equal(lifeStatus('2026-01-01','2027-01-01','2026-09-28').days,95);
assert.equal(lifeStatus('2026-01-01','2026-09-27','2026-09-28').status,'expired');
assert.equal(lifeStatus('2026-01-01','2026-09-28','2026-09-28').status,'today');
assert.equal(lifeStatus('2026-01-01','2026-10-27','2026-09-28').status,'soon');
assert.equal(lifeStatus('2026-01-01','2026-10-28','2026-09-28').status,'orange');
assert.equal(lifeStatus('','2026-10-10','2026-09-28').pct,null);
assert.equal(lifeStatus('2027-01-01','2028-01-01','2026-09-28').status,'invalid');
assert.equal(lifeStatus('2026-09-05','2026-09-07','2026-09-06').pct,50);


assert.equal(MASTER_POOL_IDS.length,100);
assert.deepEqual(MASTER_POOL_IDS,Array.from({length:100},(_,i)=>String(i+1)));
for(const condition of ['Buena','Mala','Vacía','Drenada','Sucia','Tapa rota','Sin tapa','Tapa sucia','Sin agua','Restos de fruta','Mal olor / fermentación','Rebalse','En clorito','Lista para lavar']) assert.ok(DAILY_POOL_CONDITIONS.includes(condition));
assert.equal(MASTER_POOL_IDS[0],'1');
assert.equal(MASTER_POOL_IDS[99],'100');
assert.equal(new Set(MASTER_POOL_IDS).size,100);
assert.equal(dailyReviewId('2026-10-04','1'),'daily-review-20261004-001');
assert.equal(dailyReviewId('2026-10-04','100'),'daily-review-20261004-100');
assert.throws(()=>dailyReviewId('2026-10-04','0'));
assert.throws(()=>dailyReviewId('2026-10-04','101'));
const poolReviews=[
 {id:'daily-review-20261004-001',pool:'1',kind:'daily_review',data:{fecha:'2026-10-04'}},
 {id:'daily-review-20261004-100',pool:'100',kind:'daily_review',data:{fecha:'2026-10-04'}},
 {id:'daily-review-20261003-002',pool:'2',kind:'daily_review',data:{fecha:'2026-10-03'}},
];
assert.equal(dailyReviewProgress(poolReviews,'2026-10-04').reviewed,2);
assert.equal(dailyReviewProgress(poolReviews,'2026-10-04').pending,98);
assert.equal(dailyReviewProgress(poolReviews,'2026-10-05').reviewed,0);
assert.equal(dailyReviewProgress(poolReviews,'2026-10-05').pending,100);
assert.equal(isDuplicateDailyReview(poolReviews[0],{...poolReviews[0]}),true);

const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
for(const bad of ["$('[data-aql-evidence]',list).forEach","$('[data-aql-file-remove]',box).forEach","$('[data-temp-preview]',box).forEach","$('[data-evidence]').forEach","$('[data-pdf]').forEach","$('[data-ft]',$('#reqList')).forEach","$('[data-ft-remove]',$('#reqList')).forEach"]){
 const index=app.indexOf(bad);assert.ok(index<0 || app[index-1]==='$',`Selector múltiple incorrecto: ${bad}`);
}
assert.match(app,/job\.collection==='qualityEvidence'\?\{\.\.\.job\.payload\}/);
assert.match(app,/job\.payload\?\.deleted===true/);
assert.ok(!app.includes("if(host.querySelector('.photo-tools'))return"),'Los controles de foto existentes deben conectarse, no quedar inactivos.');
assert.match(app,/let tools=host\.querySelector\('\.photo-tools'\)/);
assert.match(app,/if\(take\)take\.onclick=\(\)=>openCamera\(input\)/);
assert.match(app,/if\(choose\)choose\.onclick=\(\)=>input\.click\(\)/);
assert.match(app,/syncRetryTimer=setTimeout\(\(\)=>\{syncRetryTimer=null;if\(navigator\.onLine\)\{void flushPending\(\);void syncPendingMedia\(\)\}\},delay\);/);
const sw=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');
assert.match(sw,/acsa-shell-20261004-home-(?:pools-fix-\d+|exact-\d+)/);
assert.match(sw,/app\.js\?v=20261004-qh-home-\d+/);
assert.match(sw,/styles\.css\?v=20261004-qh-home-\d+/);
assert.match(sw,/piscinas\.js\?v=20261004-home-piscinas-5/);
assert.match(sw,/piscinas\.css\?v=20261004-home-piscinas-5/);
const index=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
assert.match(index,/id="qhPeriods"/);
assert.match(index,/id="qhDispatchChart"/);
assert.match(index,/id="qhUpcoming"/);
assert.match(index,/piscinas\.css\?v=20261004-home-piscinas-\d+/);
assert.doesNotMatch(index,/Camiones despachados|Kg despachados/);
assert.match(app,/new Set\(dispatches\.map\(record=>String\(record\.cliente/);
assert.match(app,/record\.type==='despacho'&&record\.estado==='Despachado'/);
assert.match(app,/record\.fechaFinal\|\|record\.fecha/);
assert.match(app,/Sin datos/);
const styles=fs.readFileSync(new URL('../styles.css',import.meta.url),'utf8');
assert.doesNotMatch(styles,/\.qh-orbit|\.qh-lines|\.qh-brain:before|\.qh-brain:after/);
assert.match(styles,/@media\(prefers-reduced-motion:reduce\)/);
for(const [,path] of sw.matchAll(/["']\.\/([^"']+)["']/g)){
 const localPath=decodeURIComponent(path.split('?')[0]);
 if(localPath)assert.ok(fs.existsSync(new URL(`../${localPath}`,import.meta.url)),`Recurso de precache inexistente: ${localPath}`);
}
console.log('AQL, Vida Útil, selectores y persistencia: pruebas estáticas/unitarias aprobadas.');
