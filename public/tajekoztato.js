// A tájékoztatók szövegéből képzett verziót csak az értesítés bezárásakor jegyezzük meg.
(function(){
'use strict';
var documents=[
  {path:'/adatvedelem.html',title:'Adatkezelési tájékoztató',summary:'/adatok/adatvedelem-valtozas.json'},
  {path:'/feltetelek.html',title:'Felhasználási feltételek',summary:'/adatok/feltetelek-valtozas.json'}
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
    if(d.items.length){
      var heading=document.createElement('p');heading.textContent='Mi változott?';item.appendChild(heading);
      var changes=document.createElement('ul');
      d.items.forEach(function(text){var li=document.createElement('li');li.textContent=text;changes.appendChild(li)});
      item.appendChild(changes);
    }
    list.appendChild(item);
  });
  var button=document.createElement('button');button.type='button';button.textContent='Rendben, bezárom';button.autofocus=true;
  button.addEventListener('click',function(){dialog.close()});
  dialog.addEventListener('close',function(){
    current.forEach(function(d){seen[d.path]=d.version});
    current.forEach(function(d){try{localStorage.removeItem(key+'-text-'+d.path)}catch(e){}});
    try{localStorage.setItem(key,JSON.stringify(seen))}catch(e){}
    dialog.remove();if(previous&&previous.isConnected)previous.focus();
  });
  dialog.append(title,description,list,button);document.body.appendChild(dialog);dialog.showModal();
}
// Csak a kézzel megírt, pontosan ehhez a dokumentumszöveghez tartozó összefoglaló látszik.
function summaryItems(change,version){
  if(!change||change.dokumentumLenyomat!==version||!Array.isArray(change.valtozasok))return [];
  return change.valtozasok.filter(function(text){return typeof text==='string'&&text.trim()}).map(function(text){return text.trim()});
}
function loadSummary(path,version){
  return fetch(path,{cache:'no-cache',credentials:'omit'}).then(function(r){
    if(!r.ok)throw new Error('Nincs összefoglaló');return r.json();
  }).then(function(change){return summaryItems(change,version)},function(){return []});
}
Promise.all(documents.map(function(d){
  return fetch(d.path,{cache:'no-cache',credentials:'omit'}).then(function(r){
    if(!r.ok)throw new Error('Nem elérhető tájékoztató');return r.text();
  }).then(function(html){return fingerprint(html).then(function(version){
    return loadSummary(d.summary,version).then(function(items){return {path:d.path,title:d.title,version:version,items:items}});
  })});
})).then(show).catch(function(){ /* Hálózati hiba esetén a lábléc hivatkozásai továbbra is elérhetők. */ });
})();
