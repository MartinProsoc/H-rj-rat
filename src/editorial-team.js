import { canEdit, canModerate } from './account-access.js';
export const TEAM_SCHEMA=[
 'CREATE TABLE IF NOT EXISTS editorial_profiles (user_id TEXT PRIMARY KEY, public_id TEXT NOT NULL UNIQUE, name TEXT NOT NULL, photo TEXT NOT NULL DEFAULT \'\', visible INTEGER NOT NULL DEFAULT 0)'
];
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const admin=(env,u)=>!!u?.email&&String(env.ADMIN_EMAILS||'').toLowerCase().split(',').map(s=>s.trim()).includes(u.email.toLowerCase());
const active=(env,u)=>canEdit(u,admin(env,u))||canModerate(u,admin(env,u));
const role=(env,u)=>admin(env,u)?'admin':u.role;
const nameOf=v=>typeof v==='string'?v.replace(/\s+/g,' ').trim():'';
function validPhoto(v){
 if(v==='')return true;
 if(typeof v!=='string'||v.length>150000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v))return false;
 try{const b=atob(v.split(',')[1]);return b.length>4&&b.charCodeAt(0)===255&&b.charCodeAt(1)===216&&b.charCodeAt(2)===255&&b.charCodeAt(b.length-2)===255&&b.charCodeAt(b.length-1)===217}catch{return false}
}
const publicRow=(env,u)=>({id:u.public_id,name:u.public_name,role:role(env,u),photo:u.has_photo?'/api/team/'+u.public_id+'/photo':''});
const select="SELECT p.public_id,p.name AS public_name,CASE WHEN length(p.photo)>0 THEN 1 ELSE 0 END AS has_photo,u.email,COALESCE(a.role,'reader') AS role,COALESCE(a.blocked_until,0) AS blocked_until FROM editorial_profiles p JOIN users u ON u.id=p.user_id LEFT JOIN account_access a ON a.user_id=u.id WHERE p.visible=1";
export async function listTeam(env){
 const {results}=await env.DB.prepare(select).all();
 return results.filter(u=>active(env,u)).map(u=>publicRow(env,u)).sort((a,b)=>a.name.localeCompare(b.name,'hu')||a.id.localeCompare(b.id));
}
export function cleanAuthorProfiles(v){
 if(!Array.isArray(v))return [];
 const seen=new Set(),out=[];
 for(const a of v.slice(0,10)){const name=nameOf(a?.name);if(!uuid.test(a?.id||'')||!name||name.length>100||seen.has(a.id))continue;seen.add(a.id);out.push({id:a.id,name})}
 return out;
}
export async function verifyAuthorProfiles(env,profiles,oldProfiles,byline){
 if(!profiles.length)return true;
 const previous=cleanAuthorProfiles(oldProfiles),names=byline.split(',').map(nameOf);
 if(profiles.some(p=>!names.includes(p.name)))return false;
 const added=profiles.filter(p=>!previous.some(o=>o.id===p.id&&o.name===p.name));
 if(!added.length)return true;
 const team=await listTeam(env);
 return added.every(p=>team.some(t=>t.id===p.id&&t.name===p.name&&t.role!=='moderator'));
}
export async function teamApi(req,env,path,user,{json,err,readJson}){
 const method=req.method,db=env.DB;
 if(path==='/api/team'&&method==='GET')return json({team:await listTeam(env)});
 const match=path.match(/^\/api\/team\/([a-f0-9-]{36})(\/photo)?$/);
 if(match&&method==='GET'&&uuid.test(match[1])){
  const id=match[1],query=match[2]?select.replace('SELECT p.public_id','SELECT p.photo,p.public_id'):select,row=await db.prepare(query+' AND p.public_id=?').bind(id).first();
  if(!row||!active(env,row))return err(404,'A munkatárs nem található.');
  if(match[2]){
   const p=row;
   if(!p?.photo||!validPhoto(p.photo))return err(404,'A profilkép nem található.');
   return new Response(Uint8Array.from(atob(p.photo.split(',')[1]),c=>c.charCodeAt(0)),{headers:{'content-type':'image/jpeg','cache-control':'private, no-store','x-content-type-options':'nosniff'}});
  }
  const {results}=await db.prepare("SELECT id,month,live,published_at FROM individual_news WHERE live IS NOT NULL AND EXISTS (SELECT 1 FROM json_each(live,'$.authorProfiles') a WHERE json_extract(a.value,'$.id')=?) ORDER BY published_at DESC,id DESC").bind(id).all();
  const articles=results.map(r=>{
   const n=JSON.parse(r.live);
   const summary=typeof n.summary==='string'?nameOf(n.summary):'';
   const excerpt=summary.length>200?summary.slice(0,201).replace(/\s+\S*$/,'').slice(0,200)+'…':summary;
   return {
    id:r.id,month:r.month,name:n.name,date:n.date,publishedAt:r.published_at,
    category:n.category||'',excerpt,image:/^[a-f0-9]{64}$/.test(n.image||'')?n.image:''
   };
  });
  return json({profile:publicRow(env,row),articles});
 }
 if(path!=='/api/me/editorial-profile')return err(404,'Nincs ilyen végpont.');
 if(!user)return err(401,'Lépj be a fiókodba.');
 if(method==='DELETE'){
  await db.prepare('DELETE FROM editorial_profiles WHERE user_id=?').bind(user.id).run();
  return json({ok:true});
 }
 const old=await db.prepare('SELECT public_id,name,photo,visible FROM editorial_profiles WHERE user_id=?').bind(user.id).first();
 const own=p=>({id:p?.public_id||'',name:p?.name||'',photo:p?.photo||'',visible:!!p?.visible});
 if(method==='GET')return json({profile:own(old)});
 if(!active(env,user))return err(403,'Csak aktív munkatársaknak.');
 if(method!=='PUT')return err(405,'Ismeretlen művelet.');
 if(Number(req.headers.get('content-length'))>180000)return err(413,'Túl nagy profilkép.');
 const body=await readJson(req),name=nameOf(body?.name);
 if(!body||typeof body.visible!=='boolean'||name.length>100||!name||name.includes(',')||!validPhoto(body.photo))return err(400,'Adj meg egy legfeljebb 100 karakteres, vessző nélküli nyilvános nevet és érvényes JPEG-képet (opcionális).');
 const p={public_id:old?.public_id||crypto.randomUUID(),name,photo:body.photo,visible:body.visible?1:0};
 await db.prepare('INSERT INTO editorial_profiles (user_id,public_id,name,photo,visible) VALUES (?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET name=excluded.name,photo=excluded.photo,visible=excluded.visible').bind(user.id,p.public_id,p.name,p.photo,p.visible).run();
 return json({profile:own(p)});
}
