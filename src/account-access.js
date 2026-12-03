// Privileges are assigned to existing accounts, never accepted from the client session.
export const ACCESS_SCHEMA=[
  'CREATE TABLE IF NOT EXISTS account_access (user_id TEXT PRIMARY KEY, role TEXT NOT NULL DEFAULT \'reader\', blocked_until INTEGER NOT NULL DEFAULT 0, reason TEXT NOT NULL DEFAULT \'\', revision TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS account_access_log (id INTEGER PRIMARY KEY AUTOINCREMENT, actor TEXT NOT NULL, target TEXT NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL, created_at INTEGER NOT NULL)'
];
export const roles=['reader','editor','moderator','editor_moderator'];
export function isBlocked(user,now=Date.now()){return !!user&&(user.blocked_until===-1||user.blocked_until>now);}
export function canEdit(user,admin=false){return !!user&&!isBlocked(user)&&(admin||['editor','editor_moderator'].includes(user.role));}
export function canModerate(user,admin=false){return !!user&&!isBlocked(user)&&(admin||['moderator','editor_moderator'].includes(user.role));}
export function canManageTarget(actor,target,admin,targetAdmin){
  return !!actor&&!!target&&actor.id!==target.id&&!targetAdmin&&canModerate(actor,admin)&&(admin||!target.role||target.role==='reader');
}
export async function accessUser(env,user){
  if(!user)return null;
  const row=await env.DB.prepare('SELECT role,blocked_until,reason,revision FROM account_access WHERE user_id=?').bind(user.id).first();
  return {...user,role:row?.role||'reader',blocked_until:row?.blocked_until||0,reason:row?.reason||'',revision:row?.revision||null};
}
export function blockedMessage(u){
  return u.blocked_until===-1?'Ezt a fiókot kitiltották. Kapcsolat: support@hirjarat.hu.':'A fiók felfüggesztve eddig: '+new Date(u.blocked_until).toLocaleString('hu-HU',{timeZone:'Europe/Budapest'})+'. Kapcsolat: support@hirjarat.hu.';
}
export async function accessApi(req,env,url,user,{isAdmin,json,err,readJson}){
  const admin=isAdmin(env,user);
  if(!canModerate(user,admin))return err(403,'Nincs jogosultságod.');
  const db=env.DB,root='/api/admin/accounts',method=req.method,path=url.pathname;
  if(path===root&&method==='GET'){
    const q=(url.searchParams.get('q')||'').trim().slice(0,100),offset=Math.max(0,Math.min(1000000,Number(url.searchParams.get('offset'))||0));
    const term='%'+q.replace(/[\\%_]/g,'\\$&')+'%';
    const sql="SELECT u.id,u.name,u.email,u.created_at,COALESCE(a.role,'reader') AS role,COALESCE(a.blocked_until,0) AS blocked_until,COALESCE(a.reason,'') AS reason,a.revision FROM users u LEFT JOIN account_access a ON a.user_id=u.id WHERE (u.name LIKE ? ESCAPE '\\' OR u.id=?"+(admin?" OR u.email LIKE ? ESCAPE '\\'":"")+") ORDER BY u.created_at DESC,u.id LIMIT 51 OFFSET ?";
    const args=admin?[term,q,term,Math.floor(offset)]:[term,q,Math.floor(offset)];
    const {results}=await db.prepare(sql).bind(...args).all();
    return json({accounts:results.slice(0,50).map(u=>({id:u.id,name:u.name,...(admin?{email:u.email}:{}),role:isAdmin(env,u)?'admin':u.role,blockedUntil:u.blocked_until,reason:(admin||u.role==='reader')?u.reason:'',revision:u.revision,manageable:canManageTarget(user,u,admin,isAdmin(env,u))})),more:results.length>50});
  }
  if(path===root+'/settings'&&method==='GET'){
    const r=await db.prepare("SELECT value FROM settings WHERE key='comments_preapprove'").first();
    return json({preapprove:r?.value==='1'});
  }
  if(path===root+'/settings'&&method==='PUT'){
    if(!admin)return err(403,'Csak az adminisztrátor módosíthatja.');
    const body=await readJson(req);if(typeof body?.preapprove!=='boolean')return err(400,'Hibás beállítás.');
    await db.prepare("INSERT INTO settings (key,value) VALUES ('comments_preapprove',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(body.preapprove?'1':'0').run();
    return json({ok:true});
  }
  const m=path.match(/^\/api\/admin\/accounts\/([A-Za-z0-9_-]{1,64})$/);
  if(!m||method!=='PATCH')return err(404,'Nincs ilyen végpont.');
  const target=await accessUser(env,await db.prepare('SELECT id,name,email FROM users WHERE id=?').bind(m[1]).first());
  if(!target)return err(404,'A fiók nem található.');
  if(!canManageTarget(user,target,admin,isAdmin(env,target)))return err(403,'Ezt a fiókot nem módosíthatod.');
  const body=await readJson(req);
  if(!body||body.revision!==target.revision)return err(409,'A fiókot közben módosították. Frissítsd a listát.');
  let role=target.role,until=target.blocked_until,reason=target.reason;
  const action=body.action;
  if(action==='role'){
    if(!admin)return err(403,'Csak az adminisztrátor oszthat szerepkört.');
    if(!roles.includes(body.role))return err(400,'Érvénytelen szerepkör.');
    role=body.role;
  }else if(action==='restore'){until=0;reason='';}
  else if(action==='ban'||action==='suspend'){
    if(typeof body.reason!=='string'||!body.reason.trim()||body.reason.length>500)return err(400,'Adj meg indoklást (1–500 karakter).');
    reason=body.reason.trim();
    if(action==='ban')until=-1;
    else{
      if(![1,3,7,14,30,90].includes(body.days))return err(400,'Érvénytelen időtartam.');
      until=Date.now()+body.days*86400000;
    }
  }else return err(400,'Ismeretlen művelet.');
  const revision=crypto.randomUUID();
  const result=await db.prepare(
    'INSERT INTO account_access (user_id,role,blocked_until,reason,revision) SELECT ?,?,?,?,? WHERE ? IS NULL OR EXISTS (SELECT 1 FROM account_access WHERE user_id=? AND revision=?) ON CONFLICT(user_id) DO UPDATE SET role=excluded.role,blocked_until=excluded.blocked_until,reason=excluded.reason,revision=excluded.revision WHERE account_access.revision=?'
  ).bind(target.id,role,until,reason,revision,target.revision,target.id,target.revision,target.revision).run();
  if(!result.meta.changes)return err(409,'A fiókot közben módosították.');
  if(action==='ban'||action==='suspend'||action==='role')await db.batch([db.prepare('DELETE FROM sessions WHERE user_id=?').bind(target.id),db.prepare('DELETE FROM session_security WHERE user_id=?').bind(target.id)]);
  await db.prepare('INSERT INTO account_access_log (actor,target,action,detail,created_at) VALUES (?,?,?,?,?)').bind(user.id,target.id,action,JSON.stringify({role,until,reason}),Date.now()).run();
  return json({ok:true});
}
