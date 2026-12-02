import { publicationKey } from './news-publication.js';
export const INDIVIDUAL_SCHEMA=[
  'CREATE TABLE IF NOT EXISTS individual_news (id TEXT PRIMARY KEY, month TEXT NOT NULL, draft TEXT NOT NULL, live TEXT, published_at INTEGER, modified_at INTEGER, revision TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS individual_news_published ON individual_news(published_at DESC)'
];
const months=['Január','Február','Március','Április','Május','Június','Július','Augusztus','Szeptember','Október','November','December'];
const imageId=/^[a-f0-9]{64}$/;
const txt=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
export function cleanNews(v){
  if(!v||typeof v!=='object')return null;
  const date=txt(v.date,10), d=new Date(date+'T00:00:00Z');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(+d)||d.toISOString().slice(0,10)!==date)return null;
  return {name:txt(v.name,180),summary:txt(v.summary,12000),source:txt(v.source,2000),date,category:txt(v.category,60),
    image:imageId.test(v.image||'')?v.image:'',imageAlt:txt(v.imageAlt,200),imageCredit:txt(v.imageCredit,300)};
}
export function readyNews(n){return !!(n&&n.name&&n.summary&&n.source&&!n.summary.includes('['));}
export function imagePath(id){return imageId.test(id||'')?'/api/news-image/'+id:'';}
function unpack(r,admin=false){return {...JSON.parse(admin?r.draft:r.live),id:r.id,month:r.month,publishedAt:r.published_at,modifiedAt:r.modified_at,
  ...(admin?{revision:r.revision,published:!!r.live,changed:!!r.live&&r.live!==r.draft}:{})};}
export async function listIndividual(env){
  if(!env.DB)return [];
  const {results}=await env.DB.prepare('SELECT * FROM individual_news WHERE live IS NOT NULL ORDER BY published_at DESC,id DESC').all();
  return results.map(r=>unpack(r));
}
export async function individualApi(req,env,path,{json,err,readJson,admin}){
  const db=env.DB, method=req.method,root='/api/admin/individual-news';
  if(path==='/api/individual-news'&&method==='GET')return json({news:await listIndividual(env)},200,{'cache-control':'no-cache'});
  const image=path.match(/^\/api\/news-image\/([a-f0-9]{64})$/);
  if(image&&method==='GET'){
    const row=await db.prepare("SELECT jpeg FROM editor_images WHERE id=? AND EXISTS (SELECT 1 FROM individual_news WHERE live IS NOT NULL AND json_extract(live,'$.image')=?)").bind(image[1],image[1]).first();
    if(!row)return err(404,'A kép nem található.');
    return new Response(new Uint8Array(row.jpeg),{headers:{'content-type':'image/jpeg','x-content-type-options':'nosniff','cache-control':'no-store'}});
  }
  if(!admin)return err(403,'Nincs jogosultságod.');
  if(path===root&&method==='GET'){
    const {results}=await db.prepare('SELECT * FROM individual_news ORDER BY modified_at DESC,id DESC').all();
    return json({news:results.map(r=>unpack(r,true))});
  }
  const match=path.match(/^\/api\/admin\/individual-news\/([a-f0-9-]{36})$/);
  if(!(path===root&&method==='POST')&&!(match&&['PUT','DELETE'].includes(method)))return err(404,'Nincs ilyen végpont.');
  const body=await readJson(req);if(!body)return err(400,'Hibás kérés.');
  const id=match?match[1]:crypto.randomUUID();
  const old=match?await db.prepare('SELECT * FROM individual_news WHERE id=?').bind(id).first():null;
  if(match&&!old)return err(404,'A hír nem található.');
  if(old&&body.revision!==old.revision)return err(409,'A hírt közben módosították. Töltsd újra az oldalt.');
  if(method==='DELETE'){
    const r=await db.prepare('DELETE FROM individual_news WHERE id=? AND revision=?').bind(id,body.revision).run();
    return r.meta.changes?json({ok:true}):err(409,'A hírt közben módosították.');
  }
  const n=cleanNews(body.data);
  if(!n||!n.name)return err(400,'Adj meg címet és érvényes dátumot.');
  if(!['draft','publish','unpublish'].includes(body.action))return err(400,'Ismeretlen művelet.');
  if(body.action==='publish'&&!readyNews(n))return err(400,'A közzétételhez cím, szöveg és forrás szükséges. A szögletes zárójeles helyőrzőket távolítsd el.');
  if(n.image&&!await db.prepare('SELECT id FROM editor_images WHERE id=?').bind(n.image).first())return err(400,'A kép nem található.');
  const draft=JSON.stringify(n),now=Date.now(),rev=crypto.randomUUID();
  const live=body.action==='publish'?draft:body.action==='unpublish'?null:old?.live??null;
  const pub=body.action==='publish'?(old?.published_at??now):old?.published_at??null;
  const modified=body.action==='publish'&&old?.live!==draft?now:old?.modified_at??now;
  const month=old?.month??n.date.slice(0,7);
  const r=old?await db.prepare('UPDATE individual_news SET draft=?,live=?,published_at=?,modified_at=?,revision=? WHERE id=? AND revision=?').bind(draft,live,pub,modified,rev,id,body.revision).run():
    await db.prepare('INSERT INTO individual_news (id,month,draft,live,published_at,modified_at,revision) VALUES (?,?,?,?,?,?,?)').bind(id,month,draft,live,pub,modified,rev).run();
  if(!r.meta.changes)return err(409,'A hírt közben módosították.');
  return json({news:unpack({id,month,draft,live,published_at:pub,modified_at:modified,revision:rev},true)});
}
export function addIndividualToSeo(maps,publication,news){
  const editions={...maps.editions};
  for(const n of news){
    const [year,m]=n.month.split('-'),ed=editions[n.month]||{id:n.month,year,month:months[Number(m)-1],stations:[],lines:[]};
    const s={...n,id:'egyedi-'+n.id,individual:true};
    editions[n.month]={...ed,stations:[...ed.stations,s]};
    publication.set(publicationKey(n.month,s.id),{published_at:n.publishedAt,modified_at:n.modifiedAt});
  }
  return {...maps,editions};
}
