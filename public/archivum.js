// Archívum: az összes közzétett hónap (a törölteket a szerver már nem adja vissza), és keresés a hírek között.
(function(){
'use strict';
var $=function(id){return document.getElementById(id)};
var M=window.HJMap,h=M.h,real=M.real,codeChip=M.codeChip;
var list=$('archive'),eds=[],individual=[];

var visible=function(e){return (e.stations||[]).filter(function(s){return !s.draft&&String(s.name||'').trim()})};
var day=function(s){var m=String(s.date||'').match(/(\d+)\.?\s*$/);return m?+m[1]:99};
var oneLine=function(t){return String(t||'').replace(/\n/g,' ')};
var norm=function(t){return String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')};
var label=function(e){return (e.year?e.year+'. ':'')+String(e.month||'').toLowerCase()};

function card(id,e,stations,all){
  var li=h('li','card arch');
  var a=h('a','archlink');a.href='/?ho='+encodeURIComponent(id);
  a.appendChild(h('p','date',label(e)));
  a.appendChild(h('h3',null,real(e.title)||(e.month+' vonalai')));
  li.appendChild(a);
  var used=(e.lines||[]).filter(function(l){return stations.some(function(s){return l.stops.indexOf(s.id)>=0})});
  if(used.length){var ls=h('div','lines');used.forEach(function(l){var c=codeChip(l);c.title=l.name;ls.appendChild(c)});li.appendChild(ls)}
  var ul=h('ul','archstops');
  var shown=all?stations:stations.slice(0,5);
  shown.forEach(function(s){
    var si=h('li');var sa=h('a',null,oneLine(s.name));sa.href='/?ho='+encodeURIComponent(id)+'#m-'+encodeURIComponent(s.id);
    if(s.date)si.appendChild(h('span','hint',s.date+' '));
    si.appendChild(sa);if(real(s.summary)&&s.id!=null&&String(s.id)&&String(s.id)!=='.'&&String(s.id)!=='..'){var detail=h('a','more','önálló oldal');detail.href='/hirek/'+encodeURIComponent(id)+'/'+encodeURIComponent(s.id);si.appendChild(document.createTextNode(' ('));si.appendChild(detail);si.appendChild(document.createTextNode(')'))}ul.appendChild(si);
  });
  li.appendChild(ul);
  if(shown.length<stations.length){var more=h('a','more','Mind a '+stations.length+' megálló');more.href=a.href;li.appendChild(more)}
  return li;
}

function show(){
  var q=norm($('q').value.trim()),hits=0;
  list.innerHTML='';
  eds.forEach(function(x){
    var st=x.stations;
    if(q)st=st.filter(function(s){return norm([s.name,s.summary,s.source].join(' ')).indexOf(q)>=0});
    if(!st.length)return;
    hits+=st.length;
    list.appendChild(card(x.id,x.ed,st,!!q));
  });
  var filtered=individual.filter(function(n){return !q||norm([n.name,n.summary,n.source,n.category].join(' ')).indexOf(q)>=0});
  var grouped={};filtered.forEach(function(n){var parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Budapest',year:'numeric',month:'2-digit'}).formatToParts(new Date(n.publishedAt));var key=parts.find(function(p){return p.type==='year'}).value+'-'+parts.find(function(p){return p.type==='month'}).value;(grouped[key]||(grouped[key]=[])).push(n)});
  Object.keys(grouped).sort().reverse().forEach(function(key){var li=h('li','card arch'),title=h('h3',null,key+' · Egyedi hírek'),ul=h('ul','archstops');li.appendChild(title);grouped[key].forEach(function(n){var item=h('li'),a=h('a',null,n.name);a.href='/hirek/'+n.month+'/egyedi-'+n.id;item.appendChild(a);ul.appendChild(item)});li.appendChild(ul);list.appendChild(li)});hits+=filtered.length;
  $('qInfo').hidden=!q;
  $('qInfo').textContent=hits?hits+' találat':'';
  if(!list.children.length)list.appendChild(h('li','empty',q?'Nincs ilyen hír az archívumban.':'Még nincs kint térkép. Nézz vissza hamarosan!'));
}

var load=function(u){return fetch(u,{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json()})};
load('/api/terkep').catch(function(){return load('/adatok/terkep.json')}).then(function(data){
  var all=data.editions||{};
  eds=Object.keys(all).sort().reverse().map(function(id){
    var st=visible(all[id]).sort(function(a,b){return day(a)-day(b)});
    return {id:id,ed:all[id],stations:st};
  }).filter(function(x){return x.stations.length});
  show();
  load('/api/individual-news').then(function(d){individual=d.news||[];show()}).catch(function(){});
  $('q').addEventListener('input',show);
}).catch(function(){list.innerHTML='';list.appendChild(h('li','empty','Az archívumot most nem sikerült betölteni. Próbáld újra később.'))});
$('year').textContent=new Date().getFullYear();
})();
