import {ARTICLE_READS_SCHEMA, DAILY_ARTICLE_READS_SCHEMA, recordArticleRead, recentArticleReads} from '../src/article-reads.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {INDIVIDUAL_SCHEMA,cleanNews,readyNews,imagePath,newsImageIds,addIndividualToSeo,individualApi,cleanRights,rightsReady,imageRightsErrors,publicNews} from '../src/individual-news.js';
import {articleDocument,newsSitemapXml,sitemapXml} from '../src/seo.js';

const sample={name:'<Hír>',summary:'Összefoglaló',source:'https://example.com',date:'2026-12-02',category:'Közlekedés',image:'a'.repeat(64)};
test('article validation and image reference',()=>{
  assert.equal(cleanNews({...sample,date:'2026-02-30'}),null);
  assert.equal(cleanNews({...sample,image:'javascript:bad'}).image,'');
  assert.equal(imagePath('bad'),'');
  assert.equal(readyNews(cleanNews(sample)),true);
  assert.equal(readyNews(cleanNews({...sample,source:''})),false);
});
test('public SEO projection is independent of the map',()=>{
  const base={editions:{'2026-12':{year:'2026',month:'December',stations:[],lines:[]}}};
  const p=new Map(),id='12345678-1234-1234-1234-123456789012';
  const m=addIndividualToSeo(base,p,[{...cleanNews(sample),id,month:'2026-12',publishedAt:1000,modifiedAt:2000}]);
  assert.equal(base.editions['2026-12'].stations.length,0);
  const url='/hirek/2026-12/egyedi-'+id;
  const html=articleDocument(m,url,'https://hirjarat.hu',p).html;
  assert.ok(html.includes('&lt;Hír&gt;'));
  assert.ok(html.includes('/api/news-image/'));
  assert.ok(html.includes('/?nezet=hirek'));
  assert.ok(newsSitemapXml(m,'https://hirjarat.hu',p,2000).includes(url));
  assert.ok(!sitemapXml(m,'https://hirjarat.hu').includes('?ho=2026-12'));
});
test('unauthenticated requests cannot access article editor',async()=>{
  const result=await individualApi({method:'GET'},{DB:{}},'/api/admin/individual-news',{admin:false,err:(status,message)=>({status,message})});
  assert.equal(result.status,403);
});

test('ordered article blocks, escaped captions and legacy content',()=>{
  const id='12345678-1234-1234-1234-123456789012',b='b'.repeat(64),c='c'.repeat(64);
  const blocks=[{type:'text',text:'Első bekezdés'},{type:'heading',text:'<Alcím>'},{type:'image',image:b,caption:'<script>rossz</script>',credit:'Fotós'},{type:'quote',text:'Idézet',credit:'Név'},{type:'gallery',images:[{image:c},{image:b}]},{type:'text',text:'Utolsó bekezdés'}];
  const n=cleanNews({...sample,blocks,imageCaption:'Borító'});
  assert.equal(readyNews(n),true);
  assert.deepEqual(newsImageIds(n),[sample.image,b,c]);
  assert.equal(n.summary,'Első bekezdés\n\n<Alcím>\n\nIdézet — Név\n\nUtolsó bekezdés');
  const p=new Map();
  const maps=addIndividualToSeo({editions:{}},p,[{...n,id,month:'2026-12',publishedAt:1000,modifiedAt:2000}]);
  const html=articleDocument(maps,'/hirek/2026-12/egyedi-'+id,'https://hirjarat.hu',p).html;
  assert.ok(html.includes('<h2 class="hj-article-heading">&lt;Alcím&gt;</h2>'));
  assert.ok(html.includes('&lt;script&gt;rossz&lt;/script&gt;'));
  assert.ok(!html.includes('<script>rossz</script>'));
  assert.ok(html.includes('hj-gallery-track'));
  assert.ok(html.includes('Fotó: Fotós'));
  assert.ok(html.includes('/api/news-image/'+c));
  assert.ok(html.indexOf('<p class="hj-article-text">Első bekezdés</p>')<html.indexOf('<h2 class="hj-article-heading">'));
  assert.equal(cleanNews({...sample,blocks:[{type:'image',image:'javascript:bad'}]}),null);
  assert.equal(cleanNews({...sample,blocks:Array.from({length:41},()=>({type:'text',text:'x'}))}),null);
  assert.equal(cleanNews({...sample,blocks:[{type:'gallery',images:Array.from({length:11},()=>({image:b}))}]}),null);
  assert.equal(cleanNews({...sample,blocks:Array.from({length:4},()=>({type:'gallery',images:Array.from({length:10},()=>({image:b}))}))}),null);
  assert.equal(cleanNews({...sample,blocks:[{type:'text',text:'x'.repeat(12001)}]}),null);
  assert.equal(readyNews(cleanNews({...sample,blocks:[{type:'image',image:b}]})),false);
  assert.equal(cleanNews(sample).blocks,undefined);
  assert.equal(cleanNews(sample).summary,sample.summary);
});

