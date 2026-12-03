import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {ACCESS_SCHEMA,accessApi,accessUser,isBlocked,canEdit,canModerate,canManageTarget} from '../src/account-access.js';

test('staff permission matrix and protected accounts',()=>{
 const a={id:'a',role:'reader'},e={id:'e',role:'editor'},m={id:'m',role:'moderator'},b={id:'b',role:'editor_moderator'},r={id:'r',role:'reader'};
 assert.equal(canEdit(a,true),true);assert.equal(canModerate(a,true),true);
 assert.equal(canEdit(e),true);assert.equal(canModerate(e),false);
 assert.equal(canEdit(m),false);assert.equal(canModerate(m),true);
 assert.equal(canEdit(b),true);assert.equal(canModerate(b),true);
 assert.equal(canEdit(r),false);assert.equal(canModerate(r),false);
 assert.equal(canManageTarget(m,r,false,false),true);
 assert.equal(canManageTarget(m,e,false,false),false);
 assert.equal(canManageTarget(m,b,false,false),false);
 assert.equal(canManageTarget(m,a,false,true),false);
 assert.equal(canManageTarget(a,a,true,true),false);
 assert.equal(canEdit({...e,blocked_until:-1}),false);
 assert.equal(isBlocked({blocked_until:100},101),false);
});
test('role assignment, suspension, session invalidation and revocation',async()=>{
 const sql=new DatabaseSync(':memory:');
 sql.exec('CREATE TABLE users(id TEXT PRIMARY KEY,name TEXT,email TEXT,created_at INTEGER); CREATE TABLE sessions(user_id TEXT); CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT)');
 for(const x of ACCESS_SCHEMA)sql.exec(x);
 sql.exec('CREATE TABLE session_security(user_id TEXT)');
 for(const id of ['a','m','r','e']){sql.prepare('INSERT INTO users VALUES(?,?,?,?)').run(id,id,id+'@example.test',1);sql.prepare('INSERT INTO sessions VALUES(?)').run(id)}
 class Statement{
  constructor(s,args=[]){this.s=s;this.args=args}
  bind(...args){return new Statement(this.s,args)}
  async first(){return sql.prepare(this.s).get(...this.args)||null}
  async all(){return {results:sql.prepare(this.s).all(...this.args)}}
  async run(){return {meta:sql.prepare(this.s).run(...this.args)}}
 }
 const env={DB:{prepare:s=>new Statement(s),batch:async statements=>Promise.all(statements.map(s=>s.run()))}};
 const admin=u=>u?.email==='a@example.test';
 const get=async id=>accessUser(env,sql.prepare('SELECT * FROM users WHERE id=?').get(id));
 async function call(actor,id,body){
   return accessApi({method:body?'PATCH':'GET'},env,new URL('https://hirjarat.hu/api/admin/accounts'+(id?'/'+id:'')),await get(actor),{isAdmin:(_,u)=>admin(u),json:x=>x,err:(status,message)=>({status,message}),readJson:async()=>body});
 }
 assert.equal((await call('r')).status,403);
 assert.equal((await call('a','m',{action:'role',role:'moderator',revision:null})).ok,true);
 assert.equal((await call('a','e',{action:'role',role:'editor',revision:null})).ok,true);
 assert.equal((await call('m','r',{action:'role',role:'editor',revision:null})).status,403);
 assert.equal((await call('m','e',{action:'ban',reason:'test',revision:(await get('e')).revision})).status,403);
 assert.equal((await call('m','a',{action:'ban',reason:'test',revision:null})).status,403);
 assert.equal((await call('m','r',{action:'suspend',days:7,reason:'test',revision:null})).ok,true);
 assert.ok(isBlocked(await get('r')));
 assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM sessions WHERE user_id='r'").get().n,0);
 assert.equal((await call('m','r',{action:'restore',revision:null})).status,409);
 assert.equal((await call('m','r',{action:'restore',revision:(await get('r')).revision})).ok,true);
 assert.equal(isBlocked(await get('r')),false);
 assert.equal((await call('m','r',{action:'ban',reason:'test',revision:(await get('r')).revision})).ok,true);
 assert.equal((await get('r')).blocked_until,-1);
 assert.ok((await call('m')).accounts.every(x=>!('email' in x)));
 assert.ok((await call('a')).accounts.some(x=>x.role==='admin'));
 sql.close();
});
