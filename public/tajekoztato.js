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
    item.appendChild(a);list.appendChild(item);
  });
  var button=document.createElement('button');button.type='button';button.textContent='Rendben, bezárom';button.autofocus=true;
  button.addEventListener('click',function(){dialog.close()});
  dialog.addEventListener('close',function(){
    current.forEach(function(d){seen[d.path]=d.version});
    try{localStorage.setItem(key,JSON.stringify(seen))}catch(e){}
    dialog.remove();if(previous&&previous.isConnected)previous.focus();
  });
  dialog.append(title,description,list,button);document.body.appendChild(dialog);dialog.showModal();
}
Promise.all(documents.map(function(d){
  return fetch(d.path,{cache:'no-cache',credentials:'omit'}).then(function(r){
    if(!r.ok)throw new Error('Nem elérhető tájékoztató');return r.text();
  }).then(fingerprint).then(function(version){return {path:d.path,title:d.title,version:version}});
})).then(show).catch(function(){ /* Hálózati hiba esetén a lábléc hivatkozásai továbbra is elérhetők. */ });
})();
