// Admin-only incident register. No automatic external notification.
export const INCIDENT_SCHEMA=[
 'CREATE TABLE IF NOT EXISTS privacy_incidents (id TEXT PRIMARY KEY, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, revision TEXT NOT NULL, data TEXT NOT NULL)',
 'CREATE TABLE IF NOT EXISTS privacy_incident_history (id TEXT NOT NULL, revision TEXT NOT NULL, recorded_at INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY(id,revision))'
];
const text=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
export function cleanIncident(v,now=Date.now()){
 if(!v||typeof v!=='object')return null;
 const aware=Number(v.aware),risk=v.risk,authority=v.authority,people=v.people;
 if(!Number.isSafeInteger(aware)||aware<=0||aware>now||!['unknown','none','risk','high'].includes(risk)||!['pending','not-required','reported'].includes(authority)||!['pending','not-required','informed'].includes(people))return null;
 const d={aware,title:text(v.title,180),facts:text(v.facts,6000),affected:text(v.affected,3000),effects:text(v.effects,3000),measures:text(v.measures,6000),risk,authority,authorityNote:text(v.authorityNote,3000),people,peopleNote:text(v.peopleNote,3000),closed:v.closed===true};
 if(!d.title||!d.facts)return null;
 if(authority!=='pending'&&!d.authorityNote||people!=='pending'&&!d.peopleNote)return null;
 if(d.closed&&(!d.effects||!d.measures||risk==='unknown'||authority==='pending'||people==='pending'||(risk!=='none'&&authority!=='reported')||(risk==='high'&&people!=='informed'&&!d.peopleNote)))return null;
 return d;
}
function unpack(r){return {id:r.id,revision:r.revision,createdAt:r.created_at,updatedAt:r.updated_at,...JSON.parse(r.data)}}
export async function incidentApi(req,env,path,{json,err,readJson,admin}){
 if(!admin)return err(403,'Nincs jogosultságod.');
 const db=env.DB,root='/api/admin/privacy-incidents',method=req.method;
 if(path===root&&method==='GET'){
  const {results}=await db.prepare('SELECT * FROM privacy_incidents ORDER BY updated_at DESC LIMIT 500').all();
  return json({incidents:results.map(unpack)});
 }
 const m=path.match(/^\/api\/admin\/privacy-incidents\/([a-f0-9-]{36})(\/history)?$/);
 if(m&&m[2]&&method==='GET'){
  const {results}=await db.prepare('SELECT revision,recorded_at,data FROM privacy_incident_history WHERE id=? ORDER BY recorded_at DESC').bind(m[1]).all();
  return json({history:results.map(r=>({revision:r.revision,recordedAt:r.recorded_at,...JSON.parse(r.data)}))});
 }
 if(!(path===root&&method==='POST')&&!(m&&!m[2]&&method==='PUT'))return err(404,'Nincs ilyen végpont.');
 const body=await readJson(req),now=Date.now(),data=cleanIncident(body?.data,now);
 if(!data)return err(400,'Ellenőrizd az adatokat és az intézkedések indoklását.');
 const id=m?m[1]:crypto.randomUUID(),revision=crypto.randomUUID(),raw=JSON.stringify(data);
 if(m){
  const old=await db.prepare('SELECT * FROM privacy_incidents WHERE id=?').bind(id).first();
  if(!old)return err(404,'Az incidens nem található.');
  if(old.revision!==body.revision)return err(409,'Közben módosult. Töltsd újra.');
  const result=await db.batch([
   db.prepare('UPDATE privacy_incidents SET updated_at=?,revision=?,data=? WHERE id=? AND revision=?').bind(now,revision,raw,id,body.revision),
   db.prepare('INSERT INTO privacy_incident_history (id,revision,recorded_at,data) SELECT id,revision,updated_at,data FROM privacy_incidents WHERE id=? AND revision=?').bind(id,revision)
  ]);
  if(!result[0].meta.changes)return err(409,'Közben módosult.');
 }else{
  await db.batch([
   db.prepare('INSERT INTO privacy_incidents (id,created_at,updated_at,revision,data) VALUES (?,?,?,?,?)').bind(id,now,now,revision,raw),
   db.prepare('INSERT INTO privacy_incident_history (id,revision,recorded_at,data) VALUES (?,?,?,?)').bind(id,revision,now,raw)
  ]);
 }
 return json({ok:true,id,revision});
}
