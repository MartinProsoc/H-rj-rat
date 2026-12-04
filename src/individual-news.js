import { cleanPredecessor } from './news-discovery.js';
import { cleanAuthorProfiles, listTeam, verifyAuthorProfiles } from './editorial-team.js';
import { publicationKey } from './news-publication.js';
export const INDIVIDUAL_SCHEMA=[
  'CREATE TABLE IF NOT EXISTS individual_news (id TEXT PRIMARY KEY, month TEXT NOT NULL, draft TEXT NOT NULL, live TEXT, published_at INTEGER, modified_at INTEGER, revision TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS individual_news_published ON individual_news(published_at DESC)',
  'CREATE TABLE IF NOT EXISTS image_rights_proof (id TEXT PRIMARY KEY, filename TEXT NOT NULL, content BLOB NOT NULL, created_at INTEGER NOT NULL)'
];
const months=['Január','Február','Március','Április','Május','Június','Július','Augusztus','Szeptember','Október','November','December'];
const imageId=/^[a-f0-9]{64}$/;
const proofId=/^[a-f0-9-]{36}$/;
const PROOF_MAX=1000000;
const txt=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
export const BLOCK_LIMIT=40, PHOTO_LIMIT=30, GALLERY_LIMIT=10, TEXT_LIMIT=12000;
export const IMAGE_LICENSES={
  own:{label:'Saját kép'},
  permission:{label:'Felhasználási engedély'},
  cc0:{label:'CC0 1.0',url:'https://creativecommons.org/publicdomain/zero/1.0/'},
  pd:{label:'Közkincs'},
  ccby:{label:'CC BY 4.0',url:'https://creativecommons.org/licenses/by/4.0/'},
  ccbysa:{label:'CC BY-SA 4.0',url:'https://creativecommons.org/licenses/by-sa/4.0/'},
  other:{label:'Egyéb ellenőrzött licenc'}
};
export function httpUrl(value){
  const s=txt(value,2000);try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:''}catch{return ''}
}
export function cleanRights(v){
  if(!v||typeof v!=='object')return undefined;
  const license=typeof v.license==='string'&&Object.prototype.hasOwnProperty.call(IMAGE_LICENSES,v.license)?v.license:'';
  return {license,sourceUrl:httpUrl(v.sourceUrl),licenseUrl:IMAGE_LICENSES[license]?.url||httpUrl(v.licenseUrl),changes:txt(v.changes,300),...(txt(v.holder,300)?{holder:txt(v.holder,300)}:{}),...(proofId.test(v.proofFile||'')?{proofFile:v.proofFile}:{}),proof:txt(v.proof,1000),confirmed:v.confirmed===true};
}
export function rightsIssues(credit,r){
  const errors=[],type=r?.license;
  if(!Object.prototype.hasOwnProperty.call(IMAGE_LICENSES,type))errors.push('hiányzó felhasználási jogosultság');
  if(!credit?.trim())errors.push('hiányzó nyilvános forrás / szerző');
  if(type!=='own'&&!httpUrl(r?.sourceUrl))errors.push('hiányzó vagy hibás eredeti forrás URL');
  if(type==='other'&&!httpUrl(r?.licenseUrl))errors.push('hiányzó vagy hibás licenc URL (írásos engedélynél válaszd a felhasználási engedély kategóriát)');
  if(type==='permission'&&!r?.proof?.trim()&&!proofId.test(r?.proofFile||''))errors.push('hiányzó belső igazolás vagy csatolt engedély');
  if(['other','pd'].includes(type)&&!r?.proof?.trim())errors.push('hiányzó belső igazolás');
  if(r?.confirmed!==true)errors.push('a felhasználási nyilatkozat nincs megerősítve');
  return errors;
}
export function rightsReady(credit,r){return rightsIssues(credit,r).length===0}
export function imageRightsErrors(n, detailed=false){
  const errors=[];
  const add=(label,credit,rights)=>{const issues=rightsIssues(credit,rights);if(issues.length)errors.push(detailed?label+': '+issues.join('; '):label)};
  if(n.image)add('Borítókép',n.imageCredit,n.imageRights);
  for(const [i,b] of (n.blocks||[]).entries()){
    if(b.type==='image')add((i+1)+'. blokk képe',b.credit,b.rights);
    if(b.type==='gallery')for(const [j,p] of b.images.entries())add((i+1)+'. blokk, '+(j+1)+'. galériakép',p.credit,p.rights);
  }
  return errors;
}
function publicRights(r){
  if(!r)return undefined;
  const {license,sourceUrl,licenseUrl,changes}=r;
  return {license,sourceUrl,licenseUrl,changes};
}
export function publicNews(n){
  const {imageRights,...rest}=n;
  const photo=p=>{const {rights,...fields}=p;return {...fields,...(rights?{rights:publicRights(rights)}:{})}};
  return {...rest,...(imageRights?{imageRights:publicRights(imageRights)}:{}),...(Array.isArray(n.blocks)?{blocks:n.blocks.map(b=>b.type==='image'?photo(b):b.type==='gallery'?{...b,images:b.images.map(photo)}:b)}:{})};
}
function cleanPhoto(v){
  if(!v||typeof v!=='object'||!imageId.test(v.image||''))return null;
  const rights=cleanRights(v.rights);
  return {image:v.image,alt:txt(v.alt,200),caption:txt(v.caption,300),credit:txt(v.credit,300),...(rights?{rights}:{})};
}
export function cleanBlocks(raw){
  if(!Array.isArray(raw)||raw.length>BLOCK_LIMIT)return null;
  const blocks=[];let photos=0;
  for(const b of raw){
    if(!b||typeof b!=='object')return null;
    if(['text','heading','quote'].includes(b.type)){
      const limit=b.type==='heading'?180:TEXT_LIMIT;
      if(typeof b.text!=='string'||b.text.length>limit)return null;
      const text=b.text.trim();
      if(text)blocks.push({type:b.type,text,...(b.type==='quote'?{credit:txt(b.credit,300)}:{})});
    }else if(b.type==='image'){
      const photo=cleanPhoto(b);if(!photo)return null;
      photos++;blocks.push({type:'image',...photo});
    }else if(b.type==='gallery'){
      if(!Array.isArray(b.images)||b.images.length<1||b.images.length>GALLERY_LIMIT)return null;
      const images=b.images.map(cleanPhoto);if(images.some(x=>!x))return null;
      photos+=images.length;blocks.push({type:'gallery',images});
    }else return null;
  }
  if(photos>PHOTO_LIMIT||blockText(blocks).length>TEXT_LIMIT)return null;
  return blocks;
}
export function blockText(blocks){return blocks.filter(b=>['text','heading','quote'].includes(b.type)).map(b=>b.text+(b.type==='quote'&&b.credit?' — '+b.credit:'')).join('\n\n');}
export function newsImageIds(n){return [...new Set([n.image,...(n.blocks||[]).flatMap(b=>b.type==='image'?[b.image]:b.type==='gallery'?b.images.map(p=>p.image):[])].filter(Boolean))];}
export function cleanNews(v){
  if(!v||typeof v!=='object')return null;
  const date=txt(v.date,10), d=new Date(date+'T00:00:00Z');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(+d)||d.toISOString().slice(0,10)!==date)return null;
  const blocks=v.blocks===undefined?undefined:cleanBlocks(v.blocks);
  if(blocks===null)return null;
  const prev=cleanPredecessor(v.prev);
  return {...(prev?{prev}:{}),name:txt(v.name,180),summary:blocks===undefined?txt(v.summary,TEXT_LIMIT):blockText(blocks),source:txt(v.source,2000),date,category:txt(v.category,60),author:txt(v.author,100).replace(/\s+/g,' '),...(Array.isArray(v.authorProfiles)?{authorProfiles:cleanAuthorProfiles(v.authorProfiles)}:{}),
    image:imageId.test(v.image||'')?v.image:'',imageAlt:txt(v.imageAlt,200),imageCredit:txt(v.imageCredit,300),imageCaption:txt(v.imageCaption,300),...(imageId.test(v.image||'')&&v.imageRights?{imageRights:cleanRights(v.imageRights)}:{}),...(blocks===undefined?{}:{blocks})};
}
export function readyNews(n){return !!(n&&n.name&&n.summary&&n.source&&!n.summary.includes('['));}
export function imagePath(id){return imageId.test(id||'')?'/api/news-image/'+id:'';}
function unpack(r,admin=false){const n=JSON.parse(admin?r.draft:r.live);return {...(admin?n:publicNews(n)),id:r.id,month:r.month,publishedAt:r.published_at,modifiedAt:r.modified_at,
  ...(admin?{revision:r.revision,published:!!r.live,changed:!!r.live&&r.live!==r.draft}:{})};}
