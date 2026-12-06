(function(){
'use strict';
const $=id=>document.getElementById(id);
const make=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!=null)e.textContent=value;return e};
const path=n=>'/hirek/'+n.month+'/egyedi-'+n.id;
const image=(id,admin)=>'/api/'+(admin?'admin/editor/images/':'news-image/')+id;
const date=n=>new Intl.DateTimeFormat('hu-HU',{dateStyle:'long',timeZone:'UTC'}).format(new Date(n.date+'T00:00:00Z'));
const month=ms=>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Budapest',year:'numeric',month:'2-digit'}).formatToParts(new Date(ms));return p.find(x=>x.type==='year').value+'-'+p.find(x=>x.type==='month').value};
const button=(label,fn)=>{const b=make('button',null,label);b.type='button';b.addEventListener('click',fn);return b};
const admin=!!$('hj-news-form'),panel=$('hj-news-panel'),sw=$('hj-view-switch');
if(!panel||!sw)return;
let team=[],selectedAuthors=[],loaded=false,items=[],editing=null,busy=false,picture='',dirty=false,loadError=false,blockEditor=null,coverRights={};
const status=$('hj-news-status'),grid=$('hj-news-grid'),search=$('hj-news-search'),filter=$('hj-news-month'),category=$('hj-news-category');
const mapNodes=admin?['topPanel','loading','empty','workWrap']:['hero','explorer','map','mapHint','legend','filterStatus','megallok','korabbiak','follow'];
function view(news,update){
  sw.dataset.view=news?'news':'map';
  sw.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(news))));
  panel.hidden=!news;
  for(const id of mapNodes){const e=$(id);if(e)e.classList.toggle('hj-map-hidden',news)}
  if(!admin){const nav=document.querySelector('.nav a[href="#megallok"]');if(nav)nav.classList.toggle('hj-map-hidden',news)}
  if(update){const u=new URL(location.href);if(news)u.searchParams.set('nezet','hirek');else u.searchParams.delete('nezet');u.hash='';history.replaceState(null,'',u)}
  if(news&&!loaded&&!busy)load();
}
sw.querySelectorAll('button').forEach((b,i)=>b.addEventListener('click',()=>view(i===1,true)));
if(!admin){const observer=new MutationObserver(()=>{if(sw.dataset.view==='news'&&$('filterStatus'))$('filterStatus').classList.add('hj-map-hidden')});observer.observe(document.querySelector('main'),{childList:true,subtree:true})}
function options(){
  for(const [select,values,label] of [[filter,[...new Set(items.map(n=>n.publishedAt?month(n.publishedAt):n.date.slice(0,7)))].sort().reverse(),'Minden hónap'],[category,[...new Set(items.map(n=>n.category).filter(Boolean))].sort(),'Minden téma']]){
    const old=select.value;select.replaceChildren(new Option(label,''));for(const v of values)select.add(new Option(v,v));select.value=values.includes(old)?old:'';
  }
}
function draw(){
  grid.replaceChildren();
  const q=search.value.trim().toLocaleLowerCase('hu');
  const filtered=items.filter(n=>(!filter.value||filter.value===(n.publishedAt?month(n.publishedAt):n.date.slice(0,7)))&&(!category.value||category.value===n.category)&&[n.name,n.summary,n.category,n.author,n.date].join(' ').toLocaleLowerCase('hu').includes(q));
  if(!filtered.length){grid.append(make('p','hj-news-empty',loadError?'A hírek most nem érhetők el.':q||filter.value||category.value?'Nincs találat.':'Még nincs önálló hír.'));return}
  for(const n of filtered){
    const c=make('article',admin?'hj-news-card':'hj-news-card hj-news-card-public'),b=make('div','hj-news-card-body');
    if(n.image){const img=make('img');img.src=image(n.image,admin);img.alt=n.imageAlt||n.name;img.loading='lazy';img.addEventListener('error',()=>img.remove());c.append(img)}
    const meta=make('div','hj-news-meta');
    if(n.category)meta.append(make('span','hj-news-category',n.category));
    meta.append(make('span',null,date(n)));
    if(admin)meta.append(make('span',null,n.published?(n.changed?'Élő · módosított piszkozat':'Közzétéve'):'Piszkozat'));
    if(admin&&n.published&&Number.isInteger(n.reads))meta.append(make('span',null,'Mért olvasások: '+n.reads.toLocaleString('hu-HU')));
    const title=make('h3');
    if(admin)title.textContent=n.name;
    else{
      const link=make('a','hj-news-card-link',n.name);
      link.href=path(n);
      title.append(link);
    }
    const byline=make('p','hj-byline','Szerző: ');
    if(admin)byline.append(n.author||'Hírjárat');
    else{
      const names=authorNames(n.author||'Hírjárat');
      for(const [index,name] of names.entries()){
        if(index)byline.append(', ');
        const matches=(n.authorProfiles||[]).filter(p=>p.name===name);
        const href=matches.length===1?'/szerkesztoseg?tag='+encodeURIComponent(matches[0].id):names.length===1&&name==='Hírjárat'?'/szerkesztoseg':'';
        if(href){const link=make('a',null,name);link.href=href;byline.append(link)}
        else byline.append(name);
      }
    }
    b.append(meta,title,byline,make('p','hj-excerpt',n.summary));
    if(admin){const row=make('div','hj-news-actions');row.append(button('Szerkesztés',()=>open(n)));const preview=make('a','btnlike','Olvasói szemmel');preview.href='/api/admin/individual-news/'+encodeURIComponent(n.id)+'/preview';preview.target='_blank';preview.rel='noopener noreferrer';row.append(preview);if(n.published){const a=make('a','btnlike','Élő hír');a.href=path(n);a.target='_blank';a.rel='noopener';row.append(a);const ig=make('a','btnlike','Instagram-kártya');ig.href='/api/admin/individual-news/'+encodeURIComponent(n.id)+'/instagram#instagram';ig.target='_blank';ig.rel='noopener';row.append(ig)}b.append(row)}
    else{
      const more=make('span','hj-more','Tovább olvasom →');
      more.setAttribute('aria-hidden','true');
      b.append(more);
    }
    c.append(b);grid.append(c);
  }
}
function authorNames(value){return value.split(',').map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean)}
function drawAuthors(){
 if(!admin)return;
 const root=$('hj-author-options'),note=$('hj-author-note'),f=$('hj-news-form').elements;root.replaceChildren();
 const choices=[...selectedAuthors,...team.filter(p=>p.role!=='moderator'&&!selectedAuthors.some(a=>a.id===p.id))];
 for(const a of choices){const label=make('label','hj-author-choice'),cb=make('input');cb.type='checkbox';cb.checked=selectedAuthors.some(p=>p.id===a.id);label.append(cb,make('span',null,a.name+(!team.some(p=>p.id===a.id&&p.name===a.name)?' (korábban kapcsolt)':'')));root.append(label);cb.addEventListener('change',()=>{
 const names=authorNames(f.author.value);
 if(cb.checked){if(selectedAuthors.length>=10){cb.checked=false;note.textContent='Legfeljebb 10 profil választható.';return}const next=names.includes(a.name)?names:[...names,a.name];if(next.join(', ').length>100){cb.checked=false;note.textContent='A szerzőmező legfeljebb 100 karakteres.';return}selectedAuthors.push({id:a.id,name:a.name});f.author.value=next.join(', ')}else{selectedAuthors=selectedAuthors.filter(p=>p.id!==a.id);if(!selectedAuthors.some(p=>p.name===a.name))f.author.value=names.filter(x=>x!==a.name).join(', ')}dirty=true;note.textContent='';drawAuthors();
 })}
 if(!choices.length)root.append(make('p','hint','Nincs választható nyilvános szerzői profil.'));
}
async function load(){
  status.textContent='Hírek betöltése…';busy=true;loadError=false;
  try{const data=await HJ.api(admin?'/api/admin/individual-news':'/api/individual-news');items=data.news;if(admin){try{team=(await HJ.api('/api/team')).team}catch{team=[]}}loaded=true;status.textContent='';options();draw()}
  catch(e){loadError=true;status.textContent=e.message;draw()}
  finally{busy=false}
}
search.addEventListener('input',draw);filter.addEventListener('change',draw);category.addEventListener('change',draw);
let predecessorRequest=0;
async function loadPredecessors(n){
 const request=++predecessorRequest,select=$('hj-news-form').elements.predecessor,status=$('hj-predecessor-status');
 const selected=n?.prev?JSON.stringify(n.prev):'';
 select.replaceChildren(new Option('Nincs kiválasztva',''));
 if(selected)select.add(new Option('Korábban kiválasztott előzmény',selected,true,true));
 status.textContent='Előzmények betöltése…';
 try{
   const news=await HJNewsEditor.catalog();
   if(request!==predecessorRequest)return;
   const value=select.value;
   select.replaceChildren(new Option('Nincs kiválasztva',''));
   for(const entry of news.filter(x=>x.station!=='egyedi-'+n?.id).sort((a,b)=>b.edition.localeCompare(a.edition)||a.title.localeCompare(b.title,'hu'))){
     select.add(new Option(entry.edition+' · '+entry.title,JSON.stringify({ed:entry.edition,sid:entry.station})));
   }
   if(value&&!Array.from(select.options).some(option=>option.value===value)){
     select.add(new Option('Korábban kiválasztott előzmény (jelenleg nem elérhető)',value));
   }
   select.value=value;
   status.textContent='';
 }catch{
   if(request===predecessorRequest)status.textContent='A közzétett hírek listája most nem érhető el.';
 }
}
function open(n){
 if(!admin||busy)return;
 if(dirty&&!confirm('Elveted a nem mentett módosításokat?'))return;
 const form=$('hj-news-form'),f=form.elements;
 editing=n||null;dirty=false;form.reset();form.hidden=false;
 $('hj-predecessor-panel').open=!!n?.prev;
 loadPredecessors(n);
 for(const k of ['name','source','date','category','author','imageAlt','imageCredit','imageCaption'])f[k].value=n?.[k]||'';
 if(!n){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Budapest',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());f.date.value=['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-')}
 selectedAuthors=(n?.authorProfiles||[]).map(a=>({...a}));$('hj-author-note').textContent='';drawAuthors();
 picture=n?.image||'';coverRights={...(n?.imageRights||{})};updateImage();blockEditor.open(n);$('hj-block-status').textContent='';
 $('hj-form-title').textContent=n?'Hír szerkesztése':'Új önálló hír';
 $('hj-unpublish').hidden=!n?.published;$('hj-delete').hidden=!n;status.textContent='';$('hj-save-status').textContent='';
 f.name.focus();f.name.setSelectionRange(0,0);f.name.scrollLeft=0;syncTitleScroll();requestAnimationFrame(syncTitleScroll);form.scrollIntoView({block:'start'});
}
function updateImage(){
 const preview=$('hj-image-preview');preview.hidden=!picture;if(picture)preview.src=image(picture,true);else preview.removeAttribute('src');$('hj-remove-image').hidden=!picture;
 const root=$('hj-cover-rights');root.hidden=!picture;root.replaceChildren();
 if(picture)root.append(window.HJImageRights.panel(coverRights,()=>$('hj-news-form').elements.imageCredit.value,()=>{dirty=true}));
}
function syncTitleScroll(){
 const title=$('hj-news-title'),track=$('hj-title-scroll'),range=$('hj-title-range');
 if(!title||!track||!range)return;
 const max=Math.max(0,title.scrollWidth-title.clientWidth);
 track.hidden=max<=2;range.max=String(max);range.value=String(Math.max(0,Math.min(max,title.scrollLeft)));
}
if(admin){
 const form=$('hj-news-form'),f=form.elements;
 const saveStatus=make('p','hj-news-status');
 saveStatus.id='hj-save-status';
 saveStatus.setAttribute('role','status');
 form.querySelector('button[value="publish"]').closest('.hj-news-actions').before(saveStatus);
 form.addEventListener('invalid',()=>{
   if(!f.name.validity.valid)saveStatus.textContent='Ellenőrizd a cikk címét.';
   else if(!f.date.validity.valid)saveStatus.textContent='Adj meg érvényes eseménydátumot.';
   else saveStatus.textContent='Ellenőrizd a megjelölt mezőt.';
 },true);
 const title=$('hj-news-title'),titleRange=$('hj-title-range');
 function normalizeTitle(){
   const value=title.value.replace(/[\r\n]+/g,' ');
   if(value!==title.value){
     const old=title.value,pos=title.selectionStart,end=title.selectionEnd;
     title.value=value;title.setSelectionRange(old.slice(0,pos).replace(/[\r\n]+/g,' ').length,old.slice(0,end).replace(/[\r\n]+/g,' ').length);
   }
   syncTitleScroll();requestAnimationFrame(syncTitleScroll);
 }
 title.addEventListener('input',e=>{if(!e.isComposing)normalizeTitle()});
 title.addEventListener('compositionend',normalizeTitle);
 title.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing)e.preventDefault()});
 title.addEventListener('scroll',syncTitleScroll,{passive:true});
 titleRange.addEventListener('input',()=>{title.scrollLeft=Number(titleRange.value)});
 if(typeof ResizeObserver==='function')new ResizeObserver(syncTitleScroll).observe(title);
 else window.addEventListener('resize',syncTitleScroll);
 if(document.fonts?.ready)document.fonts.ready.then(syncTitleScroll);
 form.addEventListener('input',e=>{if(e.target!==titleRange)dirty=true});
 $('hj-new-news').addEventListener('click',()=>open(null));
 $('hj-cancel').addEventListener('click',()=>{if(busy)return;if(dirty&&!confirm('Elveted a módosításokat?'))return;dirty=false;editing=null;form.hidden=true});
 $('hj-remove-image').addEventListener('click',()=>{picture='';coverRights={};dirty=true;updateImage()});
 f.imageCredit.addEventListener('input',()=>$('hj-cover-rights').firstElementChild?.invalidate());
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
 async function jpeg(file){
   if(!file.type.startsWith('image/')||file.size>20000000)throw new Error('Legfeljebb 20 MB-os képet válassz.');
   const url=URL.createObjectURL(file);
   try{const im=new Image();im.src=url;await im.decode();const scale=Math.min(1,1600/Math.max(im.width,im.height));const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(im.width*scale));cv.height=Math.max(1,Math.round(im.height*scale));const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(im,0,0,cv.width,cv.height);
   for(const quality of [.84,.65,.45]){const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',quality));if(blob&&blob.size<=1500000)return blob}throw new Error('A képet nem sikerült elég kicsire tömöríteni.')
   }finally{URL.revokeObjectURL(url)}
 }
 function disable(v){busy=v;form.querySelectorAll('button,input,textarea,select').forEach(e=>e.disabled=v);$('hj-new-news').disabled=v;blockEditor?.lock(v)}
 async function upload(file){
   if(busy)throw Error('Egy másik feltöltés folyamatban van.');
   disable(true);status.textContent='Kép feltöltése…';
   try{const blob=await jpeg(file);const res=await fetch('/api/admin/editor/images',{method:'POST',headers:{'content-type':'image/jpeg'},body:blob});const data=await res.json();if(!res.ok)throw new Error(data.error||'A feltöltés sikertelen.');status.textContent='Kép feltöltve. Mentéskor kerül a hírhez.';return data.id}
   finally{disable(false)}
 }
 blockEditor=window.HJArticleBlocks({upload:async file=>{
   $('hj-block-status').textContent='Kép feltöltése…';
   const id=await upload(file);$('hj-block-status').textContent='Kép feltöltve.';return id;
 },change:()=>{dirty=true},status:t=>{status.textContent=t;$('hj-block-status').textContent=t}});
 f.photo.addEventListener('change',async()=>{
   const file=f.photo.files[0];if(!file||busy)return;
   try{const id=await upload(file);if(id!==picture){coverRights={};f.imageCredit.value='';f.imageAlt.value='';f.imageCaption.value=''}picture=id;dirty=true;updateImage()}
   catch(e){status.textContent=e.message}finally{f.photo.value=''}
 });
 async function save(action){
   if(busy)return;
   if(action==='unpublish'&&!confirm('Elrejted ezt a hírt a nyilvános oldalról?'))return;
   if(!form.reportValidity())return;
   saveStatus.textContent='';
   const data={};for(const k of ['name','source','date','category','author','imageAlt','imageCredit','imageCaption'])data[k]=f[k].value;
   if(f.predecessor.value)data.prev=JSON.parse(f.predecessor.value);
   data.authorProfiles=selectedAuthors.filter(a=>authorNames(data.author).includes(a.name));
   data.name=data.name.replace(/[\r\n]+/g,' ');
   try{data.blocks=blockEditor.data()}catch(e){saveStatus.textContent=e.message;return}
   data.image=picture;if(picture)data.imageRights=coverRights;
   if(action==='publish'){
     if(!data.source.trim()){
       saveStatus.textContent='A közzétételhez töltsd ki a Forrás / hivatkozás mezőt.';
       return;
     }
     const missing=[];
     const addRightsIssues=(label,rights,credit)=>{const errors=window.HJImageRights.issues(rights,credit);if(errors.length)missing.push(label+': '+errors.join(' '))};
     if(picture)addRightsIssues('Borítókép',coverRights,data.imageCredit);
     data.blocks.forEach((b,i)=>{
       if(b.type==='image')addRightsIssues((i+1)+'. blokk képe',b.rights,b.credit);
       if(b.type==='gallery')b.images.forEach((p,j)=>addRightsIssues((i+1)+'. blokk / '+(j+1)+'. kép',p.rights,p.credit));
     });
     if(missing.length){const msg='Ellenőrizd a képfelhasználási adatokat: '+missing.join(', ')+'.';saveStatus.textContent=msg;const incomplete=form.querySelectorAll('.hj-rights summary[data-complete="false"]');incomplete.forEach(x=>x.parentElement.open=true);incomplete[0]?.scrollIntoView({block:'center'});return}
   }
   disable(true);
   status.textContent='';
   saveStatus.textContent=action==='publish'?'Közzététel folyamatban…':'Mentés folyamatban…';
   try{const response=await HJ.api('/api/admin/individual-news'+(editing?'/'+editing.id:''),{method:editing?'PUT':'POST',body:{data,action,revision:editing?.revision}});
     items=items.filter(n=>n.id!==response.news.id);items.unshift(response.news);editing=response.news;dirty=false;form.hidden=true;HJNewsEditor.refreshCatalog();options();draw();
     status.textContent=action==='publish'?'A hír közzétéve.':action==='unpublish'?'A hír elrejtve.':'Piszkozat elmentve.';
   }catch(e){saveStatus.textContent=e.message||'A mentés sikertelen.'}finally{disable(false)}
 }
 form.addEventListener('submit',e=>{e.preventDefault();save(e.submitter?.value==='publish'?'publish':'draft')});
 $('hj-unpublish').addEventListener('click',()=>save('unpublish'));
 $('hj-delete').addEventListener('click',async()=>{
   if(!editing||busy||!confirm('Végleg törlöd ezt a hírt? A térképre korábban átvett másolata megmarad.'))return;disable(true);
   try{await HJ.api('/api/admin/individual-news/'+editing.id,{method:'DELETE',body:{revision:editing.revision}});items=items.filter(n=>n.id!==editing.id);editing=null;dirty=false;form.hidden=true;HJNewsEditor.refreshCatalog();options();draw();status.textContent='Hír törölve.'}
   catch(e){status.textContent=e.message}finally{disable(false)}
 });
}
view(new URLSearchParams(location.search).get('nezet')==='hirek',false);
})();