test('inline and gallery images remain private until publication',async()=>{
  const sql=new DatabaseSync(':memory:');
  sql.exec('CREATE TABLE editor_images(id TEXT PRIMARY KEY,jpeg BLOB NOT NULL)');
  for(const x of INDIVIDUAL_SCHEMA)sql.exec(x);
  sql.exec(ARTICLE_READS_SCHEMA);
  sql.exec(DAILY_ARTICLE_READS_SCHEMA);
  const b='b'.repeat(64),c='c'.repeat(64),d='d'.repeat(64);
  for(const id of [sample.image,b,c,d])sql.prepare('INSERT INTO editor_images VALUES (?,?)').run(id,new Uint8Array([255,216,255,217]));
  class Statement{
    constructor(s,args=[]){this.s=s;this.args=args}
    bind(...args){return new Statement(this.s,args)}
    async first(){return sql.prepare(this.s).get(...this.args)||null}
    async all(){return {results:sql.prepare(this.s).all(...this.args)}}
    async run(){return {meta:sql.prepare(this.s).run(...this.args)}}
  }
  const env={DB:{prepare:s=>new Statement(s),batch:async statements=>{
    const results=[];
    for(const statement of statements)results.push(await statement.run());
    return results;
  }}};
  const root='/api/admin/individual-news';
  const request=(path,method,body,admin=true)=>individualApi({method},env,path,{admin,json:(data,status=200)=>({data,status}),err:(status,message)=>({status,message}),readJson:async()=>body});
  const getImage=id=>request('/api/news-image/'+id,'GET',null,false);
  const own={license:'own',confirmed:true};
  const proofFile='12345678-1234-1234-1234-123456789012';
  const permission={license:'permission',sourceUrl:'https://example.com/photo',confirmed:true,proofFile};
  const withPermission={...sample,imageCredit:'Országgyűlés',imageRights:permission};
  const missingProof=await request(root,'POST',{action:'publish',data:withPermission});
  assert.equal(missingProof.status,400);
  assert.match(missingProof.message,/csatolt képengedély nem található/);
  sql.prepare('INSERT INTO image_rights_proof VALUES (?,?,?,?)').run(proofFile,'permission.eml',new Uint8Array([1,2]),1000);
  const accepted=await request(root,'POST',{action:'publish',data:withPermission});
  assert.equal(accepted.status,200);
  assert.equal(accepted.data.news.imageRights?.licenseUrl||accepted.data.news.draft?.imageRights?.licenseUrl||'', '');
  await request(root+'/'+accepted.data.news.id,'DELETE',{revision:accepted.data.news.revision});
  const data={...sample,imageCredit:'Fotós',imageRights:own,blocks:[{type:'text',text:'Cikk'},{type:'image',image:b,credit:'Fotós',rights:own},{type:'gallery',images:[{image:c,credit:'Fotós',rights:own}]}]};
  let r=await request(root,'POST',{action:'draft',data});
  assert.equal(r.status,200);let n=r.data.news,path=root+'/'+n.id;
  const event={edition:n.month,station:'egyedi-'+n.id};
  assert.equal(await recordArticleRead(env,event),404);
  for(const id of [sample.image,b,c])assert.equal((await getImage(id)).status,404);
  r=await request(path,'PUT',{action:'publish',data,revision:n.revision});assert.equal(r.status,200);n=r.data.news;
  assert.equal(n.reads,0);
  assert.deepEqual(await Promise.all([recordArticleRead(env,event),recordArticleRead(env,event)]),[200,200]);
  assert.equal((await request(root,'GET')).data.news.find(x=>x.id===n.id).reads,2);
  assert.deepEqual((await recentArticleReads(env,7)).totals.map(row=>({...row})),[{...event,reads:2}]);
  assert.equal(Object.hasOwn((await request('/api/individual-news','GET',null,false)).data.news.find(x=>x.id===n.id),'reads'),false);
  for(const id of [sample.image,b,c])assert.equal((await getImage(id)).status,200);
  const draft={...data,blocks:[{type:'text',text:'Új cikk'},{type:'image',image:d,credit:'Fotós',rights:own}]};
  r=await request(path,'PUT',{action:'draft',data:draft,revision:n.revision});assert.equal(r.status,200);n=r.data.news;
  assert.equal((await getImage(d)).status,404);assert.equal((await getImage(c)).status,200);
  r=await request(path,'PUT',{action:'publish',data:draft,revision:n.revision});assert.equal(r.status,200);n=r.data.news;
  assert.equal((await getImage(d)).status,200);assert.equal((await getImage(c)).status,404);
  r=await request(path,'PUT',{action:'unpublish',data:draft,revision:n.revision});assert.equal(r.status,200);
  assert.equal((await getImage(d)).status,404);
  assert.equal(await recordArticleRead(env,event),404);
  sql.close();
});

