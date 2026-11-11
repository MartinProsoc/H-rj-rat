// A tájékoztatók szövegéből képzett verziót csak az értesítés bezárásakor jegyezzük meg.
(function(){
'use strict';
var documents=[
  {path:'/adatvedelem.html',title:'Adatkezelési tájékoztató'},
  {path:'/feltetelek.html',title:'Felhasználási feltételek'}
];
if(documents.some(function(d){return location.pathname===d.path||location.pathname===d.path.replace('.html','')}))return;
var key='hj-policy-seen-v1';
function fingerprint(html){
  var main=new DOMParser().parseFromString(html,'text/html').querySelector('main');
  if(!main)throw new Error('Hiányzó tájékoztató');
  var text=main.textContent.replace(/\s+/g,' ').trim();
  if(!text)throw new Error('Üres tájékoztató');
  return crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)).then(function(bytes){
    return Array.from(new Uint8Array(bytes)).map(function(b){return b.toString(16).padStart(2,'0')}).join('');
  });
}
function show(current){
  var seen={};try{seen=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch(e){}
  if(typeof seen!=='object'||Array.isArray(seen))seen={};
  var changed=current.filter(function(d){return seen[d.path]!==d.version});
  if(!changed.length)return;
  var previous=document.activeElement;
  var dialog=document.createElement('dialog');dialog.className='policy-notice';
  dialog.setAttribute('aria-labelledby','policy-title');dialog.setAttribute('aria-describedby','policy-description');
  var title=document.createElement('h2');title.id='policy-title';
  title.textContent=changed.some(function(d){return seen[d.path]})?'Változtak a tájékoztatóink':'Adatvédelem és felhasználási feltételek';
  var description=document.createElement('p');description.id='policy-description';
  description.textContent='Kérjük, ismerd meg az aktuális tájékoztatókat. Bezárás után ebben a böngészőben csak újabb változáskor jelezzük őket.';
  var list=document.createElement('ul');
  changed.forEach(function(d){
    var item=document.createElement('li'),a=document.createElement('a');
    a.href=d.path;a.target='_blank';a.rel='noopener';a.textContent=d.title+' (új lapon)';
    item.appendChild(a);
    var before='';try{before=localStorage.getItem(key+'-text-'+d.path)||''}catch(e){}
    if(seen[d.path]&&before&&d.text){
      var heading=document.createElement('p');heading.textContent='Mi változott?';item.appendChild(heading);
      var excerpts=changeExcerpts(before,d.text);
      excerpts.forEach(function(text){var p=document.createElement('p');p.textContent=text;item.appendChild(p)});
    }
    list.appendChild(item);
  });
  var button=document.createElement('button');button.type='button';button.textContent='Rendben, bezárom';button.autofocus=true;
  button.addEventListener('click',function(){dialog.close()});
  dialog.addEventListener('close',function(){
    current.forEach(function(d){seen[d.path]=d.version});
    current.forEach(function(d){try{if(d.text)localStorage.setItem(key+'-text-'+d.path,d.text)}catch(e){}});
    try{localStorage.setItem(key,JSON.stringify(seen))}catch(e){}
    dialog.remove();if(previous&&previous.isConnected)previous.focus();
  });
  dialog.append(title,description,list,button);document.body.appendChild(dialog);dialog.showModal();
}
// Szó szerinti részletek az új szövegből, nem automatikusan megfogalmazott jogi összefoglaló.
function changeExcerpts(before,after){
  var added=after.split(/(?<=[.!?])\s+/).filter(function(s){return s.length>15&&before.indexOf(s)<0});
  return added.length?added.slice(0,3).map(function(s){return s.length>240?s.slice(0,240)+'…':s}):['Szövegrész törlődött vagy átrendeződött. A teljes változat a fenti hivatkozáson olvasható.'];
}
Promise.all(documents.map(function(d){
  return fetch(d.path,{cache:'no-cache',credentials:'omit'}).then(function(r){
    if(!r.ok)throw new Error('Nem elérhető tájékoztató');return r.text();
  }).then(function(html){return fingerprint(html).then(function(version){
    var main=new DOMParser().parseFromString(html,'text/html').querySelector('main');
    return {path:d.path,title:d.title,version:version,text:main.textContent.replace(/\s+/g,' ').trim()};
  })});
})).then(show).catch(function(){ /* Hálózati hiba esetén a lábléc hivatkozásai továbbra is elérhetők. */ });
})();
