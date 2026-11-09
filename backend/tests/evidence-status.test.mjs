import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../../app.js',import.meta.url),'utf8');
const enrich=source.slice(source.indexOf('function enrichWithRemote('),source.indexOf('\nfunction slimRecordEvidence'));
const render=source.slice(source.indexOf('function renderRecords(){'),source.indexOf("\n$('#searchInput').oninput"));
function history(local,remote,write=false,record={},admin=false){
 const host={innerHTML:'',querySelectorAll:()=>[]},summary={textContent:''};
 const context={document:{},records:[{id:'test',type:'recepcion',estado:'Pendiente',evidencias:local,...record}],$:key=>key==='#recordsList'?host:key==='#recordsSummary'?summary:{value:key==='#searchInput'?'':'all'},canCurrentUserAuthorize:()=>admin,canCurrentUserWrite:()=>write,recordSyncState:()=>({k:'ok',icon:'',text:'Confirmado en el servidor'}),recordDateIso:()=>'',recordLot:()=>'',recordParty:()=>'',recordRefs:()=>'',recordTitle:()=>'',recordKindLabel:()=>'',dmyDate:()=>'',esc:String,featureOn:()=>false,evidenceFor:()=>remote,isRemoteMeta:e=>Boolean(e?.storageRef?.startsWith('neon:')||e?.dataUrl||e?.remoteEvidenceId),refreshDraftIds:async()=>new Set()};
 runInNewContext(enrich+'\n'+render+'\nrenderRecords();',context);return host.innerHTML;
}
test('confirmed Neon evidence clears a stale local-only history badge',()=>{
 const html=history([{localPhotoId:'photo',localOnly:true}],[{id:'remote',localPhotoId:'photo',storageRef:'neon:file'}]);
 assert.doesNotMatch(html,/archivo\(s\) solo en este equipo/);assert.match(html,/Evidencias \(1\)/);
});
test('genuinely pending local evidence remains visible in history',()=>{
 assert.match(history([{localPhotoId:'pending',localOnly:true}],[]),/1 archivo\(s\) solo en este equipo/);
});
test('server-only evidence is counted when record metadata has not refreshed',()=>{
 const html=history([],[{id:'remote',storageRef:'neon:file'}]);assert.match(html,/Evidencias \(1\)/);assert.doesNotMatch(html,/solo en este equipo/);
});
test('Consulta cannot open record editing while Calidad retains that control',()=>{
 assert.match(history([],[]),/data-edit="test" disabled title="Tu perfil es de consulta/);
 assert.doesNotMatch(history([],[],true),/data-edit="test" disabled/);
});
test('closed dispatches expose neither editing nor annulment, including to administrators',()=>{
 const closed=history([],[],true,{type:'despacho',estado:'Despachado'},true);
 assert.match(closed,/data-edit="test" disabled/);assert.doesNotMatch(closed,/data-annul="test"/);
 assert.match(history([],[],true,{},true),/data-annul="test"/);
});