export async function loadIndividualDraft(env,id){
  const row=await env.DB.prepare('SELECT * FROM individual_news WHERE id=?').bind(id).first();
  if(!row)return null;
  return {...publicNews(JSON.parse(row.draft)),id:row.id,month:row.month,publishedAt:row.published_at,modifiedAt:row.modified_at};
}
export async function listIndividual(env,{publicAuthors=false}={}){
  if(!env.DB)return [];
  const {results}=await env.DB.prepare('SELECT * FROM individual_news WHERE live IS NOT NULL ORDER BY published_at DESC,id DESC').all();
  const articles=results.map(r=>unpack(r));
  if(!publicAuthors||!articles.some(n=>n.authorProfiles?.length))return articles;
  let publicIds;
  try{
    publicIds=new Set((await listTeam(env)).map(p=>p.id));
  }catch{
    // Keep published articles readable when the directory is unavailable.
    publicIds=new Set();
  }
  for(const n of articles){
    if(n.authorProfiles)n.authorProfiles=cleanAuthorProfiles(n.authorProfiles).filter(p=>publicIds.has(p.id));
  }
  return articles;
}
export async function individualApi(req,env,path,{json,err,readJson,admin}){
  const db=env.DB, method=req.method,root='/api/admin/individual-news';
  if(path==='/api/individual-news'&&method==='GET')return json({news:await listIndividual(env,{publicAuthors:true})},200,{'cache-control':'no-cache'});
  const image=path.match(/^\/api\/news-image\/([a-f0-9]{64})$/);
  if(image&&method==='GET'){
    const row=await db.prepare("SELECT jpeg FROM editor_images WHERE id=? AND EXISTS (SELECT 1 FROM individual_news WHERE live IS NOT NULL AND (json_extract(live,'$.image')=? OR EXISTS (SELECT 1 FROM json_tree(live,'$.blocks') j WHERE j.key='image' AND j.type='text' AND j.value=?)))").bind(image[1],image[1],image[1]).first();
    if(!row)return err(404,'A kép nem található.');
    return new Response(new Uint8Array(row.jpeg),{headers:{'content-type':'image/jpeg','x-content-type-options':'nosniff','cache-control':'no-store'}});
  }
  if(!admin)return err(403,'Nincs jogosultságod.');
  if(path===root+'/proof'&&method==='POST'){
    if(req.headers.get('content-type')!=='application/octet-stream')return err(415,'Nem támogatott fájlformátum.');
    let filename;try{filename=decodeURIComponent(req.headers.get('x-proof-name')||'').trim()}catch{return err(400,'Hibás fájlnév.')}
    if(!filename||filename.length>180||/[\\/\x00-\x1f\x7f]/.test(filename)||! /\.(pdf|eml|png|jpe?g)$/i.test(filename))return err(400,'PDF, EML, PNG vagy JPEG fájl tölthető fel.');
    if(Number(req.headers.get('content-length'))>PROOF_MAX)return err(413,'Legfeljebb 1 MB lehet egy igazolás.');
    const reader=req.body?.getReader();if(!reader)return err(400,'Hiányzó fájl.');
    const chunks=[];let total=0;
    for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>PROOF_MAX){await reader.cancel();return err(413,'Legfeljebb 1 MB lehet egy igazolás.')}chunks.push(value)}
    if(!total)return err(400,'Üres fájl.');
    const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
    const ext=filename.split('.').pop().toLowerCase();
    if((ext==='pdf'&&String.fromCharCode(...bytes.slice(0,5))!=='%PDF-')||(ext==='png'&&![137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))||(['jpg','jpeg'].includes(ext)&&!(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)))return err(400,'A fájl nem egyezik a megadott formátummal.');
    const id=crypto.randomUUID();
    await db.prepare('INSERT INTO image_rights_proof (id,filename,content,created_at) VALUES (?,?,?,?)').bind(id,filename,bytes.buffer,Date.now()).run();
    return json({id,filename});
  }
  const proof=path.match(/^\/api\/admin\/individual-news\/proof\/([a-f0-9-]{36})$/);
  if(proof&&method==='GET'){
    const row=await db.prepare('SELECT filename,content FROM image_rights_proof WHERE id=?').bind(proof[1]).first();
    if(!row)return err(404,'Az igazolás nem található.');
    return new Response(new Uint8Array(row.content),{headers:{'content-type':'application/octet-stream','content-disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(row.filename).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16)),'x-content-type-options':'nosniff','cache-control':'private, no-store','content-security-policy':"default-src 'none'; sandbox"}});
  }
  if(path===root+'/proof'&&method==='GET'){
    const {results}=await db.prepare("SELECT p.id,p.filename,p.created_at, length(p.content) AS size, EXISTS (SELECT 1 FROM individual_news n WHERE EXISTS (SELECT 1 FROM json_tree(n.draft) WHERE key='proofFile' AND value=p.id) OR EXISTS (SELECT 1 FROM json_tree(n.live) WHERE key='proofFile' AND value=p.id)) AS used FROM image_rights_proof p ORDER BY created_at DESC").all();
    return json({proofs:results});
  }
  if(proof&&method==='DELETE'){
    const result=await db.prepare("DELETE FROM image_rights_proof WHERE id=? AND NOT EXISTS (SELECT 1 FROM individual_news n WHERE EXISTS (SELECT 1 FROM json_tree(n.draft) WHERE key='proofFile' AND value=image_rights_proof.id) OR EXISTS (SELECT 1 FROM json_tree(n.live) WHERE key='proofFile' AND value=image_rights_proof.id))").bind(proof[1]).run();
    return result.meta.changes?json({ok:true}):err(409,'Az igazolás használatban van vagy már nem található.');
  }
  if(path===root+'/rights'&&method==='GET'){
    const {results}=await db.prepare('SELECT id,draft,live FROM individual_news ORDER BY modified_at DESC,id DESC').all();
    const images=[];
    for(const row of results){
      for(const [state,raw] of [['draft',row.draft],['live',row.live]]){
        if(!raw||(state==='draft'&&row.live===row.draft))continue;
        const n=JSON.parse(raw);
        const add=(p,position)=>{if(!p.image)return;images.push({articleId:row.id,title:n.name,position,state,image:p.image,credit:p.credit||'',rights:p.rights||{},ready:rightsReady(p.credit,p.rights)});};
        add({image:n.image,credit:n.imageCredit,rights:n.imageRights},'Borítókép');
        for(const [i,b] of (n.blocks||[]).entries()){
          if(b.type==='image')add(b,(i+1)+'. blokk');
          if(b.type==='gallery')b.images.forEach((p,j)=>add(p,(i+1)+'. blokk / '+(j+1)+'. kép'));
        }
      }
    }
    return json({images});
  }
  if(path===root&&method==='GET'){
    const {results}=await db.prepare(
      "SELECT n.*, COALESCE(r.reads,0) AS reads FROM individual_news n " +
      "LEFT JOIN article_reads r ON r.edition=n.month AND r.station='egyedi-'||n.id " +
      "ORDER BY n.modified_at DESC,n.id DESC"
    ).all();
    return json({news:results.map(r=>({...unpack(r,true),reads:r.live?r.reads:null}))});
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
  if(!n||!n.name)return err(400,'Ellenőrizd a címet, dátumot és a blokkokat (max. 40 blokk, 30 tartalmi kép, 10 kép/galéria, 12 000 karakter).');
  if(!['draft','publish','unpublish'].includes(body.action))return err(400,'Ismeretlen művelet.');
  if(body.action==='publish'&&!readyNews(n))return err(400,'A közzétételhez cím, szöveg és forrás szükséges. A szögletes zárójeles helyőrzőket távolítsd el.');
  if(body.action==='publish'){
    const missing=imageRightsErrors(n,true);
    if(missing.length)return err(400,'Ellenőrizd a képfelhasználási adatokat: '+missing.join(', ')+'. A forrásmegjelölés önmagában nem engedély.');
  }
  const ids=newsImageIds(n);
  if(ids.length){
    const {results}=await db.prepare('SELECT id FROM editor_images WHERE id IN ('+ids.map(()=>'?').join(',')+')').bind(...ids).all();
    if(results.length!==ids.length)return err(400,'Egy vagy több kép nem található.');
  }
  const proofIds=[...new Set([n.imageRights?.proofFile,...(n.blocks||[]).flatMap(b=>b.type==='image'?[b.rights?.proofFile]:b.type==='gallery'?b.images.map(p=>p.rights?.proofFile):[])].filter(Boolean))];
  if(proofIds.length){
    const {results}=await db.prepare('SELECT id FROM image_rights_proof WHERE id IN ('+proofIds.map(()=>'?').join(',')+')').bind(...proofIds).all();
    if(results.length!==proofIds.length)return err(400,'Egy vagy több csatolt képengedély nem található. Töltsd fel újra vagy távolítsd el a hivatkozást.');
  }
  if(n.authorProfiles?.length&&!await verifyAuthorProfiles(env,n.authorProfiles,old?JSON.parse(old.draft).authorProfiles:[],n.author))return err(400,'A szerzői profilok és a szerzői nevek nem egyeznek, vagy a munkatárs már nem választható.');
  const draft=JSON.stringify(n),now=Date.now(),rev=crypto.randomUUID();
  const live=body.action==='publish'?draft:body.action==='unpublish'?null:old?.live??null;
  const pub=body.action==='publish'?(old?.published_at??now):old?.published_at??null;
  const modified=body.action==='publish'&&(!old?.live||JSON.stringify(publicNews(JSON.parse(old.live)))!==JSON.stringify(publicNews(n)))?now:old?.modified_at??now;
  const month=old?.month??n.date.slice(0,7);
  const r=old?await db.prepare('UPDATE individual_news SET draft=?,live=?,published_at=?,modified_at=?,revision=? WHERE id=? AND revision=?').bind(draft,live,pub,modified,rev,id,body.revision).run():
    await db.prepare('INSERT INTO individual_news (id,month,draft,live,published_at,modified_at,revision) VALUES (?,?,?,?,?,?,?)').bind(id,month,draft,live,pub,modified,rev).run();
  if(!r.meta.changes)return err(409,'A hírt közben módosították.');
  const reads=live?await db.prepare('SELECT reads FROM article_reads WHERE edition=? AND station=?').bind(month,'egyedi-'+id).first():null;
  const news=unpack({id,month,draft,live,published_at:pub,modified_at:modified,revision:rev},true);
  return json({news:{...news,reads:live?(reads?.reads??0):null}});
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
