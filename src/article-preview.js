import { loadIndividualDraft, listIndividual, addIndividualToSeo } from './individual-news.js';
import { articleDocument } from './seo.js';
export async function articlePreviewResponse(env,id,{allowed,origin,headers={},loadPublic}){
  const privateHeaders={...headers,'cache-control':'private, no-store','x-robots-tag':'noindex, nofollow, noarchive','referrer-policy':'no-referrer','vary':'Cookie','x-content-type-options':'nosniff'};
  const error=(message,status)=>new Response(message,{status,headers:{...privateHeaders,'content-type':'text/plain; charset=utf-8'}});
  if(!allowed)return error('Az előnézet csak bejelentkezett, jogosult szerkesztők számára érhető el.',403);
  if(!/^[a-f0-9-]{36}$/.test(id))return error('A cikk nem található.',404);
  const draft=await loadIndividualDraft(env,id);
  if(!draft)return error('A cikk nem található.',404);
  const {maps,publication}=await loadPublic();
  const news=await listIndividual(env);
  // Replace only this article in the ephemeral view, never modify the live database.
  const projected=new Map(publication);
  const entry={...draft,publishedAt:draft.publishedAt||null,modifiedAt:draft.publishedAt?draft.modifiedAt:null};
  const items=news.some(n=>n.id===id)?news.map(n=>n.id===id?entry:n):[...news,entry];
  const previewMaps=addIndividualToSeo(maps,projected,items);
  const page=articleDocument(previewMaps,'/hirek/'+draft.month+'/egyedi-'+id,origin,projected,{preview:true});
  if(!page)return error('A cikk előnézete nem érhető el.',404);
  return new Response(page.html,{headers:{...privateHeaders,'content-type':'text/html; charset=utf-8'}});
}

export async function articleInstagramResponse(env,id,{allowed,origin,headers={},loadPublic}){
  const privateHeaders={...headers,'cache-control':'private, no-store','x-robots-tag':'noindex, nofollow, noarchive','referrer-policy':'no-referrer','vary':'Cookie','x-content-type-options':'nosniff'};
  const error=(message,status)=>new Response(message,{status,headers:{...privateHeaders,'content-type':'text/plain; charset=utf-8'}});
  if(!allowed)return error('Az Instagram-kártya csak jogosult szerkesztők számára érhető el.',403);
  if(!/^[a-f0-9-]{36}$/.test(id))return error('A cikk nem található.',404);
  const news=await listIndividual(env),article=news.find(n=>n.id===id);
  if(!article)return error('Csak közzétett cikkből készíthető Instagram-kártya.',404);
  const {maps,publication}=await loadPublic();
  const projected=new Map(publication);
  const page=articleDocument(addIndividualToSeo(maps,projected,news),'/hirek/'+article.month+'/egyedi-'+id,origin,projected,{instagram:true});
  if(!page)return error('A cikk nem található.',404);
  return new Response(page.html,{headers:{...privateHeaders,'content-type':'text/html; charset=utf-8'}});
}
