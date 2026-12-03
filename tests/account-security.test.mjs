import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {SECURITY_SCHEMA,staff,sessionAllowed,base32,totp,matchingStep,seal,unseal,securityApi,STAFF_MS,READER_MS} from '../src/account-security.js';
test('RFC 6238, Base32, skew and replay protection',async()=>{
 const seed=new TextEncoder().encode('12345678901234567890');
 assert.equal(base32(seed),'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
 for(const [seconds,code] of [[59,'94287082'],[1111111109,'07081804'],[1111111111,'14050471'],[1234567890,'89005924'],[2000000000,'69279037'],[20000000000,'65353130']]){
  assert.equal(await totp(seed,Math.floor(seconds/30),8),code);
 }
 assert.equal(await matchingStep(seed,'287082',59000),1);
 assert.equal(await matchingStep(seed,'287082',59000,1),null);
 assert.equal(await matchingStep(seed,'287082',60000),1);
});
test('encrypted seed bound to the account',async()=>{
 const env={MFA_ENCRYPTION_KEY:'11'.repeat(32)},seed=new Uint8Array(20).fill(42);
 const a=await seal(env,'alice',seed),b=await seal(env,'alice',seed);
 assert.notEqual(a,b);assert.ok(!a.includes('2a'.repeat(20)));
 assert.deepEqual(await unseal(env,'alice',a),seed);
 await assert.rejects(()=>unseal(env,'bob',a));
 await assert.rejects(()=>seal({},'alice',seed));
});
test('staff and reader sessions fail closed for absent or stale MFA',()=>{
 const now=1000000000,valid={mfa_version:'v',verified_version:'v',security_created:now-1000};
 assert.equal(staff({role:'editor'},false),true);assert.equal(staff({role:'moderator'},false),true);
 assert.equal(staff({role:'reader'},true),true);assert.equal(staff({role:'reader'},false),false);
 assert.equal(sessionAllowed({},true,now),false);
 assert.equal(sessionAllowed({},false,now),true);
 assert.equal(sessionAllowed({...valid,verified_version:null},false,now),false);
 assert.equal(sessionAllowed({...valid,verified_version:'old'},true,now),false);
 assert.equal(sessionAllowed(valid,true,now),true);
 assert.equal(sessionAllowed({...valid,security_created:now-STAFF_MS},true,now),false);
});
function fixture(){
 const sql=new DatabaseSync(':memory:');sql.exec('CREATE TABLE sessions(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,expires_at INTEGER NOT NULL)');
 for(const schema of SECURITY_SCHEMA)sql.exec(schema);
 class Statement{
  constructor(s,args=[]){this.s=s;this.args=args}
  bind(...args){return new Statement(this.s,args)}
  async first(){return sql.prepare(this.s).get(...this.args)||null}
  async all(){return {results:sql.prepare(this.s).all(...this.args)}}
  async run(){return {meta:sql.prepare(this.s).run(...this.args)}}
 }
 const db={prepare:s=>new Statement(s),batch:async statements=>{sql.exec('BEGIN');try{const results=[];for(const s of statements)results.push(await s.run());sql.exec('COMMIT');return results}catch(e){sql.exec('ROLLBACK');throw e}}};
 const env={DB:db,MFA_ENCRYPTION_KEY:'11'.repeat(32)};
 const notices=[];
 let serial=0;
 function login(user='u',role='editor'){
  const id='old'+(++serial),now=Date.now();
  sql.prepare('INSERT INTO sessions VALUES (?,?,?)').run(id,user,now+600000);
  sql.prepare('INSERT INTO session_security(session_id,public_id,user_id,created_at,device) VALUES(?,?,?,?,?)').run(id,'device'+serial,user,now,'Test browser');
  return id;
 }
 function context(id,role='editor'){
  const s=sql.prepare('SELECT s.user_id AS id,s.id AS security_session,a.created_at AS security_created,a.verified_version,a.pending_secret,a.pending_version,m.version AS mfa_version FROM sessions s LEFT JOIN session_security a ON a.session_id=s.id LEFT JOIN account_mfa m ON m.user_id=s.user_id WHERE s.id=? AND s.expires_at>?').get(id,Date.now());
  return s?{...s,role,email:'test@example.test'}:null;
 }
 async function call(id,path,body={},required=true,role='editor'){
  return securityApi({method:path===''||path==='/sessions'?'GET':'POST'},env,'/api/auth/security'+path,context(id,role),{required,json:(data,status=200,headers={})=>({data,status,headers}),err:(status,message)=>({status,message}),readJson:async()=>body,notice:async(u,event)=>notices.push(event),mint:async()=>{const id='new'+(++serial);return {id,token:id}},setCookie:(_,token)=>token});
 }
 const seedFor=id=>{const u=context(id);return unseal(env,u.id,u.pending_secret)};
 return {sql,env,login,context,call,seedFor,notices};
}
test('staff enrollment, token rotation, recovery replay and account-level rate limit',async()=>{
 const f=fixture(),id=f.login();
 assert.equal(sessionAllowed(f.context(id),true),false);
 assert.equal((await f.call(id,'/sessions')).status,403);
 const setup=await f.call(id,'/setup');assert.equal(setup.status,200);assert.equal(setup.data.secret.length,32);
 const code=await totp(await f.seedFor(id),Math.floor(Date.now()/30000));
 const confirm=await f.call(id,'/confirm',{code});assert.equal(confirm.status,200);
 const newId=confirm.headers['set-cookie'];assert.notEqual(id,newId);assert.equal(f.context(id),null);
 assert.equal(sessionAllowed(f.context(newId),true),true);
 assert.equal(confirm.data.codes.length,10);
 assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM mfa_recovery').get().n,10);
 assert.ok(!JSON.stringify(f.sql.prepare('SELECT * FROM mfa_recovery').all()).includes(confirm.data.codes[0]));
 assert.ok(f.sql.prepare('SELECT expires_at FROM sessions WHERE id=?').get(newId).expires_at<=Date.now()+STAFF_MS);
 const pending=f.login();assert.equal((await f.call(pending,'/verify',{code})).status,400);
 const recovery=confirm.data.codes[0],verified=await f.call(pending,'/verify',{code:recovery});
 assert.equal(verified.status,200);assert.equal(f.context(pending),null);
 assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM mfa_recovery').get().n,9);
 assert.equal((await f.call(f.login(),'/verify',{code:recovery})).status,400);
 assert.equal((await f.call(f.login(),'/verify',{code:'not-a-code'})).status,400);
 assert.equal((await f.call(f.login(),'/verify',{code:confirm.data.codes[1]})).status,429);
 assert.ok(f.notices.some(s=>s.includes('sikertelen')));
 f.sql.close();
});
test('optional reader MFA, replacement and session revocation',async()=>{
 const f=fixture(),id=f.login('r','reader');
 const readerCall=(id,path,body)=>f.call(id,path,body,false,'reader');
 assert.equal(sessionAllowed(f.context(id,'reader'),false),true);
 assert.equal((await readerCall(id,'/setup',{})).status,200);
 const code=await totp(await f.seedFor(id),Math.floor(Date.now()/30000));
 const c=await readerCall(id,'/confirm',{code});assert.equal(c.status,200);
 let verified=c.headers['set-cookie'];
 const old=f.login('r','reader');
 assert.equal(sessionAllowed(f.context(old,'reader'),false),false);
 assert.equal((await readerCall(verified,'/setup',{replace:true})).status,200);
 const next=await totp(await f.seedFor(verified),Math.floor(Date.now()/30000));
 const replace=await readerCall(verified,'/confirm',{code:next});assert.equal(replace.status,200);
 verified=replace.headers['set-cookie'];assert.equal(f.context(old,'reader'),null);
 const pending=f.login('r','reader');
 assert.equal((await readerCall(pending,'/verify',{code:c.data.codes[0]})).status,400);
 assert.equal((await readerCall(verified,'/disable',{code:replace.data.codes[0]})).status,200);
 assert.equal(f.context(verified,'reader'),null);assert.equal(f.sql.prepare('SELECT COUNT(*) AS n FROM account_mfa').get().n,0);
 f.sql.close();
});
test('QR byte-mode matrix agrees with independent reference encoder',()=>{
 const win={};Function('window',readFileSync(new URL('../public/totp-qr.js',import.meta.url),'utf8'))(win);
 const value='otpauth://totp/Hirjarat:abcdefgh?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Hirjarat';
 const matrix=win.HJTotpQR.matrix(value).map(r=>r.map(Number).join('')).join('');
 assert.equal(createHash('sha256').update(matrix).digest('hex'),'dd0e497dc93c6fad3703ef45f993df4b5b362b47a4276a73b6246f5d7ffebdc4');
});


test('Google OAuth uses S256 PKCE and rejects mismatched state before token exchange',async()=>{
 const {default:worker}=await import('../src/index.js');
 const env={GOOGLE_CLIENT_ID:'test-client',GOOGLE_CLIENT_SECRET:'test-secret',DB:{prepare:()=>({}),batch:async()=>[]}};
 const start=await worker.fetch(new Request('https://hirjarat.hu/api/auth/google'),env);
 assert.equal(start.status,302);
 const auth=new URL(start.headers.get('location'));
 const cookie=start.headers.get('set-cookie').split(';')[0];
 const [state,verifier]=cookie.slice(cookie.indexOf('=')+1).split('.');
 assert.equal(auth.searchParams.get('state'),state);
 assert.equal(auth.searchParams.get('code_challenge_method'),'S256');
 assert.equal(auth.searchParams.get('code_challenge'),createHash('sha256').update(verifier).digest('base64url'));
 assert.match(start.headers.get('set-cookie'),/HttpOnly; Secure; SameSite=Lax/);
 const original=globalThis.fetch;
 let calls=0;
 try{
  globalThis.fetch=async(url,options)=>{
   calls++;
   assert.equal(url,'https://oauth2.googleapis.com/token');
   assert.equal(options.body.get('code_verifier'),verifier);
   return new Response(null,{status:400});
  };
  await worker.fetch(new Request('https://hirjarat.hu/api/auth/google/callback?code=test&state=wrong',{headers:{cookie}}),env);
  assert.equal(calls,0);
  await worker.fetch(new Request('https://hirjarat.hu/api/auth/google/callback?code=test&state='+state,{headers:{cookie}}),env);
  assert.equal(calls,1);
 }finally{globalThis.fetch=original}
 const unavailable=await worker.fetch(new Request('https://hirjarat.hu/api/auth/security'),{});
 assert.equal(unavailable.headers.get('cache-control'),'no-store');
 assert.equal(unavailable.headers.get('x-content-type-options'),'nosniff');
 assert.equal(unavailable.headers.get('referrer-policy'),'no-referrer');
});
test('atomic sliding-window rate statement rejects requests above threshold',()=>{
 const source=readFileSync(new URL('../src/index.js',import.meta.url),'utf8');
 const statement=source.match(/'([^']*INSERT INTO rate \(key, ts\) SELECT[^']+RETURNING ts)'/)[1];
 const db=new DatabaseSync(':memory:');
 try{
  db.exec('CREATE TABLE rate (key TEXT NOT NULL, ts INTEGER NOT NULL)');
  const q=db.prepare(statement);
  assert.ok(q.get('a',1000,'a',0,2));
  assert.ok(q.get('a',1001,'a',0,2));
  assert.equal(q.get('a',1002,'a',0,2),undefined);
  assert.ok(q.get('b',1002,'b',0,2));
  assert.ok(q.get('a',2000,'a',1000,2));
 }finally{db.close()}
});