test('rights validation, attribution and private evidence projection',()=>{
 const cc=cleanRights({license:'ccby',sourceUrl:'https://example.com/photo',licenseUrl:'javascript:bad',proof:'INTERNAL EVIDENCE',confirmed:true,changes:'Vágás'});
 assert.equal(cc.licenseUrl,'https://creativecommons.org/licenses/by/4.0/');
 assert.equal(rightsReady('Fotós',cc),true);
 assert.equal(rightsReady('',cc),false);
 assert.equal(rightsReady('Fotós',cleanRights({...cc,confirmed:false})),false);
 assert.equal(rightsReady('Fotós',cleanRights({...cc,sourceUrl:'javascript:bad'})),false);
 assert.equal(rightsReady('Fotós',cleanRights({license:'permission',sourceUrl:'https://example.com/photo',confirmed:true})),false);
 assert.equal(rightsReady('Fotós',cleanRights({license:'other',sourceUrl:'https://example.com/photo',proof:'Engedély',confirmed:true})),false);
 const permission={license:'permission',sourceUrl:'https://example.com/photo',confirmed:true};
 const proofFile='12345678-1234-1234-1234-123456789012';
 assert.equal(rightsReady('Fotós',cleanRights({...permission,proof:'E-mailes engedély'})),true);
 assert.equal(rightsReady('Fotós',cleanRights({...permission,proofFile})),true);
 assert.equal(rightsReady('Fotós',cleanRights({...permission,proofFile:'invalid'})),false);
 assert.equal(rightsReady('Fotós',cleanRights({...permission,proofFile,confirmed:false})),false);
 assert.equal(rightsReady('Fotós',cleanRights({...permission,proofFile,sourceUrl:''})),false);
 assert.equal(rightsReady('Fotós',cleanRights({...permission,license:'other',proofFile})),false);
 assert.equal(rightsReady('Fotós',cleanRights({license:'own',confirmed:true})),true);
 assert.equal(rightsReady('Fotós',cleanRights({license:'__proto__',confirmed:true})),false);
 const n=cleanNews({...sample,imageCredit:'Fotós',imageRights:cc,blocks:[{type:'text',text:'Cikk'},{type:'image',image:'b'.repeat(64),credit:'Fotós',rights:cc},{type:'gallery',images:[{image:'c'.repeat(64),credit:'Fotós',rights:cc}]}]});
 assert.deepEqual(imageRightsErrors(n),[]);
 const pub=publicNews(n);
 assert.ok(!JSON.stringify(pub).includes('INTERNAL EVIDENCE'));
 assert.ok(!JSON.stringify(pub).includes('confirmed'));
 assert.ok(JSON.stringify(n).includes('INTERNAL EVIDENCE'));
 assert.deepEqual(imageRightsErrors(cleanNews(sample)),['Borítókép']);
 assert.match(imageRightsErrors(cleanNews(sample),true)[0],/Borítókép.*felhasználási jogosultság.*nyilvános forrás.*nyilatkozat/);
 const p=new Map(),id='12345678-1234-1234-1234-123456789012';
 const html=articleDocument(addIndividualToSeo({editions:{}},p,[{...pub,id,month:'2026-12',publishedAt:1000,modifiedAt:2000}]),'/hirek/2026-12/egyedi-'+id,'https://hirjarat.hu',p).html;
 assert.ok(html.includes('https://creativecommons.org/licenses/by/4.0/'));
 assert.ok(html.includes('https://example.com/photo'));
 assert.ok(html.includes('Módosítás: Vágás'));
 assert.ok(!html.includes('INTERNAL EVIDENCE'));
});
test('publish rejects unverified images before touching the database',async()=>{
 const result=await individualApi({method:'POST'},{DB:{}},'/api/admin/individual-news',{admin:true,readJson:async()=>({action:'publish',data:sample}),err:(status,message)=>({status,message})});
 assert.equal(result.status,400);
 assert.match(result.message,/Borítókép/);
});

