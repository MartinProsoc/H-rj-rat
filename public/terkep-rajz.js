// Hírjárat-térkép rajzolása: a főoldal és a weboldal-szerkesztő is ezt használja.
(function(){
'use strict';
var NS='http://www.w3.org/2000/svg';
var $=function(id){return document.getElementById(id)};

function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function lum(hex){var n=parseInt(String(hex).slice(1),16)||0;var c=[n>>16&255,n>>8&255,n&255].map(function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*c[0]+.7152*c[1]+.0722*c[2]}
// A vonal színén az a betűszín, amelyik jobban olvasható (fehér vagy sötét, WCAG kontraszt szerint).
function textOn(hex){var L=lum(hex);return (L+.05)/(lum('#16181D')+.05)>=1.05/(L+.05)?'#16181D':'#FFFFFF'}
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
  var svg=el('svg',{viewBox:'0 '+y0+' 1080 '+(y1-y0),role:'group','aria-label':(ed.title||'Havi térkép')+': '+Object.keys(st).length+' megálló'});
  ed.lines.forEach(function(l){
    if(l._pts.length<2)return;
    var d=pathD(l._pts,40);
    el('path',{'data-line':l.id,d:d,fill:'none',style:'stroke:var(--panel)','stroke-width':24,'stroke-linejoin':'round','stroke-linecap':'round'},svg);
    var p=el('path',{'data-line':l.id,d:d,fill:'none',stroke:l.color,'stroke-width':16,'stroke-linejoin':'round','stroke-linecap':l.dashed?'butt':'round'},svg);
    if(l.dashed)p.setAttribute('stroke-dasharray','30 22');
  });
  Object.keys(st).forEach(function(id){
    var s=st[id],m=mem[id]||[],r=m.length>1?20:12;
    var a=el('a',{href:'#m-'+s.id,class:'stn','aria-label':(s.date?String(s.date).toUpperCase()+' ':'')+String(s.name||'').replace(/\n/g,' ')},svg);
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

window.HJMap={drawMap:drawMap,codeChip:codeChip,real:real,h:h,textOn:textOn,linePoints:linePoints,splitName:splitName};
})();
