import assert from 'node:assert/strict';
import test from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {MANUAL_POLICY_SCHEMA,cleanManualMail,manualMailApi} from '../src/manual-policy-mail.js';
test('manual draft, approval, validation, recipient cutoff and duplicate protection',async()=>{
 const sql=new DatabaseSync(':memory:');
 sql.exec('CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT,created_at INTEGER)');
 for(const s of MANUAL_POLICY_SCHEMA)sql.exec(s);
 class Statement{
  constructor(s,args=[]){this.s=s;this.args=args}
  bind(...args){return new Statement(this.s,args)}
  async first(){return sql.prepare(this.s).get(...this.args)||null}
  async run(){return {meta:sql.prepare(this.s).run(...this.args)}}
 }
 const env={DB:{prepare:s=>new Statement(s)}};
 sql.prepare('INSERT INTO users VALUES(?,?,?)').run('u1','u1@example.test',1);
 let tests=0;
 const call=(body)=>manualMailApi({method:body?'POST':'GET'},env,{json:x=>x,err:(status,message)=>({status,message}),readJson:async()=>body,render:m=>({html:m.message}),sendTest:async()=>{tests++;return null}});
 assert.equal((await call()).campaign,null);
 let c=(await call({action:'create'})).campaign;
 assert.equal((await call({action:'create'})).status,409);
 const op=(action,extra={})=>call({action,id:c.id,revision:c.revision,...extra});
 assert.equal((await op('approve',{confirm:true})).status,400);
 assert.equal(cleanManualMail({subject:'A\nB',title:'C',message:'D'}),null);
 assert.equal((await op('save',{mail:{subject:'',title:'T',message:'M'}})).status,400);
 const saved=await op('save',{mail:{subject:'Tárgy',title:'Cím',message:'Saját szöveg'}});
 assert.equal(saved.campaign.preview,'Saját szöveg');
 assert.equal((await op('approve',{confirm:true})).status,409);
 c=saved.campaign;
 assert.equal((await op('test')).tested,true);assert.equal(tests,1);
 assert.equal((await op('approve')).status,400);
 c=(await op('approve',{confirm:true})).campaign;
 assert.ok(c.approved_at);assert.equal(c.recipients,1);
 sql.prepare('INSERT INTO users VALUES(?,?,?)').run('u2','u2@example.test',c.approved_at+10000);
 assert.equal((await call()).campaign.recipients,1);
 assert.equal((await op('discard')).status,409);
 assert.equal((await op('save',{mail:{subject:'T',title:'C',message:'M'}})).status,409);
 sql.prepare('INSERT INTO manual_policy_sent VALUES(?,?)').run(c.id,'u1');
 assert.equal((await call()).campaign.sent,1);
 sql.close();
});