test('explicit public author and Instagram export are escaped; legacy author remains Hírjárat',()=>{
 const id='12345678-1234-1234-1234-123456789012',p=new Map();
 const makeHtml=(n,instagram=false)=>articleDocument(addIndividualToSeo({editions:{}},p,[{...n,id,month:'2026-12',publishedAt:1000,modifiedAt:2000}]),'/hirek/2026-12/egyedi-'+id,'https://hirjarat.hu',p,{instagram}).html;
 const n=cleanNews({...sample,author:'  Teszt  <Név>  ',imageCredit:'Fotós',imageRights:{license:'own',confirmed:true}});
 assert.equal(n.author,'Teszt <Név>');
 const publicHtml=makeHtml(publicNews(n));
 assert.ok(!publicHtml.includes('hj-instagram-open'));
 assert.ok(!publicHtml.includes('hj-instagram-dialog'));
 assert.ok(!publicHtml.includes('/cikk-instagram.js'));
 const html=makeHtml(publicNews(n),true);
 assert.ok(html.includes('<strong>Teszt &lt;Név&gt;</strong>'));
 assert.ok(html.includes('data-author="Teszt &lt;Név&gt;"'));
 assert.ok(html.includes('data-photo="/api/news-image/'+sample.image+'"'));
 assert.ok(html.includes('/cikk-instagram.js'));
 assert.ok(html.includes('data-source="example.com"'));
 assert.ok(publicHtml.includes('"@type":"Person"'));
 assert.ok(!html.includes('application/ld+json'));
 assert.ok(makeHtml(cleanNews(sample),true).includes('data-author="Hírjárat"'));
 assert.ok(makeHtml(cleanNews({...sample,imageRights:{license:'ccby'}}),true).includes('data-photo=""'));
 assert.equal(cleanNews({...sample,author:'a'.repeat(120)}).author.length,100);
});

