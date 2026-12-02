const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/index.js'),'utf8');
const block=source.slice(source.indexOf("  if (path === '/api/news-reports'"),source.indexOf("  if (path === '/api/admin/comments'"));
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
async function run(options={}){
  const writes=[];
  const body=options.body||{edition:'2026-10',station:'s1',body:'Hibás link'};
  const route=new AsyncFunction('path','method','user','req','env','readJson','validKey','limited','loadMaps','now','json','err','isAdmin','canEdit','canModerate',block);
  const env={DB:{prepare(sql){return {bind(...args){return {run:async()=>writes.push({sql,args})}},all:async()=>({results:[]})}}}};
  const result=await route(options.path||'/api/news-reports',options.method||'POST',options.user===undefined?{id:'u1'}:options.user,{},env,
    async()=>body,k=>typeof k==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(k),async()=>!!options.limited,
    async()=>({editions:{'2026-10':{stations:options.missing?[]:[{id:'s1'}]}}}),()=>123,
    data=>({status:200,data}),(status,message)=>({status,message}),()=>!!options.admin,(u,a)=>a||u?.role==='editor',(u,a)=>a||u?.role==='moderator');
  return {result,writes};
}
(async()=>{
  assert.equal((await run({user:null})).result.status,401);
  assert.equal((await run({body:{edition:'x',station:'y',body:' '}})).result.status,400);
  assert.equal((await run({body:{edition:'x',station:'y',body:'a'.repeat(1001)}})).result.status,400);
  assert.equal((await run({limited:true})).result.status,429);
  assert.equal((await run({missing:true})).result.status,404);
  const success=await run();assert.equal(success.result.status,200);assert.equal(success.writes.length,1);
  assert.equal((await run({path:'/api/admin/news-reports',method:'GET'})).result.status,403);
  assert.equal((await run({path:'/api/admin/news-reports',method:'PATCH',admin:true,body:{id:-1}})).result.status,400);
  assert.equal((await run({path:'/api/admin/news-reports',method:'PATCH',admin:true,body:{id:1}})).writes.length,1);
  console.log('News reports: authentication, validation, rate limiting, station existence, insert and admin permissions passed.');
})();
