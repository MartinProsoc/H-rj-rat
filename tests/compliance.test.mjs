import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanIncident,incidentApi} from '../src/privacy-incidents.js';
import {cleanRights,publicNews,individualApi} from '../src/individual-news.js';
const now=Date.now();
const base={aware:now-1000,title:'Teszt',facts:'Teszt tény',risk:'unknown',authority:'pending',people:'pending'};
test('incident validation and closure',()=>{
 assert.ok(cleanIncident(base,now));
 assert.equal(cleanIncident({...base,aware:now+1},now),null);
 assert.equal(cleanIncident({...base,closed:true},now),null);
 const closed={...base,closed:true,effects:'hatás',measures:'intézkedés',risk:'risk',authority:'reported',authorityNote:'2026-12-03',people:'not-required',peopleNote:'indok'};
 assert.ok(cleanIncident(closed,now));
 assert.equal(cleanIncident({...closed,authority:'not-required'},now),null);
});
const proof='12345678-1234-1234-1234-123456789abc';
test('private image rights evidence excluded from public article at every image location',()=>{
 const r=cleanRights({license:'permission',holder:'Belső jogosult',proof:'Titkos',proofFile:proof,confirmed:true});
 assert.equal(r.proofFile,proof);
 assert.equal(r.holder,'Belső jogosult');
 const pub=JSON.stringify(publicNews({imageRights:r,blocks:[{type:'image',rights:r},{type:'gallery',images:[{rights:r}]}]}));
 for(const secret of [proof,'Titkos','Belső jogosult'])assert.ok(!pub.includes(secret));
});
test('private incident, rights and evidence APIs require authorization',async()=>{
 const err=(status,message)=>({status,message});
 const options={err,admin:false};
 for(const path of ['/api/admin/privacy-incidents','/api/admin/privacy-incidents/'+proof+'/history'])
   assert.equal((await incidentApi({method:'GET'},{DB:null},path,options)).status,403);
 for(const path of ['/api/admin/individual-news/rights','/api/admin/individual-news/proof','/api/admin/individual-news/proof/'+proof])
   assert.equal((await individualApi({method:'GET'},{DB:null},path,options)).status,403);
});