test('reader preview requires permission, renders the saved draft and never changes the public version',async()=>{
 const {articlePreviewResponse}=await import('../src/article-preview.js');
 const id='12345678-1234-1234-1234-123456789012',b='b'.repeat(64),c='c'.repeat(64);
 const live=cleanNews({...sample,name:'Élő cím',image:''});
 const draft=cleanNews({...sample,name:'Piszkozat <cím>',author:'Teszt Szerző',imageCredit:'Fotós',imageRights:{license:'own',proof:'INTERNAL EVIDENCE',confirmed:true},blocks:[{type:'text',text:'[Még ellenőrizendő]'}, {type:'heading',text:'Alcím'}, {type:'image',image:b}, {type:'gallery',images:[{image:c}]}]});
 const row={id,month:'2026-12',draft:JSON.stringify(draft),live:JSON.stringify(live),published_at:1000,modified_at:2000,revision:'r'};
 const sql=new DatabaseSync(':memory:');
 for(const q of INDIVIDUAL_SCHEMA)sql.exec(q);
 sql.prepare('INSERT INTO individual_news VALUES (?,?,?,?,?,?,?)').run(row.id,row.month,row.draft,row.live,row.published_at,row.modified_at,row.revision);
 class Statement{
  constructor(s,args=[]){this.s=s;this.args=args}
  bind(...args){return new Statement(this.s,args)}
  async first(){return sql.prepare(this.s).get(...this.args)||null}
  async all(){return {results:sql.prepare(this.s).all(...this.args)}}
 }
 const env={DB:{prepare:s=>new Statement(s)}},maps={editions:{}},publication=new Map();
 const options={allowed:true,origin:'https://hirjarat.hu',loadPublic:async()=>({maps,publication})};
 const denied=await articlePreviewResponse({},id,{...options,allowed:false,loadPublic:()=>{throw Error('must not load')}});
 assert.equal(denied.status,403);
 assert.match(denied.headers.get('cache-control'),/no-store/);
 const missing=await articlePreviewResponse(env,'00000000-0000-0000-0000-000000000000',options);
 assert.equal(missing.status,404);
 const res=await articlePreviewResponse(env,id,options);
 assert.equal(res.status,200);
 assert.match(res.headers.get('x-robots-tag'),/noindex/);
 assert.equal(res.headers.get('referrer-policy'),'no-referrer');
 assert.match(res.headers.get('cache-control'),/private, no-store/);
 const html=await res.text();
 assert.ok(html.includes('Piszkozat &lt;cím&gt;'));
 assert.ok(html.includes('Teszt Szerző'));
 assert.ok(html.includes('[Még ellenőrizendő]'));
 assert.ok(html.includes('Olvasói szemmel'));
 assert.ok(html.includes('hj-gallery-track'));
 for(const img of [sample.image,b,c])assert.ok(html.includes('/api/admin/editor/images/'+img));
 assert.ok(!html.includes('/api/news-image/'));
 assert.ok(!html.includes('INTERNAL EVIDENCE'));
 assert.ok(!html.includes('application/ld+json'));
 assert.ok(!html.includes('og:title'));
 assert.ok(!html.includes('/cikk-instagram.js'));
 assert.ok(!html.includes('hj-instagram-open'));
 assert.ok(!html.includes('hj-instagram-dialog'));
 assert.ok(!html.includes('Élő cím'));
 assert.equal(sql.prepare('SELECT live FROM individual_news WHERE id=?').get(id).live,row.live);
 assert.equal(publication.size,0);
 assert.deepEqual(maps,{editions:{}});
 sql.prepare('UPDATE individual_news SET live=NULL,published_at=NULL,draft=? WHERE id=?').run(JSON.stringify(cleanNews({...sample,name:'Üres piszkozat',summary:'',image:''})),id);
 const unpublished=await articlePreviewResponse(env,id,options);
 assert.equal(unpublished.status,200);
 const unpublishedHtml=await unpublished.text();
 assert.ok(unpublishedHtml.includes('Üres piszkozat'));
 assert.ok(!unpublishedHtml.includes('Közzétéve:'));
 sql.close();
});

test('editorial quote marks and separated photo attribution',()=>{
 const id='12345678-1234-1234-1234-123456789012',p=new Map();
 const n=cleanNews({...sample,imageCaption:'Képaláírás <teszt>',imageCredit:'Fotós',imageRights:{license:'ccby',sourceUrl:'https://example.com/photo',changes:'Vágás',confirmed:true},blocks:[{type:'quote',text:'Szöveg <teszt>',credit:'Név <teszt>'},{type:'quote',text:'„Régi idézet”'},{type:'quote',text:'“Másik idézet”'},{type:'quote',text:'Azt mondta: „belső idézet”'},{type:'image',image:'b'.repeat(64),credit:'Másik fotós'}]});
 const maps=addIndividualToSeo({editions:{}},p,[{...publicNews(n),id,month:'2026-12',publishedAt:1000,modifiedAt:2000}]);
 for(const preview of [false,true]){
  const html=articleDocument(maps,'/hirek/2026-12/egyedi-'+id,'https://hirjarat.hu',p,{preview}).html;
  assert.ok(html.includes('<p>„Szöveg &lt;teszt&gt;”</p>'));
  assert.ok(html.includes('<cite>Név &lt;teszt&gt;</cite>'));
  assert.ok(html.includes('<p>„Régi idézet”</p>'));
  assert.ok(html.includes('<p>„Másik idézet”</p>'));
  assert.ok(html.includes('<p>„Azt mondta: „belső idézet””</p>'));
  assert.ok(html.includes('class="hj-photo-caption">Képaláírás &lt;teszt&gt;'));
  assert.ok(html.includes('class="hj-photo-credit">Fotó: Fotós'));
  assert.ok(html.includes('class="hj-photo-meta"'));
  assert.ok(html.includes('https://creativecommons.org/licenses/by/4.0/'));
  assert.ok(html.includes('https://example.com/photo'));
  assert.ok(html.includes('Módosítás: Vágás'));
  assert.ok(!html.includes('Webes megjelenítéshez tömörítve'));
  assert.ok(!html.includes('a hírkártyán vágott nézetben'));
 }
 assert.equal(n.blocks[1].text,'„Régi idézet”');
});

