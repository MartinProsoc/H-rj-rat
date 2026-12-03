// Account security: RFC 6238 TOTP, AES-GCM protected seeds, single-use recovery codes.
export const SECURITY_SCHEMA=[
 'CREATE TABLE IF NOT EXISTS account_mfa (user_id TEXT PRIMARY KEY, version TEXT NOT NULL, secret TEXT NOT NULL, last_step INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS mfa_recovery (user_id TEXT NOT NULL, version TEXT NOT NULL, digest TEXT NOT NULL, PRIMARY KEY(user_id,version,digest))',
 'CREATE TABLE IF NOT EXISTS session_security (session_id TEXT PRIMARY KEY, public_id TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL, created_at INTEGER NOT NULL, verified_version TEXT, device TEXT NOT NULL, pending_secret TEXT, pending_version TEXT)',
 'CREATE INDEX IF NOT EXISTS session_security_user ON session_security(user_id)',
 'CREATE TABLE IF NOT EXISTS mfa_attempts (user_id TEXT PRIMARY KEY, window_start INTEGER NOT NULL, attempts INTEGER NOT NULL)'
];
export const STAFF_MS=12*3600000, FRESH_MS=10*60000, READER_MS=90*86400000;
const encoder=new TextEncoder(), alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const random=n=>crypto.getRandomValues(new Uint8Array(n));
const hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
const fromHex=s=>Uint8Array.from(s.match(/../g)||[],x=>parseInt(x,16));
export function base32(bytes){
 let acc=0,bits=0,out='';
 for(const b of bytes){acc=(acc<<8)|b;bits+=8;while(bits>=5){bits-=5;out+=alphabet[(acc>>>bits)&31]}}
 if(bits)out+=alphabet[(acc<<(5-bits))&31];
 return out;
}
export async function totp(secret,step,digits=6){
 const key=await crypto.subtle.importKey('raw',secret,{name:'HMAC',hash:'SHA-1'},false,['sign']);
 const bytes=new Uint8Array(8);new DataView(bytes.buffer).setBigUint64(0,BigInt(step),false);
 const mac=new Uint8Array(await crypto.subtle.sign('HMAC',key,bytes)),offset=mac[mac.length-1]&15;
 const n=new DataView(mac.buffer).getUint32(offset,false)&0x7fffffff;
 return String(n%10**digits).padStart(digits,'0');
}
function equal(a,b){if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0}
export async function matchingStep(secret,code,now=Date.now(),last=-1){
 if(typeof code!=='string'||!/^\d{6}$/.test(code))return null;
 const step=Math.floor(now/30000);
 for(const s of [step,step-1,step+1])if(s>last&&equal(await totp(secret,s),code))return s;
 return null;
}
export function keyReady(env){return typeof env.MFA_ENCRYPTION_KEY==='string'&&/^[a-f0-9]{64}$/i.test(env.MFA_ENCRYPTION_KEY)}
async function encryptionKey(env){
 if(!keyReady(env))throw Error('MFA encryption key not configured');
 return crypto.subtle.importKey('raw',fromHex(env.MFA_ENCRYPTION_KEY),'AES-GCM',false,['encrypt','decrypt']);
}
export async function seal(env,user,bytes){
 const iv=random(12),key=await encryptionKey(env);
 const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode('hirjarat-mfa-v1:'+user)},key,bytes));
 return hex(iv)+'.'+hex(encrypted);
}
export async function unseal(env,user,value){
 const [iv,encrypted]=value.split('.'),key=await encryptionKey(env);
 return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:fromHex(iv),additionalData:encoder.encode('hirjarat-mfa-v1:'+user)},key,fromHex(encrypted)));
}
export function staff(user,admin){return !!user&&(admin||['editor','moderator','editor_moderator'].includes(user.role))}
export function sessionAllowed(u,required,now=Date.now()){
 if(!u)return false;
 if(u.mfa_version&&u.verified_version!==u.mfa_version)return false;
 if(required&&(!u.mfa_version||!u.security_created||now-u.security_created>=STAFF_MS))return false;
 return true;
}
export function deviceLabel(req){
 const ua=req.headers.get('user-agent')||'';
 const os=/Android/i.test(ua)?'Android':/iPhone|iPad/i.test(ua)?'iOS/iPadOS':/Windows/i.test(ua)?'Windows':/Macintosh/i.test(ua)?'macOS':/Linux/i.test(ua)?'Linux':'Ismeretlen eszköz';
 const browser=/Edg|EdgiOS|EdgA/i.test(ua)?'Edge':/Firefox|FxiOS/i.test(ua)?'Firefox':/SamsungBrowser/i.test(ua)?'Samsung Internet':/Chrome|CriOS/i.test(ua)?'Chrome':/Safari/i.test(ua)?'Safari':'Böngésző';
 return os+' · '+browser;
}
const recoveryHash=async(user,version,code)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode('hirjarat-recovery-v1:'+user+':'+version+':'+code))));
const normalizeRecovery=code=>typeof code==='string'?code.toUpperCase().replace(/[\s-]/g,''):'';
export function makeRecoveryCodes(){return Array.from({length:10},()=>hex(random(16)).toUpperCase().match(/.{1,8}/g).join('-'))}
async function attempt(db,user,now){
 return db.prepare('INSERT INTO mfa_attempts(user_id,window_start,attempts) VALUES (?,?,1) ON CONFLICT(user_id) DO UPDATE SET attempts=CASE WHEN window_start<=? THEN 1 ELSE attempts+1 END,window_start=CASE WHEN window_start<=? THEN excluded.window_start ELSE window_start END WHERE window_start<=? OR attempts<5 RETURNING attempts').bind(user,now,now-300000,now-300000,now-300000).first();
}
async function consumeFactor(env,u,code,now){
 const db=env.DB;
 const row=await db.prepare('SELECT version,secret,last_step FROM account_mfa WHERE user_id=?').bind(u.id).first();
 if(!row)return false;
 if(/^\d{6}$/.test(code)){
  const step=await matchingStep(await unseal(env,u.id,row.secret),code,now,row.last_step);
  if(step===null)return false;
  const r=await db.prepare('UPDATE account_mfa SET last_step=? WHERE user_id=? AND version=? AND last_step<? RETURNING version').bind(step,u.id,row.version,step).first();
  return r?.version||false;
 }
 const normalized=normalizeRecovery(code);
 if(!/^[A-F0-9]{32}$/.test(normalized))return false;
 const digest=await recoveryHash(u.id,row.version,normalized);
 const r=await db.prepare('DELETE FROM mfa_recovery WHERE user_id=? AND version=? AND digest=? AND EXISTS(SELECT 1 FROM account_mfa WHERE user_id=? AND version=?) RETURNING version').bind(u.id,row.version,digest,u.id,row.version).first();
 return r?.version||false;
}
async function activate(db,u,version,required,now,mint){
 const expiry=required?u.security_created+STAFF_MS:now+READER_MS;
 const next=await mint();
 // Rotate the bearer token after MFA. The restricted token can never become a fully privileged token.
 const result=await db.batch([
  db.prepare('INSERT INTO sessions(id,user_id,expires_at) SELECT ?,user_id,? FROM sessions WHERE id=? AND user_id=? AND expires_at>? AND EXISTS(SELECT 1 FROM session_security WHERE session_id=? AND user_id=?) AND EXISTS(SELECT 1 FROM account_mfa WHERE user_id=? AND version=?)').bind(next.id,expiry,u.security_session,u.id,now,u.security_session,u.id,u.id,version),
  db.prepare('INSERT INTO session_security(session_id,public_id,user_id,created_at,verified_version,device) SELECT ?,?,user_id,created_at,?,device FROM session_security WHERE session_id=? AND user_id=? AND EXISTS(SELECT 1 FROM sessions WHERE id=? AND user_id=?)').bind(next.id,crypto.randomUUID(),version,u.security_session,u.id,next.id,u.id),
  db.prepare('DELETE FROM sessions WHERE id=? AND user_id=? AND EXISTS(SELECT 1 FROM session_security WHERE session_id=? AND user_id=?)').bind(u.security_session,u.id,next.id,u.id),
  db.prepare('DELETE FROM session_security WHERE session_id=? AND user_id=? AND EXISTS(SELECT 1 FROM sessions WHERE id=? AND user_id=?)').bind(u.security_session,u.id,next.id,u.id)
 ]);
 return result[0].meta.changes&&result[1].meta.changes?{...next,seconds:Math.max(1,Math.floor((expiry-now)/1000))}:null;
}
export async function securityApi(req,env,path,u,{json,err,readJson,required,setCookie,notice,mint}){
 const db=env.DB,now=Date.now(),method=req.method,root='/api/auth/security';
 if(!u)return err(401,'Lépj be újra a fiókodba.');
 const full=sessionAllowed(u,required,now);
 const fresh=!!u.security_created&&now-u.security_created<FRESH_MS;
 if(path===root&&method==='GET')return json({enabled:!!u.mfa_version,required,verified:full,ready:keyReady(env),fresh,recoveryCount:full&&u.mfa_version?(await db.prepare('SELECT COUNT(*) AS n FROM mfa_recovery WHERE user_id=? AND version=?').bind(u.id,u.mfa_version).first()).n:null});
 if(!keyReady(env)&&path!==root+'/sessions'&&path!==root+'/revoke')return err(503,'A biztonsági titkosítás nincs beállítva. Kérd az üzemeltető segítségét.');
 if(path===root+'/setup'&&method==='POST'){
  const body=await readJson(req);
  if(!fresh)return err(401,'A beállításhoz új belépés szükséges.');
  if(u.mfa_version&&(!full||body?.replace!==true))return err(409,'Már be van kapcsolva a kétlépcsős azonosítás.');
  const previous=u.mfa_version||'';
  let pending=u.pending_version===previous?u.pending_secret:null;
  if(!pending){
   const encrypted=await seal(env,u.id,random(20));
   const row=await db.prepare("UPDATE session_security SET pending_secret=CASE WHEN pending_version=? AND pending_secret IS NOT NULL THEN pending_secret ELSE ? END,pending_version=? WHERE session_id=? AND user_id=? AND EXISTS(SELECT 1 FROM sessions WHERE id=? AND expires_at>?) AND COALESCE((SELECT version FROM account_mfa WHERE user_id=?),'')=? RETURNING pending_secret").bind(previous,encrypted,previous,u.security_session,u.id,u.security_session,now,u.id,previous).first();
   if(!row)return err(409,'A beállítás megváltozott, lépj be újra.');
   pending=row.pending_secret;
  }
  const secret=base32(await unseal(env,u.id,pending));
  // A rövid, ASCII címke a helyben készülő, rögzített méretű QR-kódba is belefér.
  const label='Hirjarat:'+u.id.slice(0,8);
  return json({secret,uri:'otpauth://totp/'+label+'?secret='+secret+'&issuer=Hirjarat'});
 }
 if(path===root+'/confirm'&&method==='POST'){
  const previous=u.mfa_version||'';
  if(!fresh||!u.pending_secret||u.pending_version!==previous||(previous&&!full))return err(409,'Indítsd újra a beállítást.');
  const body=await readJson(req),code=String(body?.code||'');
  const a=await attempt(db,u.id,now);if(!a)return err(429,'Túl sok próbálkozás. Próbáld újra öt perc múlva.');
  const step=await matchingStep(await unseal(env,u.id,u.pending_secret),code,now);
  if(step===null){if(a.attempts===5)await notice(u,'Többszöri sikertelen kétlépcsős azonosítás');return err(400,'Hibás vagy lejárt kód.')}
  const version=crypto.randomUUID(),codes=makeRecoveryCodes();
  const hashes=await Promise.all(codes.map(c=>recoveryHash(u.id,version,normalizeRecovery(c))));
  try{
   await db.batch([
    ...(previous?[
     db.prepare('UPDATE account_mfa SET version=?,secret=?,last_step=? WHERE user_id=? AND version=? AND EXISTS(SELECT 1 FROM sessions WHERE id=? AND user_id=? AND expires_at>?)').bind(version,u.pending_secret,step,u.id,previous,u.security_session,u.id,now),
     db.prepare('DELETE FROM mfa_recovery WHERE user_id=? AND version=? AND EXISTS(SELECT 1 FROM account_mfa WHERE user_id=? AND version=?)').bind(u.id,previous,u.id,version)
    ]:[db.prepare('INSERT INTO account_mfa(user_id,version,secret,last_step) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM sessions WHERE id=? AND user_id=? AND expires_at>?)').bind(u.id,version,u.pending_secret,step,u.security_session,u.id,now)]),
    ...hashes.map(h=>db.prepare('INSERT INTO mfa_recovery(user_id,version,digest) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM account_mfa WHERE user_id=? AND version=?)').bind(u.id,version,h,u.id,version)),
   ]);
  }catch{return err(409,'A beállítást közben módosították. Lépj be újra.')}
  const session=await activate(db,u,version,required,now,mint);
  if(!session)return err(409,'A munkamenet megszűnt. Lépj be újra.');
  await db.batch([db.prepare('DELETE FROM sessions WHERE user_id=? AND id<>?').bind(u.id,session.id),db.prepare('DELETE FROM session_security WHERE user_id=? AND session_id<>?').bind(u.id,session.id)]);
  await notice(u,previous?'Hitelesítő alkalmazás lecserélve':required?'Kétlépcsős azonosítás bekapcsolva, új munkatársi belépés':'Kétlépcsős azonosítás bekapcsolva');
  return json({ok:true,codes},200,{'set-cookie':setCookie(session.seconds,session.token)});
 }
 if(path===root+'/verify'&&method==='POST'){
  if(full)return json({ok:true});
  if(!u.mfa_version||!fresh)return err(401,'A belépés lejárt. Lépj be újra.');
  const body=await readJson(req),code=String(body?.code||'').trim();
  const a=await attempt(db,u.id,now);if(!a)return err(429,'Túl sok próbálkozás. Próbáld újra öt perc múlva.');
  const version=await consumeFactor(env,u,code,now);
  if(!version){if(a.attempts===5)await notice(u,'Többszöri sikertelen kétlépcsős azonosítás');return err(400,'Hibás, lejárt vagy már felhasznált kód.')}
  const session=await activate(db,u,version,required,now,mint);
  if(!session)return err(409,'A munkamenet megszűnt. Lépj be újra.');
  if(required)await notice(u,'Új munkatársi bejelentkezés');
  if(!/^\d{6}$/.test(code))await notice(u,'Helyreállítási kóddal történt belépés');
  return json({ok:true},200,{'set-cookie':setCookie(session.seconds,session.token)});
 }
 if(!full)return err(403,'Előbb fejezd be a kétlépcsős azonosítást.');
 if(path===root+'/recovery'&&method==='POST'){
  if(!u.mfa_version||!fresh)return err(401,'Új belépés szükséges.');
  const body=await readJson(req),code=String(body?.code||'');
  if(!/^\d{6}$/.test(code))return err(400,'Hatjegyű hitelesítő kód szükséges.');
  const a=await attempt(db,u.id,now);if(!a)return err(429,'Túl sok próbálkozás.');
  const version=await consumeFactor(env,u,code,now);
  if(!version){if(a.attempts===5)await notice(u,'Többszöri sikertelen kétlépcsős azonosítás');return err(400,'Hibás, lejárt vagy már felhasznált kód.')}
  const codes=makeRecoveryCodes(),hashes=await Promise.all(codes.map(c=>recoveryHash(u.id,version,normalizeRecovery(c))));
  await db.batch([
   db.prepare('DELETE FROM mfa_recovery WHERE user_id=? AND version=? AND EXISTS(SELECT 1 FROM account_mfa WHERE user_id=? AND version=?)').bind(u.id,version,u.id,version),
   ...hashes.map(h=>db.prepare('INSERT INTO mfa_recovery(user_id,version,digest) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM account_mfa WHERE user_id=? AND version=?)').bind(u.id,version,h,u.id,version))
  ]);
  const active=await db.prepare('SELECT version FROM account_mfa WHERE user_id=? AND version=?').bind(u.id,version).first();
  if(!active)return err(409,'A beállítás megváltozott.');
  await notice(u,'Új helyreállítási kódok generálva');
  return json({ok:true,codes});
 }
 if(path===root+'/disable'&&method==='POST'){
  if(required)return err(403,'Munkatársaknál kötelező a kétlépcsős azonosítás.');
  if(!u.mfa_version||!fresh)return err(401,'A kikapcsoláshoz friss belépés szükséges.');
  const body=await readJson(req),a=await attempt(db,u.id,now);if(!a)return err(429,'Túl sok próbálkozás.');
  const version=await consumeFactor(env,u,String(body?.code||'').trim(),now);
  if(!version){if(a.attempts===5)await notice(u,'Többszöri sikertelen kétlépcsős azonosítás');return err(400,'Hibás, lejárt vagy már felhasznált kód.')}
  await db.batch([
   db.prepare('DELETE FROM mfa_recovery WHERE user_id=? AND version=?').bind(u.id,version),
   db.prepare('DELETE FROM account_mfa WHERE user_id=? AND version=?').bind(u.id,version),
   db.prepare('DELETE FROM sessions WHERE user_id=?').bind(u.id),
   db.prepare('DELETE FROM session_security WHERE user_id=?').bind(u.id)
  ]);
  await notice(u,'Kétlépcsős azonosítás kikapcsolva');
  return json({ok:true},200,{'set-cookie':setCookie(0,'')});
 }
 if(path===root+'/sessions'&&method==='GET'){
  const {results}=await db.prepare('SELECT a.public_id AS id,a.created_at AS createdAt,a.device,s.expires_at AS expiresAt,CASE WHEN s.id=? THEN 1 ELSE 0 END AS current FROM sessions s LEFT JOIN session_security a ON a.session_id=s.id WHERE s.user_id=? AND s.expires_at>? ORDER BY a.created_at DESC').bind(u.security_session,u.id,now).all();
  return json({sessions:results.map(r=>({...r,device:r.device||'Korábbi, ismeretlen eszköz',expiresAt:required&&r.createdAt?Math.min(r.expiresAt,r.createdAt+STAFF_MS):r.expiresAt}))});
 }
 if(path===root+'/revoke'&&method==='POST'){
  const body=await readJson(req);
  if(body?.others===true)await db.batch([db.prepare('DELETE FROM sessions WHERE user_id=? AND id<>?').bind(u.id,u.security_session),db.prepare('DELETE FROM session_security WHERE user_id=? AND session_id<>?').bind(u.id,u.security_session)]);
  else{
   if(typeof body?.id!=='string')return err(400,'Hiányzó munkamenet.');
   const target=await db.prepare('SELECT session_id FROM session_security WHERE public_id=? AND user_id=?').bind(body.id,u.id).first();
   if(!target||target.session_id===u.security_session)return err(400,'A munkamenet nem található vagy ez a jelenlegi eszköz.');
   await db.batch([db.prepare('DELETE FROM sessions WHERE id=? AND user_id=?').bind(target.session_id,u.id),db.prepare('DELETE FROM session_security WHERE session_id=? AND user_id=?').bind(target.session_id,u.id)]);
  }
  return json({ok:true});
 }
 return err(404,'Nincs ilyen végpont.');
}
