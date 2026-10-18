// Térképszerkesztő: hónapok létrehozása, megállók egyenként, automatikus elrendezés, közzététel.
(function(){
'use strict';
var $=function(id){return document.getElementById(id)};
var M=window.HJMap,h=M.h;
var MONTHS=['Január','Február','Március','Április','Május','Június','Július','Augusztus','Szeptember','Október','November','December'];
var ABBR=['Jan.','Febr.','Márc.','Ápr.','Máj.','Jún.','Júl.','Aug.','Szept.','Okt.','Nov.','Dec.'];
var LINES=[
  {id:'l1',code:'H1',name:'Politika',color:'#E41F18',dashed:false},
  {id:'l2',code:'H2',name:'Gazdaság',color:'#005CA5',dashed:false},
  {id:'l3',code:'H3',name:'Tudomány',color:'#3F9C2C',dashed:false},
  {id:'l4',code:'H4',name:'Kultúra',color:'#EDB800',dashed:false}
];
var maps={},state={},cur=null,editing=null;

function say(t){$('notice').textContent=t;$('notice').hidden=!t}
function monthIndex(ed){var i=MONTHS.indexOf(ed.month);return i>=0?i:(+String(ed.id).slice(5)-1)}
function dayOf(s){if(s.day)return +s.day;var m=String(s.date||'').match(/(\d+)\.?\s*$/);return m?+m[1]:99}
function linesOf(ed,s){return ed.lines.filter(function(l){return l.stops.indexOf(s.id)>=0})}

// Automatikus elrendezés: a vonalak oszlopok, a megállók időrendben fentről lefelé, így a feliratok nem érnek egymásba.
function autoLayout(ed){
  var list=ed.stations.slice().sort(function(a,b){return dayOf(a)-dayOf(b)});
  var used=ed.lines.filter(function(l){return list.some(function(s){return l.stops.indexOf(s.id)>=0})});
  // Az oszlopok középen vannak, hogy a feliratok mindkét oldalon elférjenek.
  var col={};used.forEach(function(l,i){col[l.id]=used.length>1?290+i*(500/(used.length-1)):540});
  var step=list.length>1?Math.min(115,1100/(list.length-1)):0;
  list.forEach(function(s,i){
    var ls=linesOf(ed,s),xs=ls.map(function(l){return col[l.id]});
    s.x=Math.round(xs.length?xs.reduce(function(a,b){return a+b},0)/xs.length:540);
    s.y=Math.round(140+i*step);
    s.bend='auto';
  });
  ed.lines.forEach(function(l){
    l.stops=list.filter(function(s){return l.stops.indexOf(s.id)>=0}).map(function(s){return s.id});
    delete l.wps;
  });
  placeLabels(ed);
  ed.autoLayout=true;
}

// Minden felirathoz azt az oldalt választjuk, ahol a legkevesebb vonalat, megállót és másik feliratot takarja.
function labelBox(s,side,r){
  var lines=M.splitName(s.name),wd=Math.max(String(s.date||'').length*13,Math.max.apply(null,lines.map(function(t){return t.length*15}))),
      ht=(s.date?24:0)+lines.length*32,g=10,x,top;
  switch(side){
    case 'n':x=s.x-wd/2;top=s.y-r-g-ht;break;
    case 's':x=s.x-wd/2;top=s.y+r+g;break;
    case 'w':x=s.x-r-12-wd;top=s.y-ht/2;break;
    case 'ne':x=s.x+12;top=s.y-r-g-ht;break;
    case 'nw':x=s.x-12-wd;top=s.y-r-g-ht;break;
    case 'se':x=s.x+12;top=s.y+r+g;break;
    case 'sw':x=s.x-12-wd;top=s.y+r+g;break;
    default:x=s.x+r+12;top=s.y-ht/2;
  }
  return {x:x-4,y:top-4,w:wd+8,h:ht+8};
}
function placeLabels(ed){
  var st={};ed.stations.forEach(function(s){if(!s.draft)st[s.id]=s});
  var pts=[];
  ed.lines.forEach(function(l){var p=M.linePoints(st,l);for(var i=1;i<p.length;i++)for(var k=0;k<=10;k++)pts.push({x:p[i-1].x+(p[i].x-p[i-1].x)*k/10,y:p[i-1].y+(p[i].y-p[i-1].y)*k/10})});
  Object.keys(st).forEach(function(id){pts.push({x:st[id].x,y:st[id].y})});
  var placed=[],inside=function(b,p){return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h};
  var overlap=function(a,b){return a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h};
  Object.keys(st).map(function(id){return st[id]}).sort(function(a,b){return a.y-b.y}).forEach(function(s){
    var r=ed.lines.filter(function(l){return l.stops.indexOf(s.id)>=0}).length>1?20:12;
    var best=null,score=1e9;
    ['e','w','ne','se','nw','sw','n','s'].forEach(function(side,i){
      var b=labelBox(s,side,r),sc=i*.1;
      pts.forEach(function(p){if(inside(b,p))sc+=1});
      placed.forEach(function(q){if(overlap(b,q))sc+=20});
      if(b.x<10||b.x+b.w>1070)sc+=50;
      if(sc<score){score=sc;best={side:side,box:b}}
    });
    s.side=best.side;placed.push(best.box);
  });
}

function save(extra){
  var ed=maps[cur];$('saveState').textContent='Mentés…';
  var body={data:ed};if(extra)for(var k in extra)body[k]=extra[k];
  // A tárolóból jövő, már látható hónap szerkesztés után is maradjon látható.
  if(!(state[cur]||{}).stored&&!('published' in body))body.published=true;
  return HJ.api('/api/admin/editions/'+cur,{method:'PUT',body:body}).then(function(){
    state[cur]=state[cur]||{};state[cur].published=body.published===undefined?!!state[cur].published:body.published;state[cur].stored=true;
    $('saveState').textContent='Elmentve.';showStatus();fillSelect();
  },function(e){$('saveState').textContent='Nem sikerült menteni: '+e.message});
}

function fillSelect(){
  var sel=$('edSel'),ids=Object.keys(maps).sort().reverse();sel.innerHTML='';
  ids.forEach(function(id){
    var e=maps[id],st=state[id]||{};
    var o=h('option',null,e.year+'. '+String(e.month||'').toLowerCase()+' · '+(st.published?'közzétéve':st.stored?'piszkozat':'a tárolóból'));
    o.value=id;sel.appendChild(o);
  });
  if(cur)sel.value=cur;
}

function showStatus(){
  var st=state[cur]||{},pub=!!st.published,fromRepo=!st.stored;
  $('stState').textContent=fromRepo?'Ez a hónap a tárolóból (adatok/terkep.json) látszik az oldalon. Ha itt módosítod, innentől a szerkesztőből megy.':
    pub?'Közzétéve: látszik az oldalon.':'Piszkozat: még nem látszik az oldalon.';
  $('pubBtn').textContent=fromRepo?'Elrejtés az oldalról':pub?'Visszavonás (elrejtés)':'Közzététel';
  $('viewLink').href='/?ho='+encodeURIComponent(cur);
  $('delEdBtn').hidden=fromRepo;
}

function render(){
  var ed=maps[cur];
  $('edit').hidden=false;
  $('fTitle').value=ed.title||'';$('fSub').value=ed.subtitle||'';$('fBadge').value=ed.badge||'';
  showStatus();$('saveState').textContent='';
  M.drawMap(ed,$('map'));
  var lg=$('legend');lg.innerHTML='';
  ed.lines.forEach(function(l){var li=h('li');li.appendChild(M.codeChip(l));li.appendChild(document.createTextNode(l.name||''));lg.appendChild(li)});
  $('layoutHint').textContent=ed.autoLayout?'A térkép elrendezése automatikus.':'Ez a térkép saját elrendezéssel jött a Hírjárat-szerkesztőből. Ha itt adsz hozzá vagy módosítasz megállót, automatikus elrendezésre vált.';
  var list=ed.stations.slice().sort(function(a,b){return dayOf(a)-dayOf(b)});
  $('stCount').textContent='Megállók ('+list.length+')';
  var ul=$('stList');ul.innerHTML='';
  list.forEach(function(s){
    var li=h('li');
    linesOf(ed,s).forEach(function(l){li.appendChild(M.codeChip(l))});
    var t=h('span','t',(s.date?s.date+' · ':'')+String(s.name||'').replace(/\n/g,' '));
    var extra=[];if(s.breaking)extra.push('rendkívüli');if(s.draft)extra.push('piszkozat');if(!M.real(s.summary))extra.push('nincs leírás');if(!M.real(s.source))extra.push('nincs forrás');
    if(extra.length)t.appendChild(h('small',null,extra.join(' · ')));
    li.appendChild(t);
    var e=h('button','linkbtn','Szerkesztés');e.type='button';e.addEventListener('click',function(){openForm(s)});
    var d=h('button','linkbtn','Törlés');d.type='button';d.addEventListener('click',function(){
      if(!confirm('Törlöd ezt a megállót: '+s.name+'?'))return;
      ed.stations=ed.stations.filter(function(x){return x!==s});
      ed.lines.forEach(function(l){l.stops=l.stops.filter(function(id){return id!==s.id})});
      autoLayout(ed);save();render();
    });
    li.appendChild(e);li.appendChild(d);ul.appendChild(li);
  });
}

function openForm(s){
  var ed=maps[cur];editing=s||null;
  $('stFormTitle').textContent=s?'Megálló szerkesztése':'Új megálló';
  $('sDay').value=s?dayOf(s)===99?'':dayOf(s):'';
  $('sDayHint').textContent=ABBR[monthIndex(ed)]+' (a hónap napja)';
  $('sName').value=s?String(s.name||'').replace(/\n/g,' '):'';
  $('sSum').value=s?(M.real(s.summary)||''):'';
  $('sSrc').value=s?(M.real(s.source)||''):'';
  $('sBreak').checked=!!(s&&s.breaking);$('sDraft').checked=!!(s&&s.draft);
  var box=$('sLines');box.innerHTML='';
  ed.lines.forEach(function(l){
    var lab=h('label');var c=h('input');c.type='checkbox';c.value=l.id;c.checked=!!(s&&l.stops.indexOf(s.id)>=0);
    lab.appendChild(c);lab.appendChild(M.codeChip(l));lab.appendChild(document.createTextNode(l.name));box.appendChild(lab);
  });
  $('stForm').hidden=false;$('sName').focus();$('stForm').scrollIntoView({block:'start'});
}

$('stForm').addEventListener('submit',function(ev){
  ev.preventDefault();
  var ed=maps[cur];
  var picked=[].slice.call($('sLines').querySelectorAll('input:checked')).map(function(c){return c.value});
  if(!picked.length){alert('Válassz legalább egy vonalat.');return}
  var s=editing;
  if(!s){var n=1;while(ed.stations.some(function(x){return x.id==='s'+n}))n++;s={id:'s'+n};ed.stations.push(s)}
  s.day=+$('sDay').value;s.date=ABBR[monthIndex(ed)]+' '+s.day+'.';
  s.name=$('sName').value.trim();s.summary=$('sSum').value.trim();s.source=$('sSrc').value.trim();
  s.breaking=$('sBreak').checked;s.draft=$('sDraft').checked;
  ed.lines.forEach(function(l){
    var has=l.stops.indexOf(s.id)>=0,want=picked.indexOf(l.id)>=0;
    if(want&&!has)l.stops.push(s.id);if(!want&&has)l.stops=l.stops.filter(function(id){return id!==s.id});
  });
  autoLayout(ed);$('stForm').hidden=true;editing=null;save();render();
});
$('stCancel').addEventListener('click',function(){$('stForm').hidden=true;editing=null});
$('addBtn').addEventListener('click',function(){openForm(null)});

[['fTitle','title'],['fSub','subtitle'],['fBadge','badge']].forEach(function(p){
  $(p[0]).addEventListener('change',function(){maps[cur][p[1]]=$(p[0]).value.trim();save();M.drawMap(maps[cur],$('map'))});
});

$('pubBtn').addEventListener('click',function(){
  var st=state[cur]||{};
  if(!st.stored){if(!confirm('Elrejted ezt a hónapot az oldalról?'))return;save({published:false});return}
  if(st.published){if(!confirm('Elrejted ezt a hónapot az oldalról?'))return;save({published:false});return}
  var ed=maps[cur],missing=ed.stations.filter(function(s){return !s.draft&&(!M.real(s.summary)||!M.real(s.source))}).length;
  var msg='Közzéteszed: '+(ed.title||cur)+'?'+(missing?'\n\n'+missing+' megállónál hiányzik a leírás vagy a forrás.':'')+'\n\nHa ez a legújabb hónap, másnap reggel értesítőt kapnak róla a feliratkozók.';
  if(confirm(msg))save({published:true});
});
$('delEdBtn').addEventListener('click',function(){
  if(!confirm('Végleg törlöd ezt a hónapot a szerkesztőből?'))return;
  HJ.api('/api/admin/editions/'+cur,{method:'DELETE'}).then(load,function(e){alert(e.message)});
});

$('edSel').addEventListener('change',function(){cur=$('edSel').value;$('stForm').hidden=true;render()});
$('newBtn').addEventListener('click',function(){
  var d=new Date();$('newYear').value=d.getFullYear();
  var sel=$('newMonth');if(!sel.options.length)MONTHS.forEach(function(m,i){var o=h('option',null,m);o.value=i;sel.appendChild(o)});
  sel.value=d.getMonth();$('newForm').hidden=false;
});
$('newCancel').addEventListener('click',function(){$('newForm').hidden=true});
$('newForm').addEventListener('submit',function(ev){
  ev.preventDefault();
  var y=+$('newYear').value,mi=+$('newMonth').value,id=y+'-'+String(mi+1).padStart(2,'0');
  if(maps[id]){cur=id;$('newForm').hidden=true;fillSelect();render();return}
  maps[id]={id:id,year:String(y),month:MONTHS[mi],eyebrow:'Hírjárat · '+y,title:MONTHS[mi]+' vonalai',badge:'',subtitle:'',
    lines:LINES.map(function(l){var c={};for(var k in l)c[k]=l[k];c.stops=[];return c}),stations:[],autoLayout:true};
  cur=id;$('newForm').hidden=true;save({published:false});fillSelect();render();
});

$('importFile').addEventListener('change',function(){
  var f=this.files[0];if(!f)return;
  f.text().then(function(t){
    var data=JSON.parse(t),ids=Object.keys(data.editions||{});
    if(!ids.length)throw new Error('Ebben a fájlban nincs térkép.');
    if(!confirm('Betöltöd ezeket a hónapokat piszkozatként: '+ids.join(', ')+'?'))return;
    return ids.reduce(function(p,id){return p.then(function(){
      if(!/^\d{4}-\d{2}$/.test(id))return;
      var ed=data.editions[id];ed.autoLayout=false;
      return HJ.api('/api/admin/editions/'+id,{method:'PUT',body:{data:ed,published:false}});
    })},Promise.resolve()).then(function(){cur=ids.sort().reverse()[0];return load()});
  }).catch(function(e){alert('Nem sikerült betölteni: '+(e.message||e))});
  this.value='';
});

// ---------- Átvétel a Hírjárat-szerkesztőből egy gombbal ----------
// A claude.ai-os szerkesztő „Küldés a weboldalra” gombja ide nyit egy linket: #kuldes=1.<tömörített hónap>.
// Belépés előtt is megjegyezzük (a belépés után visszajövünk ide), és csak a szerkesztő döntése után mentjük.
var KEY='hj-kuldes',incoming=null;
function grab(text){var m=String(text||'').match(/kuldes=([0-9]+\.[A-Za-z0-9_-]+)/);return m?m[1]:null}
function unpack(code){
  var i=code.indexOf('.');if(code.slice(0,i)!=='1')return Promise.reject(new Error('Ismeretlen formátum.'));
  var b=atob(code.slice(i+1).replace(/-/g,'+').replace(/_/g,'/')),u=new Uint8Array(b.length);
  for(var k=0;k<b.length;k++)u[k]=b.charCodeAt(k);
  var st=new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(st).text().then(function(t){
    var d=JSON.parse(t),ids=Object.keys(d.editions||{}).filter(function(id){return /^\d{4}-\d{2}$/.test(id)});
    if(d.app!=='hirjarat'||!ids.length)throw new Error('Ebben nincs térkép.');
    return d;
  });
}
function stash(code){try{localStorage.setItem(KEY,code)}catch(e){}}
function unstash(){try{localStorage.removeItem(KEY)}catch(e){}}
(function(){
  var code=grab(location.hash);
  if(code){stash(code);history.replaceState(null,'',location.pathname+location.search)}
})();
function showIncoming(){
  var code=null;try{code=localStorage.getItem(KEY)}catch(e){}
  if(!code)return;
  unpack(code).then(function(d){
    incoming=d;
    var ids=Object.keys(d.editions).sort().reverse(),live=ids.filter(function(id){return (state[id]||{}).published});
    var names=ids.map(function(id){var e=d.editions[id];return e.year+'. '+String(e.month||'').toLowerCase()+' ('+(e.stations||[]).length+' megálló)'});
    $('inText').textContent=names.join(', ')+'. '+(live.length?'Ez a hónap már látszik az oldalon; a Közzététellel lecseréled a mostanira.':'Közzététel után rögtön látszik az oldalon.');
    // A megállók címei is látszanak, hogy közzététel előtt ellenőrizni lehessen, mi érkezett.
    var ul=$('inList');ul.innerHTML='';
    ids.forEach(function(id){(d.editions[id].stations||[]).forEach(function(st){var t=String(st.name||'').replace(/\s+/g,' ').trim();if(t)ul.appendChild(h('li',null,t))})});
    $('inPub').textContent=live.length?'Frissítés az oldalon':'Közzététel';
    $('inDraft').hidden=!!live.length;
    $('incoming').hidden=false;$('incoming').scrollIntoView();
  },function(e){unstash();say('A Hírjárat-szerkesztőből küldött linket nem sikerült beolvasni: '+e.message)});
}
function takeIncoming(publish){
  var d=incoming,ids=Object.keys(d.editions).filter(function(id){return /^\d{4}-\d{2}$/.test(id)});
  $('inPub').disabled=$('inDraft').disabled=true;
  ids.reduce(function(p,id){return p.then(function(){
    var ed=d.editions[id];ed.autoLayout=false;
    return HJ.api('/api/admin/editions/'+id,{method:'PUT',body:{data:ed,published:publish}});
  })},Promise.resolve()).then(function(){
    unstash();incoming=null;$('incoming').hidden=true;cur=ids.sort().reverse()[0];
    return load().then(function(){$('saveState').textContent=publish?'Közzétéve: már látszik az oldalon.':'Elmentve piszkozatként.'});
  },function(e){alert('Nem sikerült menteni: '+e.message)}).then(function(){$('inPub').disabled=$('inDraft').disabled=false});
}
$('inPub').addEventListener('click',function(){takeIncoming(true)});
$('inDraft').addEventListener('click',function(){takeIncoming(false)});
$('inCancel').addEventListener('click',function(){unstash();incoming=null;$('incoming').hidden=true});
$('pasteBtn').addEventListener('click',function(){
  var code=grab(prompt('Illeszd be a Hírjárat-szerkesztőből kimásolt linket:')||'');
  if(!code){alert('Ebben nincs Hírjárat-link.');return}
  stash(code);showIncoming();
});

function load(){
  return HJ.api('/api/admin/editions').then(function(d){
    maps=d.editions;state={};
    Object.keys(maps).forEach(function(id){state[id]=d.state[id]?{published:d.state[id].published,stored:true}:{published:true,stored:false}});
    var ids=Object.keys(maps).sort().reverse();
    if(!cur||!maps[cur])cur=ids[0]||null;
    $('app').hidden=false;fillSelect();
    if(cur)render();else{$('edit').hidden=true;say('Még nincs térkép. Kezdd az „Új hónap” gombbal.')}
    showIncoming();
  },function(e){
    if(e.status!==401&&e.status!==403){say(e.message);return}
    HJ.me().then(function(u){
      if(u){say('Ehhez szerkesztői jogosultság kell.');return}
      // Belépés után ide jövünk vissza; a szerkesztőből küldött hónapot addig megjegyezzük.
      var n=$('notice');n.textContent='Ehhez be kell lépned. ';var a=h('a',null,'Belépés');a.href=HJ.loginUrl('');n.appendChild(a);n.hidden=false;
    });
  });
}
load();
})();