test('Instagram export is private, published-only and uses live content instead of the draft',async()=>{
 const {articleInstagramResponse}=await import('../src/article-preview.js');
 const {canEdit}=await import('../src/account-access.js');
 const id='12345678-1234-1234-1234-123456789012';
 const live=cleanNews({...sample,name:'Élő cím',imageCredit:'Fotós',imageRights:{license:'own',confirmed:true}});
 const draft=cleanNews({...sample,name:'Titkos piszkozat',image:''});
 let rows=[{id,month:'2026-12',draft:JSON.stringify(draft),live:JSON.stringify(live),published_at:1000,modified_at:2000}];
 let reads=0;
 const env={DB:{prepare:()=>({all:async()=>{reads++;return {results:rows.filter(r=>r.live!==null)}}})}};
 const loadPublic=async()=>({maps:{editions:{}},publication:new Map()});
 const options={origin:'https://hirjarat.hu',loadPublic};
 for(const user of [null,{role:'reader'},{role:'moderator'},{role:'editor',blocked_until:-1}]){
  const res=await articleInstagramResponse(env,id,{...options,allowed:canEdit(user)});
  assert.equal(res.status,403);
  assert.match(res.headers.get('cache-control'),/private, no-store/);
 }
 assert.equal(reads,0);
 for(const [user,admin] of [[{role:'editor'},false],[{role:'editor_moderator'},false],[{role:'reader'},true]]){
  const res=await articleInstagramResponse(env,id,{...options,allowed:canEdit(user,admin)});
  assert.equal(res.status,200);
  assert.match(res.headers.get('cache-control'),/private, no-store/);
  assert.match(res.headers.get('x-robots-tag'),/noindex/);
  assert.equal(res.headers.get('vary'),'Cookie');
  const html=await res.text();
  assert.ok(html.includes('hj-instagram-open'));
  assert.ok(html.includes('/cikk-instagram.js'));
  assert.ok(html.includes('Élő cím'));
  assert.ok(!html.includes('Titkos piszkozat'));
 }
 rows[0].live=null;
 const unpublished=await articleInstagramResponse(env,id,{...options,allowed:true});
 assert.equal(unpublished.status,404);
});

test('article byline links each attached public author and keeps unlinked names readable',()=>{
 const id='12345678-1234-1234-1234-123456789012';
 const otherId='12345678-1234-1234-1234-123456789013';
 const publication=new Map();
 const article={...sample,id,month:'2026-12',author:'Teszt <Név>, Másik Szerző, Szabadon megadott név',
   authorProfiles:[{id,name:'Teszt <Név>'},{id:otherId,name:'Másik Szerző'}]};
 const maps=addIndividualToSeo({editions:{}},publication,[article]);
 const path='/hirek/2026-12/egyedi-'+id;
 const html=articleDocument(maps,path,'https://hirjarat.hu',publication).html;
 assert.ok(html.includes('<a rel="author" href="/szerkesztoseg?tag='+id+'">Teszt &lt;Név&gt;</a>'));
 assert.ok(html.includes('<a rel="author" href="/szerkesztoseg?tag='+otherId+'">Másik Szerző</a>'));
 assert.ok(html.includes('<strong>Szabadon megadott név</strong>'));
 assert.ok(html.includes('"url":"https://hirjarat.hu/szerkesztoseg?tag='+id+'"'));
 const preview=articleDocument(maps,path,'https://hirjarat.hu',publication,{preview:true}).html;
 assert.doesNotMatch(preview,/rel="author"/);
});
