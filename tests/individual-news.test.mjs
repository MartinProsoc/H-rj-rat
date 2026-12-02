import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanNews,readyNews,imagePath,addIndividualToSeo,individualApi} from '../src/individual-news.js';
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
