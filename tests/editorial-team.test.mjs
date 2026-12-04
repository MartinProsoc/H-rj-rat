import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {TEAM_SCHEMA,teamApi,listTeam,verifyAuthorProfiles,cleanAuthorProfiles} from '../src/editorial-team.js';
import {ACCESS_SCHEMA} from '../src/account-access.js';
import {INDIVIDUAL_SCHEMA,cleanNews,listIndividual} from '../src/individual-news.js';
test('public team reflects roles, consent, suspension, removal and published articles only',async()=>{
 const sql=new DatabaseSync(':memory:');
 sql.exec('CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT,name TEXT)');
 for(const s of [...TEAM_SCHEMA,...ACCESS_SCHEMA,...INDIVIDUAL_SCHEMA])sql.exec(s);
 class Statement{
  constructor(s,args=[]){this.s=s;this.args=args}
  bind(...args){return new Statement(this.s,args)}
  async first(){return sql.prepare(this.s).get(...this.args)||null}
  async all(){return {results:sql.prepare(this.s).all(...this.args)}}
  async run(){return {meta:sql.prepare(this.s).run(...this.args)}}
 }
 const env={DB:{prepare:s=>new Statement(s)},ADMIN_EMAILS:'admin@example.test'};
 const user={id:'editor',email:'private@example.test',role:'editor'};
 for(const u of [user,{id:'reader',email:'reader@example.test'},{id:'admin',email:'admin@example.test'}])sql.prepare('INSERT INTO users VALUES (?,?,?)').run(u.id,u.email,'PRIVATE NAME');
 sql.prepare("INSERT INTO account_access VALUES ('editor','editor',0,'','rev')").run();
 const call=(path,method,actor,body)=>teamApi({method,headers:new Headers()},env,path,actor,{json:data=>({status:200,data}),err:(status,message)=>({status,message}),readJson:async()=>body});
 assert.deepEqual(await listTeam(env),[]);
 assert.equal((await call('/api/me/editorial-profile','PUT',{id:'reader',role:'reader'},{name:'Olvasó',visible:true,photo:''})).status,403);
 assert.equal((await call('/api/me/editorial-profile','GET',null)).status,401);
 let result=await call('/api/me/editorial-profile','PUT',user,{name:'Nyilvános álnév',visible:false,photo:''});
 assert.equal(result.status,200);const id=result.data.profile.id;
 assert.deepEqual(await listTeam(env),[]);
 result=await call('/api/me/editorial-profile','PUT',user,{name:'Nyilvános álnév',visible:true,photo:''});
 assert.equal(result.data.profile.id,id);
 assert.deepEqual(await listTeam(env),[{id,name:'Nyilvános álnév',role:'editor',photo:''}]);
 const profile={id,name:'Nyilvános álnév'},n=cleanNews({name:'Cím',summary:'Szöveg',category:'Belföld',image:'a'.repeat(64),source:'Forrás',date:'2026-12-03',author:profile.name,authorProfiles:[profile]});
 assert.deepEqual(n.authorProfiles,[profile]);
 assert.equal(await verifyAuthorProfiles(env,[profile],[],profile.name),true);
 assert.equal(await verifyAuthorProfiles(env,[{...profile,name:'Más'}],[],'Más'),false);
 assert.equal(await verifyAuthorProfiles(env,[profile],[],'Más'),false);
 assert.deepEqual(cleanAuthorProfiles([profile,profile,{id:'invalid',name:'X'}]),[profile]);
 sql.prepare('INSERT INTO individual_news VALUES (?,?,?,?,?,?,?)').run('one','2026-12',JSON.stringify(n),JSON.stringify(n),1000,1000,'r');
 sql.prepare('INSERT INTO individual_news VALUES (?,?,?,?,?,?,?)').run('draft','2026-12',JSON.stringify(n),null,null,1000,'r');
 let detail=await call('/api/team/'+id,'GET',null);
 assert.deepEqual(detail.data.articles,[{id:'one',month:'2026-12',name:'Cím',date:'2026-12-03',publishedAt:1000,category:'Belföld',excerpt:'Szöveg',image:'a'.repeat(64)}]);
 assert.deepEqual((await listIndividual(env,{publicAuthors:true}))[0].authorProfiles,[profile]);
 assert.ok(!JSON.stringify(detail).includes('private@example.test'));
 assert.ok(!JSON.stringify(detail).includes('PRIVATE NAME'));
 sql.prepare("UPDATE account_access SET role='reader' WHERE user_id='editor'").run();
 assert.deepEqual(await listTeam(env),[]);
 assert.equal((await call('/api/team/'+id,'GET',null)).status,404);
 const [article]=await listIndividual(env,{publicAuthors:true});
 assert.equal(article.author,profile.name);
 assert.deepEqual(article.authorProfiles,[]);
 assert.equal((await call('/api/team/'+id+'/photo','GET',null)).status,404);
 assert.equal(await verifyAuthorProfiles(env,[profile],[profile],profile.name),true);
 assert.equal(await verifyAuthorProfiles(env,[profile],[],profile.name),false);
 assert.equal((await call('/api/me/editorial-profile','GET',{...user,role:'reader'})).data.profile.id,id);
 assert.equal((await call('/api/me/editorial-profile','DELETE',{...user,role:'reader'})).status,200);
 assert.equal(JSON.parse(sql.prepare("SELECT live FROM individual_news WHERE id='one'").get().live).author,profile.name);
 sql.close();
});
