import test from 'node:test';
import assert from 'node:assert/strict';
import {incidentReport,cleanIncident,incidentApi} from '../src/privacy-incidents.js';
const now=Date.UTC(2026,11,3,12),id='12345678-1234-1234-1234-123456789abc';
const base={aware:now-73*3600000,title:'Teszt incidens',facts:'Teszt tény',risk:'risk',authority:'pending',people:'pending',personCount:'50',recordCount:'120',contact:'Kapcsolattartó',delayReason:'Vizsgálat elhúzódása',partial:true};
test('draft includes Article 33 fields and marks unknowns rather than guessing',()=>{
 const i=cleanIncident(base,now);
 assert.ok(i);
 const report=incidentReport({id,...i},now);
 for(const field of ['NEM hivatalos bejelentés','50','120','Vizsgálat elhúzódása','[Pótlandó / még nem ismert]','Részleges','Kapcsolattartó','https://dbn-online.naih.hu/']) assert.ok(report.includes(field));
 assert.equal(i.authority,'pending');
});
test('report export requires admin and does not change incident data',async()=>{
 const path='/api/admin/privacy-incidents/'+id+'/report';
 const err=(status,message)=>({status,message});
 assert.equal((await incidentApi({method:'GET'},{DB:null},path,{admin:false,err})).status,403);
 const db={prepare:sql=>{assert.match(sql,/^SELECT /);return {bind:()=>({first:async()=>({id,revision:'r',created_at:now,updated_at:now,data:JSON.stringify(cleanIncident(base,now))})})}}};
 const response=await incidentApi({method:'GET'},{DB:db},path,{admin:true,err});
 assert.equal(response.status,200);
 assert.equal(response.headers.get('cache-control'),'private, no-store');
 assert.match(response.headers.get('content-disposition'),/attachment/);
 assert.match(await response.text(),/Hatósági státusz: Döntés alatt/);
});
