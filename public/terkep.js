// Hírjárat weboldal: kirajzolja a havi térképet (a közzétett hónapok a szerkesztőből, /api/terkep).
(function(){
'use strict';
var $=function(id){return document.getElementById(id)};
var M=window.HJMap,drawMap=M.drawMap,codeChip=M.codeChip,real=M.real,h=M.h;

function sourceLine(src){
  var p=h('p','src','Forrás: ');
  src.split(/(https?:\/\/[^\s<>"']+)/gi).forEach(function(part,i){
    if(i%2){
      try{
        var url=new URL(part);
        if(url.protocol==='http:'||url.protocol==='https:'){
          var a=h('a',null,url.hostname.replace(/^www\./,''));a.href=part;a.title=part;p.appendChild(a);return;
        }
      }catch(e){}
    }
    p.appendChild(document.createTextNode(part));
  });
  return p;
}

function render(data,id,ids){
  if(window.HJExplorer)HJExplorer.reset();
  if(window.HJJourney)HJJourney.reset();
  var ed=data.editions[id];
  $('older').hidden=id===ids[0];
  $('eyebrow').textContent=real(ed.eyebrow)||'Hírjárat · '+ed.year;
  $('title').textContent=real(ed.title)||(ed.month+' vonalai');
  document.title=new URLSearchParams(location.search).get('ho')===id ? ed.year+'. '+String(ed.month||'').toLowerCase()+' hírei metrótérképen | Hírjárat' : 'Hírjárat – Magyarországi és nemzetközi hírek metrótérképen';
  var subtitle=real(ed.subtitle).replace(/^\s*\d+\s+vonal\s*·\s*(?=\d+\s+megálló)/i,'');
  $('subtitle').textContent=subtitle||'A témák a vonalak, a hírek a megállók.';
  var badge=real(ed.badge);$('badge').hidden=!badge;$('badge').textContent=badge;
  var info=drawMap(ed,$('map'));
  var lg=$('legend');lg.innerHTML='';
  ed.lines.forEach(function(l){var li=h('li');li.appendChild(codeChip(l));li.appendChild(document.createTextNode(l.name||''));lg.appendChild(li)});
  var cards=$('cards');cards.innerHTML='';
  if(!info){window.HJArticleReads?.track([]);return}
  var summaries=[],followupCards=new Map();
  var list=Object.keys(info.st).map(function(k){return info.st[k]}).filter(function(s){return String(s.name||'').trim()});
  // Időrend: a dátum utolsó száma a nap (pl. "Okt. 21.")
  var day=function(s){var m=String(s.date||'').match(/(\d+)\.?\s*$/);return m?+m[1]:99};
  list.sort(function(a,b){return day(a)-day(b)});
  list.forEach(function(s){
    var c=h('article','card');c.id='m-'+s.id;
    if(s.date)c.appendChild(h('p','date',s.date));
    var t=h('h3',null,String(s.name).replace(/\n/g,' '));
    if(s.breaking)t.appendChild(h('span','flag','Rendkívüli'));
    c.appendChild(t);
    var ls=h('div','lines');(info.mem[s.id]||[]).forEach(function(lid){var l=info.lm[lid];var chip=codeChip(l);chip.title=l.name;var tag=h('span','line-tag');tag.append(chip,h('span','line-name',l.name));ls.appendChild(tag)});
    if(ls.childNodes.length)c.appendChild(ls);
    var sum=real(s.summary);
    if(sum){
      var summary=h('p','story-summary',sum);
      summary.dataset.readEdition=id;
      summary.dataset.readStation=s.id;
      summaries.push(summary);c.appendChild(summary);
    }
    var src=real(s.source);if(src)c.appendChild(sourceLine(src));
    if(sum&&s.id!=null&&String(s.id)&&String(s.id)!=='.'&&String(s.id)!=='..'){var detail=h('a','more','A hír önálló oldala →');detail.href='/hirek/'+encodeURIComponent(id)+'/'+encodeURIComponent(s.id);var p=h('p');p.appendChild(detail);c.appendChild(p)}
    followupCards.set(String(s.id),c);
    cards.appendChild(c);
  });
  HJReader.enhance(ed,id,list,info);
  if(window.HJJourney)HJJourney.setup(id,ed,list,info);
  if(window.HJExplorer)HJExplorer.setup(id,ed,list,info);
  window.HJArticleReads?.track(summaries);
  loadSocial(id,list);
  var handle=(real(ed.handle)||'hirjarat.hu').replace(/^@/,'');
  if(handle&&/^[A-Za-z0-9._]+$/.test(handle)){$('follow').hidden=false;$('followLink').href='https://www.instagram.com/'+handle+'/';$('followLink').textContent='Kövess: @'+handle}
  else $('follow').hidden=true;
  $('year').textContent=ed.year||new Date().getFullYear();
  showOthers(data,id,ids);
  loadFollowups(id,followupCards);
}

function loadFollowups(edition,cards){
  if(!window.HJ)return;
  HJ.api('/api/news-followups?edition='+encodeURIComponent(edition)).then(function(result){
    Object.entries(result.links||{}).forEach(function(pair){
      var card=cards.get(pair[0]);
      if(!card?.isConnected)return;
      var p=h('p'),a=h('a','more','Mi történt azóta?');
      a.href=pair[1];p.appendChild(a);card.appendChild(p);
    });
  }).catch(function(){});
}

// A térkép alatt a többi közzétett hónap (a legújabbak közül legfeljebb 3), a többi az Archívum oldalon.
function showOthers(data,id,ids){
  var ul=$('otherMonths');ul.innerHTML='';
  ids.filter(function(x){return x!==id}).slice(0,3).forEach(function(x){
    var e=data.editions[x];
    var li=h('li','card arch');var a=h('a','archlink');a.href='/?ho='+encodeURIComponent(x);
    a.appendChild(h('p','date',(e.year?e.year+'. ':'')+String(e.month||'').toLowerCase()));
    a.appendChild(h('h3',null,real(e.title)||(e.month+' vonalai')));
    var n=(e.stations||[]).filter(function(s){return !s.draft&&String(s.name||'').trim()}).length;
    li.appendChild(a);li.appendChild(h('p','hint',n+' megálló'));ul.appendChild(li);
  });
  $('korabbiak').hidden=!ul.children.length;
}

// Ugrás a címben megadott megállóhoz; a hibás #... részt csendben kihagyjuk.
function jump(){if(!location.hash)return;try{var t=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(t)t.scrollIntoView()}catch(e){}}

// ---------- Mentés és hozzászólások a megállóknál (csak ha a fiókok be vannak kapcsolva) ----------
var social={edition:null,user:null};
function loadSocial(id,list){
  social.edition=id;
  if(!window.HJ)return;
  // Az elsőként mutatott hónap hozzászólásai és a mentések már az oldallal megjöttek; csak egyszer használjuk őket.
  var b=HJ.boot;
  if(b&&b.edition===id&&b.comments&&b.favorites){HJ.boot=null}else b=null;
  var comP=b?Promise.resolve({comments:b.comments}):HJ.api('/api/comments?edition='+encodeURIComponent(id)).catch(function(){return null});
  var favP=HJ.me().then(function(u){social.user=u;return u?(b?{favorites:b.favorites}:HJ.api('/api/favorites')):{favorites:[]}}).catch(function(){return {favorites:[]}});
  Promise.all([comP,favP]).then(function(r){
    if(social.edition!==id||!r[0])return;
    var favs={};(r[1].favorites||[]).forEach(function(f){if(f.edition===id)favs[f.station]=true});
    var by={};r[0].comments.forEach(function(c){(by[c.station]=by[c.station]||[]).push(c)});
    list.forEach(function(s){buildSocial(id,s,!!favs[s.id],by[s.id]||[])});
    jump();
  });
}
function buildSocial(edition,s,saved,comments){
  var card=$('m-'+s.id);if(!card)return;
  var box=h('div','social');
  var save=h('button','savebtn');save.type='button';
  var setSaved=function(v){saved=v;save.setAttribute('aria-pressed',v?'true':'false');save.textContent=v?'★ Elmentve':'☆ Mentés'};
  setSaved(saved);
  save.addEventListener('click',function(){
    if(!social.user){location.href=HJ.loginUrl('#m-'+s.id);return}
    var next=!saved;setSaved(next);
    HJ.api('/api/favorites',{method:next?'POST':'DELETE',body:{edition:edition,station:s.id}}).catch(function(e){setSaved(!next);alert(e.message)});
  });
  (card.querySelector('.reader-actions')||box).appendChild(save);
  var det=h('details','comments');
  var sum=h('summary');det.appendChild(sum);
  var ul=h('ul','clist');det.appendChild(ul);
  var count=function(){sum.textContent='Hozzászólások ('+ul.children.length+')'};
  var addItem=function(c){
    var li=h('li');
    var head=h('p','cmeta');head.appendChild(h('b',null,c.name));
    var roles={admin:['Adminisztrátor','★'],editor:['Szerkesztő','✎'],moderator:['Moderátor','⬟'],editor_moderator:['Szerkesztő és moderátor','✦']};
    if(Object.prototype.hasOwnProperty.call(roles,c.role)){
      var role=roles[c.role],badge=h('span','staff-badge staff-'+c.role);badge.title=role[0];
      var symbol=h('span','staff-symbol',role[1]);symbol.setAttribute('aria-hidden','true');
      badge.append(symbol,document.createTextNode(role[0]));head.appendChild(badge);
    }
    head.appendChild(document.createTextNode(' · '+HJ.fmtDate(c.createdAt)));
    li.appendChild(head);li.appendChild(h('p','cbody',c.body));
    var acts=h('p','cacts');
    if(c.mine||(social.user&&social.user.canModerate)){
      var del=h('button','linkbtn','Törlés');del.type='button';
      del.addEventListener('click',function(){if(!confirm('Biztosan törlöd ezt a hozzászólást?'))return;HJ.api('/api/comments/'+c.id,{method:'DELETE'}).then(function(){li.remove();count()},function(e){alert(e.message)})});
      acts.appendChild(del);
    }
    if(social.user&&!c.mine){
      var rep=h('button','linkbtn','Jelentés');rep.type='button';
      rep.addEventListener('click',function(){if(!confirm('Jelented ezt a hozzászólást a szerkesztőnek?'))return;HJ.api('/api/comments/'+c.id+'/report',{method:'POST'}).then(function(){rep.textContent='Jelentve';rep.disabled=true},function(e){alert(e.message)})});
      acts.appendChild(rep);
    }
    if(acts.childNodes.length)li.appendChild(acts);
    ul.appendChild(li);
  };
  comments.forEach(addItem);count();
  if(social.user){
    var form=h('form','cform');
    var lab=h('label','sr','Hozzászólás');var ta=h('textarea');ta.id='c-'+s.id;lab.htmlFor=ta.id;ta.maxLength=1000;ta.rows=3;ta.required=true;ta.placeholder='Mit gondolsz erről a megállóról?';
    var btn=h('button',null,'Elküldöm');btn.type='submit';
    var msg=h('p','cmsg');
    var rules=h('p','cmeta');var ra=h('a',null,'hozzászólási szabályok');ra.href='/feltetelek.html#hozzaszolasok';rules.appendChild(document.createTextNode('Kérjük, tartsd be a '));rules.appendChild(ra);rules.appendChild(document.createTextNode('at.'));
    form.appendChild(lab);form.appendChild(ta);form.appendChild(btn);form.appendChild(msg);form.appendChild(rules);
    form.addEventListener('submit',function(ev){
      ev.preventDefault();var text=ta.value.trim();if(!text)return;btn.disabled=true;msg.textContent='';
      HJ.api('/api/comments',{method:'POST',body:{edition:edition,station:s.id,body:text}}).then(function(d){if(d.comment){addItem(d.comment);count()}else msg.textContent=d.message;ta.value=''},function(e){msg.textContent=e.message}).then(function(){btn.disabled=false});
    });
    det.appendChild(form);
  }else{
    var p=h('p','cmeta');var a=h('a',null,'Lépj be');a.href=HJ.loginUrl('#m-'+s.id);
    p.appendChild(a);p.appendChild(document.createTextNode(', és szólj hozzá.'));det.appendChild(p);
  }
  box.appendChild(det);
  card.appendChild(box);
}

// Ha még nincs kint térkép (vagy épp egyik sem látható), hibaüzenet helyett ezt mutatjuk.
function showEmpty(){
  $('title').textContent='Hamarosan indul az első járat';
  $('subtitle').textContent='A hónap fontos hírei itt jelennek meg metrótérképként: a témák a vonalak, a hírek a megállók.';
  $('badge').hidden=true;
  var map=$('map');map.innerHTML='';
  var box=h('div','empty wrap');
  box.appendChild(h('p',null,'Most még nincs kint térkép. Nézz vissza hamarosan!'));
  map.appendChild(box);
  $('mapHint').hidden=true;$('legend').innerHTML='';$('megallok').hidden=true;
}

// Előbb az oldallal érkezett adat, aztán a szerkesztőben közzétett hónapok; ha a szerver nem érhető el, a tárolóban lévő fájl.
var load=function(u){return fetch(u,{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json()})};
var boot=window.HJ&&HJ.boot;
(boot&&boot.maps?Promise.resolve(boot.maps):load('/api/terkep').catch(function(){return load('/adatok/terkep.json')})).then(function(data){
  // Csak az a hónap számít, amelyiken van legalább egy látható (nem piszkozat) megálló.
  var ids=Object.keys(data.editions||{}).filter(function(id){
    var e=data.editions[id];return e&&(e.stations||[]).some(function(st){return !st.draft&&String(st.name||'').trim()});
  }).sort().reverse();
  if(!ids.length){showEmpty();return}
  var want=new URLSearchParams(location.search).get('ho');
  var cur=ids.indexOf(want)>=0?want:ids[0];
  if(ids.length>1){
    var sel=$('months');
    ids.forEach(function(id){var e=data.editions[id];var o=h('option',null,e.year+'. '+String(e.month||'').toLowerCase());o.value=id;sel.appendChild(o)});
    sel.value=cur;$('monthsBox').hidden=false;
    sel.addEventListener('change',function(){history.replaceState(null,'','?ho='+sel.value);render(data,sel.value,ids);window.scrollTo(0,0)});
  }
  render(data,cur,ids);
  jump();
}).catch(function(){$('map').innerHTML='<p class="empty wrap">A térképet most nem sikerült betölteni. Próbáld újra később.</p>'});
})();
