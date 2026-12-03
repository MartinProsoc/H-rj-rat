(function(){
'use strict';
const $=id=>document.getElementById(id),el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
const root='/api/admin/privacy-incidents';
let images=[],incidents=[],editing=null;
const date=ms=>new Date(ms).toLocaleString('hu-HU',{timeZone:'Europe/Budapest'});
const licenses={own:'Saját kép',permission:'Írásbeli engedély',cc0:'CC0',pd:'Közkincs',ccby:'CC BY',ccbysa:'CC BY-SA',other:'Egyéb'};
function renderImages(){
 const q=$('imageSearch').value.toLocaleLowerCase('hu'),filter=$('imageFilter').value;
 const list=images.filter(i=>(!filter||(filter==='ready')===i.ready)&&[i.title,i.credit,i.rights.holder,i.rights.proof].join(' ').toLocaleLowerCase('hu').includes(q));
 $('imageState').textContent=images.length+' képhasználat · '+images.filter(i=>!i.ready).length+' ellenőrizendő · '+list.length+' találat';
 $('imageList').replaceChildren();
 for(const i of list){
  const li=el('li');li.className='card';
  li.append(el('h3',i.title),el('p',(i.state==='live'?'Éles':'Munkapéldány')+' · '+i.position+' · '+(i.ready?'Nyilatkozat teljes':'Ellenőrizendő')));
  const photo=el('img');photo.src='/api/admin/editor/images/'+encodeURIComponent(i.image);photo.alt='';photo.loading='lazy';photo.width=160;li.append(photo);
  for(const [label,value] of [['Forrásmegjelölés',i.credit],['Jogosult',i.rights.holder],['Jogosultság',licenses[i.rights.license]],['Módosítások',i.rights.changes],['Belső igazolás',i.rights.proof],['Eredeti kép',i.rights.sourceUrl],['Licenc',i.rights.licenseUrl]])li.append(el('p',label+': '+(value||'Nincs megadva')));
  if(i.rights.proofFile){const p=el('a','Igazoló dokumentum letöltése');p.href='/api/admin/individual-news/proof/'+encodeURIComponent(i.rights.proofFile);li.append(p,el('p',' '));}
  const a=el('a','Megnyitás a hírszerkesztőben');a.href='/szerkeszto.html';li.append(a);$('imageList').append(li);
 }
}
function loadProofs(){
 const endpoint='/api/admin/individual-news/proof';
 HJ.api(endpoint).then(d=>{
  $('proofList').replaceChildren();$('proofState').textContent=d.proofs.length+' tárolt igazolás';
  for(const p of d.proofs){
   const li=el('li');li.className='card';li.append(el('h3',p.filename),el('p',Math.ceil(p.size/1024)+' KiB · '+date(p.created_at)+' · '+(p.used?'Hivatkozott':'Nincs mentett hivatkozás')));
   const a=el('a','Letöltés');a.href=endpoint+'/'+encodeURIComponent(p.id);li.append(a);
   if(!p.used){const b=el('button','Nem használt igazolás törlése');b.type='button';b.className='btn ghost';b.onclick=async()=>{if(!confirm('Végleg törlöd a fájlt? Előbb mentsd a nyitott szerkesztőben a hivatkozásokat.'))return;try{await HJ.api(endpoint+'/'+p.id,{method:'DELETE'});loadProofs()}catch(e){$('proofState').textContent=e.message}};li.append(b)}
   $('proofList').append(li);
  }
 },e=>{$('proofState').textContent=e.message});
}
function loadImages(){loadProofs(); $('imageState').textContent='Betöltés…';HJ.api('/api/admin/individual-news/rights').then(d=>{images=d.images;renderImages()},e=>{$('imageState').textContent=e.message});}
$('imageReload').onclick=loadImages;$('imageFilter').onchange=renderImages;$('imageSearch').oninput=renderImages;
const form=$('incidentForm');
const keys=['title','facts','affected','effects','measures','risk','authority','authorityNote','people','peopleNote','personCount','recordCount','contact','delayReason'];
function local(ms){const d=new Date(ms);return new Date(ms-d.getTimezoneOffset()*60000).toISOString().slice(0,16)}
function open(i){editing=i;form.reset();for(const k of keys)if(i)form.elements[k].value=i[k]||'';form.elements.aware.value=local(i?.aware||Date.now());form.elements.closed.checked=!!i?.closed;form.elements.partial.checked=!!i?.partial;form.hidden=false;$('incidentTitle').textContent=i?'Incidens módosítása':'Új incidens';form.scrollIntoView({block:'start'});}
$('incidentNew').onclick=()=>open(null);$('incidentCancel').onclick=()=>{form.hidden=true;editing=null};
const riskNames={unknown:'Vizsgálat alatt',none:'Valószínűsíthetően nincs kockázat',risk:'Kockázat',high:'Magas kockázat'};
function renderIncidents(){
 $('incidentList').replaceChildren();$('incidentState').textContent=incidents.length+' incidens · '+incidents.filter(i=>!i.closed).length+' nyitott';
 for(const i of incidents){
  const li=el('li');li.className='card';li.append(el('h3',i.title),el('p',(i.closed?'Lezárt':'Nyitott')+' · '+riskNames[i.risk]),el('p','Tudomásszerzés: '+date(i.aware)));
  const due=i.aware+72*3600000;
  if(i.authority==='pending'&&i.risk!=='none')li.append(el('p','72 órás viszonyítási időpont: '+date(due)+(Date.now()>=due?' – eltelt, ellenőrizd a bejelentési kötelezettséget!':' – ne várj a határidő végéig.')));
  li.append(el('p',i.facts));
  const edit=el('button','Megnyitás / módosítás');edit.type='button';edit.className='btn ghost';edit.onclick=()=>open(i);
  const hist=el('button','Módosítási előzmények');hist.type='button';hist.className='btn ghost';hist.onclick=()=>history(i);
  const report=el('a','NAIH-bejelentés tervezete (.txt)');report.className='btn ghost';report.href=root+'/'+encodeURIComponent(i.id)+'/report';report.onclick=e=>{if(!confirm('A tervezet bizalmas, és csak a legutóbb mentett adatokat tartalmazza. A letöltés nem minősül hivatalos bejelentésnek. Folytatod?'))e.preventDefault()};
  li.append(edit,hist,report);$('incidentList').append(li);
 }
}
function loadIncidents(){HJ.api(root).then(d=>{incidents=d.incidents;renderIncidents()},e=>{$('incidentState').textContent=e.message})}
$('incidentReload').onclick=loadIncidents;
function history(i){HJ.api(root+'/'+i.id+'/history').then(d=>{const box=$('incidentHistory');box.hidden=false;box.replaceChildren(el('h3','Előzmények: '+i.title));for(const r of d.history){const details=el('details');details.append(el('summary',date(r.recordedAt)),el('pre',JSON.stringify(r,null,2)));box.append(details)}box.scrollIntoView()},e=>{$('incidentState').textContent=e.message})}
form.onsubmit=async ev=>{ev.preventDefault();const data={};for(const k of keys)data[k]=form.elements[k].value;data.aware=editing&&form.elements.aware.value===local(editing.aware)?editing.aware:+new Date(form.elements.aware.value);data.closed=form.elements.closed.checked;data.partial=form.elements.partial.checked;const b=form.querySelector('button[type=submit]');b.disabled=true;try{await HJ.api(root+(editing?'/'+editing.id:''),{method:editing?'PUT':'POST',body:{data,revision:editing?.revision}});form.hidden=true;editing=null;loadIncidents()}catch(e){$('incidentState').textContent=e.message;alert(e.message)}finally{b.disabled=false}};
$('incidentExport').onclick=async()=>{if(!confirm('A letöltés belső adatokat tartalmazhat. Védett helyen tárold.'))return;try{const d=await HJ.api(root);const records=await Promise.all(d.incidents.map(async i=>({...i,history:(await HJ.api(root+'/'+i.id+'/history')).history})));const url=URL.createObjectURL(new Blob([JSON.stringify({exportedAt:new Date().toISOString(),incidents:records},null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='hirjarat-incidensek.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e){$('incidentState').textContent=e.message}};
HJ.me().then(u=>{if(!u||(!u.canEdit&&!u.admin)){$('accessState').textContent='Ehhez munkatársi jogosultság szükséges.';return}$('accessState').textContent='Belső munkatársi felület.';if(u.canEdit||u.admin){$('imageSection').hidden=false;loadImages()}if(u.admin){$('incidentSection').hidden=false;loadIncidents()}});
})();
