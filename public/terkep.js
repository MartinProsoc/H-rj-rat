// Hírjárat weboldal: a szerkesztő biztonsági mentését (adatok/terkep.json) rajzolja ki.
(function(){
'use strict';
var NS='http://www.w3.org/2000/svg';
var $=function(id){return document.getElementById(id)};

function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function lum(hex){var n=parseInt(String(hex).slice(1),16)||0;var c=[n>>16&255,n>>8&255,n&255].map(function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*c[0]+.7152*c[1]+.0722*c[2]}
function textOn(hex){return lum(hex)>.4?'#16181D':'#FFFFFF'}
// A szerkesztőben a [szögletes zárójeles] szöveg kitöltendő helyőrző: a weboldalon nem jelenik meg.
function real(t){t=String(t||'').trim();return t&&!/^\[.*\]$/.test(t)&&t.indexOf('[')<0?t:''}
function el(tag,attrs,parent){var e=document.createElementNS(NS,tag);for(var k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e}
function h(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}

// Útvonal két pont között 45°-os törésekkel, ugyanúgy, mint a szerkesztőben.
function route(a,b,mode,pd){
  var dx=b.x-a.x,dy=b.y-a.y,ax=Math.abs(dx),ay=Math.abs(dy),sx=Math.sign(dx),sy=Math.sign(dy);
  var end={x:b.x,y:b.y,st:true};
  if(ax===0||ay===0||ax===ay)return [end];
  var ms=ax>ay?{x:a.x+sx*(ax-ay),y:a.y}:{x:a.x,y:a.y+sy*(ay-ax)};
  var md=ax>ay?{x:a.x+sx*ay,y:b.y}:{x:b.x,y:a.y+sy*ax};
  var m=mode==='diag'?md:ms;
  if(pd){
    var turn=function(p){var vx=p.x-a.x,vy=p.y-a.y,L=Math.hypot(vx,vy)||1;return Math.acos(clamp((vx*pd.x+vy*pd.y)/L,-1,1))};
    if(mode==='auto'){if(turn(md)<turn(ms)-1e-6)m=md}
    else{var o=m===ms?md:ms;if(turn(m)>2.9&&turn(o)<2.9)m=o}
  }
  return [m,end];
}
function linePoints(st,l){
  var pts=[],wps=l.wps||{};
  l.stops.forEach(function(id){
    var s=st[id],w=s?null:wps[id],P=s||w;if(!P)return;
    if(!pts.length){pts.push({x:P.x,y:P.y,st:!!s});return}
    var a=pts[pts.length-1],pd=null;
    if(pts.length>1){var p=pts[pts.length-2],vx=a.x-p.x,vy=a.y-p.y,L=Math.hypot(vx,vy);if(L>0)pd={x:vx/L,y:vy/L}}
    route(a,P,s?(s.bend||'auto'):'auto',pd).forEach(function(q){
      if(w&&q.st)q.st=false;
      var z=pts[pts.length-1];
      if(Math.abs(q.x-z.x)>.5||Math.abs(q.y-z.y)>.5)pts.push(q);else if(q.st)z.st=true;
    });
  });
  return pts;
}
// Lekerekített sarkú vonal: a megállóknál nincs kerekítés, a töréspontoknál van.
function pathD(pts,r){
  var d='M'+pts[0].x+' '+pts[0].y;
  for(var i=1;i<pts.length-1;i++){
    var a=pts[i-1],b=pts[i],c=pts[i+1];
    if(b.st){d+=' L'+b.x+' '+b.y;continue}
    var l1=Math.hypot(a.x-b.x,a.y-b.y),l2=Math.hypot(c.x-b.x,c.y-b.y);
    var rr=Math.min(r,l1*.5,l2*.5);
    if(rr<1){d+=' L'+b.x+' '+b.y;continue}
    var p1={x:b.x+(a.x-b.x)/l1*rr,y:b.y+(a.y-b.y)/l1*rr},p2={x:b.x+(c.x-b.x)/l2*rr,y:b.y+(c.y-b.y)/l2*rr};
    d+=' L'+p1.x+' '+p1.y+' Q'+b.x+' '+b.y+' '+p2.x+' '+p2.y;
  }
  var z=pts[pts.length-1];return d+' L'+z.x+' '+z.y;
}
function splitName(n){
  n=String(n||'').trim();if(n.indexOf('\n')>=0)return n.split('\n');
  if(n.length<=16)return [n];
  var mid=n.length/2,best=-1;
  for(var i=0;i<n.length;i++)if(n[i]===' '&&(best<0||Math.abs(i-mid)<Math.abs(best-mid)))best=i;
  return best<0?[n]:[n.slice(0,best),n.slice(best+1)];
}

function drawMap(ed,box){
  var st={},mem={},lm={};
  ed.stations.forEach(function(s){if(!s.draft)st[s.id]=s});
  ed.lines.forEach(function(l){lm[l.id]=l;l.stops.forEach(function(id){if(st[id]){(mem[id]=mem[id]||[]);if(mem[id].indexOf(l.id)<0)mem[id].push(l.id)}})});
  var all=[];ed.lines.forEach(function(l){l._pts=linePoints(st,l);all=all.concat(l._pts)});
  Object.keys(st).forEach(function(id){all.push(st[id])});
  if(!all.length){box.innerHTML='<p class="empty wrap">Ehhez a hónaphoz még nincs térkép.</p>';return}
  var y0=Math.max(0,Math.min.apply(null,all.map(function(p){return p.y}))-110);
  var y1=Math.min(1350,Math.max.apply(null,all.map(function(p){return p.y}))+110);
  var svg=el('svg',{viewBox:'0 '+y0+' 1080 '+(y1-y0),role:'img','aria-label':(ed.title||'Havi térkép')+': '+Object.keys(st).length+' megálló'});
  ed.lines.forEach(function(l){
    if(l._pts.length<2)return;
    var d=pathD(l._pts,40);
    el('path',{d:d,fill:'none',style:'stroke:var(--panel)','stroke-width':24,'stroke-linejoin':'round','stroke-linecap':'round'},svg);
    var p=el('path',{d:d,fill:'none',stroke:l.color,'stroke-width':16,'stroke-linejoin':'round','stroke-linecap':l.dashed?'butt':'round'},svg);
    if(l.dashed)p.setAttribute('stroke-dasharray','30 22');
  });
  Object.keys(st).forEach(function(id){
    var s=st[id],m=mem[id]||[],r=m.length>1?20:12;
    var a=el('a',{href:'#m-'+s.id,class:'stn','aria-label':(s.date?s.date+', ':'')+String(s.name||'').replace(/\n/g,' ')},svg);
    el('circle',{cx:s.x,cy:s.y,r:r+18,fill:'transparent'},a);
    if(s.breaking)el('circle',{cx:s.x,cy:s.y,r:r+14,fill:'none',style:'stroke:var(--ink)','stroke-width':4,'stroke-dasharray':'8 7'},a);
    var c=el('circle',{class:'m',cx:s.x,cy:s.y,r:r,style:'fill:var(--panel)','stroke-width':m.length>1?8:7},a);
    if(m.length>1)c.style.stroke='var(--ink)';else if(m.length===1)c.setAttribute('stroke',lm[m[0]].color);else c.style.stroke='var(--muted)';
    // Felirat a szerkesztőben megadott oldalon
    var lines=splitName(s.name),date=String(s.date||'').toUpperCase();
    var hgt=(date?24:0)+lines.length*32,rr=r+(s.breaking?14:0),g=10,x=s.x,top,anchor='start';
    switch(s.side){
      case 'n':anchor='middle';top=s.y-rr-g-hgt;break;
      case 's':anchor='middle';top=s.y+rr+g;break;
      case 'w':anchor='end';x=s.x-rr-12;top=s.y-hgt/2;break;
      case 'ne':x=s.x+12;top=s.y-rr-g-hgt;break;
      case 'nw':anchor='end';x=s.x-12;top=s.y-rr-g-hgt;break;
      case 'se':x=s.x+12;top=s.y+rr+g;break;
      case 'sw':anchor='end';x=s.x-12;top=s.y+rr+g;break;
      default:x=s.x+rr+12;top=s.y-hgt/2;
    }
    var y=top;
    if(date){var t=el('text',{x:x,y:y+18,'text-anchor':anchor,style:'fill:var(--muted);font:700 18px var(--text);letter-spacing:1.8px'},a);t.textContent=date;y+=24}
    lines.forEach(function(ln){var t=el('text',{x:x,y:y+26,'text-anchor':anchor,style:'fill:var(--ink);font:700 30px var(--display)'},a);t.textContent=ln;y+=32});
  });
  box.innerHTML='';box.appendChild(svg);
  return {st:st,mem:mem,lm:lm};
}

function codeChip(l){var c=h('span','code',l.code||'');c.style.background=l.color;c.style.color=textOn(l.color);if(l.dashed){c.style.background='transparent';c.style.border='3px dashed '+l.color;c.style.color='var(--ink)'}return c}

function render(data,id){
  var ed=data.editions[id];
  $('eyebrow').textContent=real(ed.eyebrow)||'Hírjárat · '+ed.year;
  $('title').textContent=real(ed.title)||(ed.month+' vonalai');
  document.title=$('title').textContent+' · Hírjárat';
  $('subtitle').textContent=real(ed.subtitle)||'A témák a vonalak, a hírek a megállók.';
  var badge=real(ed.badge);$('badge').hidden=!badge;$('badge').textContent=badge;
  var info=drawMap(ed,$('map'));
  var lg=$('legend');lg.innerHTML='';
  ed.lines.forEach(function(l){var li=h('li');li.appendChild(codeChip(l));li.appendChild(document.createTextNode(l.name||''));lg.appendChild(li)});
  var cards=$('cards');cards.innerHTML='';
  if(!info)return;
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
    var ls=h('div','lines');(info.mem[s.id]||[]).forEach(function(lid){var l=info.lm[lid];var chip=codeChip(l);chip.title=l.name;ls.appendChild(chip)});
    if(ls.childNodes.length)c.appendChild(ls);
    var sum=real(s.summary);if(sum)c.appendChild(h('p',null,sum));
    var src=real(s.source);if(src)c.appendChild(h('p','src','Forrás: '+src));
    cards.appendChild(c);
  });
  loadSocial(id,list);
  var handle=real(ed.handle).replace(/^@/,'');
  if(handle&&/^[A-Za-z0-9._]+$/.test(handle)){$('follow').hidden=false;$('followLink').href='https://www.instagram.com/'+handle+'/';$('followLink').textContent='Kövess: @'+handle}
  else $('follow').hidden=true;
  $('year').textContent=ed.year||new Date().getFullYear();
}

// ---------- Mentés és hozzászólások a megállóknál (csak ha a fiókok be vannak kapcsolva) ----------
var social={edition:null,user:null};
function loadSocial(id,list){
  social.edition=id;
  if(!window.HJ)return;
  var comP=HJ.api('/api/comments?edition='+encodeURIComponent(id)).catch(function(){return null});
  var favP=HJ.me().then(function(u){social.user=u;return u?HJ.api('/api/favorites'):{favorites:[]}}).catch(function(){return {favorites:[]}});
  Promise.all([comP,favP]).then(function(r){
    if(social.edition!==id||!r[0])return;
    var favs={};(r[1].favorites||[]).forEach(function(f){if(f.edition===id)favs[f.station]=true});
    var by={};r[0].comments.forEach(function(c){(by[c.station]=by[c.station]||[]).push(c)});
    list.forEach(function(s){buildSocial(id,s,!!favs[s.id],by[s.id]||[])});
    if(location.hash){var t=document.querySelector(location.hash);if(t)t.scrollIntoView()}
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
  box.appendChild(save);
  var det=h('details','comments');
  var sum=h('summary');det.appendChild(sum);
  var ul=h('ul','clist');det.appendChild(ul);
  var count=function(){sum.textContent='Hozzászólások ('+ul.children.length+')'};
  var addItem=function(c){
    var li=h('li');
    var head=h('p','cmeta');head.appendChild(h('b',null,c.name));head.appendChild(document.createTextNode(' · '+HJ.fmtDate(c.createdAt)));
    li.appendChild(head);li.appendChild(h('p','cbody',c.body));
    var acts=h('p','cacts');
    if(c.mine||(social.user&&social.user.admin)){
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
    form.appendChild(lab);form.appendChild(ta);form.appendChild(btn);form.appendChild(msg);
    form.addEventListener('submit',function(ev){
      ev.preventDefault();var text=ta.value.trim();if(!text)return;btn.disabled=true;msg.textContent='';
      HJ.api('/api/comments',{method:'POST',body:{edition:edition,station:s.id,body:text}}).then(function(d){addItem(d.comment);count();ta.value=''},function(e){msg.textContent=e.message}).then(function(){btn.disabled=false});
    });
    det.appendChild(form);
  }else{
    var p=h('p','cmeta');var a=h('a',null,'Lépj be');a.href=HJ.loginUrl('#m-'+s.id);
    p.appendChild(a);p.appendChild(document.createTextNode(', és szólj hozzá.'));det.appendChild(p);
  }
  box.appendChild(det);
  card.appendChild(box);
}

fetch('adatok/terkep.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(data){
  var ids=Object.keys(data.editions||{}).sort().reverse();
  if(!ids.length)throw 0;
  var want=new URLSearchParams(location.search).get('ho');
  var cur=ids.indexOf(want)>=0?want:ids[0];
  if(ids.length>1){
    var sel=$('months');
    ids.forEach(function(id){var e=data.editions[id];var o=h('option',null,e.year+'. '+String(e.month||'').toLowerCase());o.value=id;sel.appendChild(o)});
    sel.value=cur;$('monthsBox').hidden=false;
    sel.addEventListener('change',function(){history.replaceState(null,'','?ho='+sel.value);render(data,sel.value);window.scrollTo(0,0)});
  }
  render(data,cur);
  if(location.hash){var t=document.querySelector(location.hash);if(t)t.scrollIntoView()}
}).catch(function(){$('map').innerHTML='<p class="empty wrap">A térképet most nem sikerült betölteni. Próbáld újra később.</p>'});
})();
