// A vezetett olvasás ugyanazokat a megállókártyákat használja, a mentésekkel és hozzászólásokkal együtt.
(function(){
'use strict';
var M=window.HJMap,h=M.h,real=M.real;
var state=null,tools=null,dialog=null,shareData=null,shareVersion=0;

function button(text,action,ghost){
  var b=h('button','btn'+(ghost?' ghost':''),text);b.type='button';b.addEventListener('click',action);return b;
}
function card(s){return document.getElementById('m-'+s.id)}
function stationUrl(id,s){var u=new URL('/',location.href);u.searchParams.set('ho',id);u.hash='m-'+s.id;return u.href}
function selectMap(box,s){
  box.querySelectorAll('a.stn').forEach(function(a){
    var current=a.dataset.station===String(s.id)||a.getAttribute('href')==='#m-'+s.id;
    a.classList.toggle('reader-current',current);
    if(current)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current');
  });
}
function visit(index,scroll){
  var st=state;if(!st||!st.list.length)return;
  st.index=Math.max(0,Math.min(index,st.list.length-1));
  var s=st.list[st.index];
  st.list.forEach(function(item,i){card(item).hidden=st.active&&i!==st.index});
  document.getElementById('cards').classList.toggle('reader-active',st.active);
  st.start.hidden=st.active;st.panel.hidden=!st.active;
  st.start.setAttribute('aria-expanded',String(st.active));
  document.getElementById('map').querySelectorAll('.reader-current').forEach(function(a){a.classList.remove('reader-current');a.removeAttribute('aria-current')});
  if(!st.active){if(window.HJExplorer)HJExplorer.select(s.id,false,false);return}
  st.progress.textContent=(st.index+1)+' / '+st.list.length+' megálló · '+String(s.name).replace(/\n/g,' ');
  st.prev.disabled=st.index===0;st.next.textContent=st.index===st.list.length-1?'Befejezés':'Következő';
  selectMap(st.mini,s);selectMap(document.getElementById('map'),s);
  var halo=st.mini.querySelector('.reader-halo');if(halo){halo.setAttribute('cx',s.x);halo.setAttribute('cy',s.y)}
  history.replaceState(history.state,'',stationUrl(st.id,s));
  if(window.HJExplorer)HJExplorer.select(s.id,!!scroll,false);
  else if(scroll)tools.scrollIntoView({block:'start'});
}
function stop(){
  var st=state,s=st.list[st.index];st.active=false;visit(st.index,false);
  var title=card(s).querySelector('h3');title.tabIndex=-1;title.focus({preventScroll:true});if(!window.HJExplorer)card(s).scrollIntoView({block:'start'});
}
function step(delta){
  if(!state||!state.active)return false;
  if(delta>0&&state.index===state.list.length-1)stop();else visit(state.index+delta,true);
  return true;
}
function fromHash(){
  if(!state||!state.active)return;
  var hash;try{hash=decodeURIComponent(location.hash.slice(1))}catch(e){return}
  var i=state.list.findIndex(function(s){return 'm-'+s.id===hash});
  if(i>=0)visit(i,true);
}
window.addEventListener('hashchange',fromHash);

function setup(id,ed,list,info){
  if(dialog&&dialog.open)dialog.close();
  if(tools)tools.remove();state=null;
  document.getElementById('cards').classList.remove('reader-active');
  if(!list.length)return;
  tools=h('div','reader-tools');
  var start=button('Vezess végig a hónapon',function(){
    if(window.HJReader&&HJReader.resetFilter)HJReader.resetFilter();
    state.active=true;
    var hash;try{hash=decodeURIComponent(location.hash.slice(1))}catch(e){hash=''}
    var i=list.findIndex(function(s){return 'm-'+s.id===hash});
    visit(i<0?0:i,true);
    if(window.HJExplorer){
      if(window.innerWidth>1000)document.getElementById('explorerStory').scrollIntoView({block:'start'});
      document.getElementById('explorerNext').focus({preventScroll:true});
    }else next.focus({preventScroll:true});
  });
  start.setAttribute('aria-expanded','false');start.setAttribute('aria-controls',window.HJExplorer?'explorerStory':'reader-panel');
  tools.appendChild(start);
  var panel=h('div','reader-panel');panel.id='reader-panel';panel.hidden=true;
  var nav=h('div','reader-nav');nav.setAttribute('role','group');nav.setAttribute('aria-label','Vezetett olvasás');
  var progress=h('p','reader-progress');progress.setAttribute('role','status');
  var prev=button('← Előző',function(){step(-1)},true);
  var next=button('Következő →',function(){step(1)});
  var exit=button('Összes megálló',stop,true);
  [progress,prev,next,exit].forEach(function(e){nav.appendChild(e)});panel.appendChild(nav);
  var mini=h('div','reader-map');
  var src=document.querySelector('#map svg');
  if(src){
    var svg=src.cloneNode(true);svg.setAttribute('aria-label','A hónap térképe, az aktuális megálló kiemelve');
    mini.appendChild(svg);
    // A minitérkép szemléltet: a nagy térképen és a gombokkal minden megálló elérhető.
    svg.querySelectorAll('a').forEach(function(a){a.dataset.station=(a.getAttribute('href')||'').slice(3);a.removeAttribute('href')});
    svg.setAttribute('role','img');
    var halo=document.createElementNS('http://www.w3.org/2000/svg','circle');halo.setAttribute('class','reader-halo');halo.setAttribute('r','36');svg.appendChild(halo);
  }
  panel.appendChild(mini);tools.appendChild(panel);
  document.getElementById('cards').before(tools);
  state={id:id,ed:ed,list:list,info:info,index:0,active:false,start:start,panel:panel,mini:mini,progress:progress,prev:prev,next:next};
  list.forEach(function(s){
    var b=button('Megosztókártya',function(){openShare(id,ed,s,info)},true);b.classList.add('share-card-btn');
    b.setAttribute('aria-label','Megosztókártya: '+String(s.name).replace(/\n/g,' '));(card(s).querySelector('.reader-actions')||card(s)).appendChild(b);
  });
}

// Sortörés vászonra: a hosszú, szóköz nélküli cím és URL sem lóghat le a képről.
function wrap(ctx,text,width,max){
  var words=String(text||'').replace(/\s+/g,' ').trim().split(' '),lines=[],line='';
  words.forEach(function(word){
    var chars=Array.from(word),part='';
    chars.forEach(function(ch){if(ctx.measureText(part+ch).width>width&&part){wordsPart(part);part=''}part+=ch});
    if(part)wordsPart(part);
  });
  function wordsPart(word){var next=line?line+' '+word:word;if(ctx.measureText(next).width>width&&line){lines.push(line);line=word}else line=next}
  if(line)lines.push(line);
  if(lines.length>max){lines=lines.slice(0,max);var last=Array.from(lines[max-1]);while(last.length&&ctx.measureText(last.join('')+'…').width>width)last.pop();lines[max-1]=last.join('')+'…'}
  return lines;
}
function textBlock(ctx,text,x,y,width,max,height){wrap(ctx,text,width,max).forEach(function(line){ctx.fillText(line,x,y);y+=height});return y}
function makeCard(id,ed,s,info){
  var canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
  var ctx=canvas.getContext('2d');if(!ctx)throw new Error('A böngésző nem tud képet készíteni.');
  // A letölthető kártya a Hírjárat világos, nyomtatott arculatát kapja minden témában.
  ctx.fillStyle='#F4F1EA';ctx.fillRect(0,0,1080,1350);
  ctx.fillStyle='#16181D';ctx.font='800 48px "Barlow Condensed", sans-serif';ctx.fillText('HÍRJÁRAT',72,106);
  ctx.fillRect(72,140,936,4);
  ctx.font='700 26px Barlow, sans-serif';ctx.fillStyle='#5A5E66';
  textBlock(ctx,[ed.year,ed.month,s.date].filter(Boolean).join(' · '),72,202,936,2,34);
  ctx.fillStyle='#16181D';ctx.font='700 68px "Barlow Condensed", sans-serif';
  var y=textBlock(ctx,s.name,72,300,936,4,74)+24;
  ctx.fillStyle='#3A3E46';ctx.font='400 34px Barlow, sans-serif';
  var summaryEnd=textBlock(ctx,real(s.summary),72,y,936,6,46);
  var mapTop=Math.max(600,summaryEnd+38),mapHeight=1160-mapTop,scale=Math.min(.85,mapHeight/300);
  ctx.fillStyle='#FFFFFF';ctx.fillRect(72,mapTop,936,mapHeight);
  ctx.save();ctx.beginPath();ctx.rect(72,mapTop,936,mapHeight);ctx.clip();
  var centerY=mapTop+mapHeight/2;
  function point(p){return {x:540+(p.x-s.x)*scale,y:centerY+(p.y-s.y)*scale}}
  ed.lines.forEach(function(l){
    var pts=M.linePoints(info.st,l);if(pts.length<2)return;
    ctx.beginPath();pts.forEach(function(p,i){p=point(p);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y)});
    ctx.strokeStyle=/^#[0-9a-f]{6}$/i.test(l.color)?l.color:'#005CA5';ctx.lineWidth=16;ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash(l.dashed?[24,18]:[]);ctx.stroke();
  });
  ctx.setLineDash([]);
  Object.keys(info.st).forEach(function(key){var st=info.st[key],p=point(st);ctx.beginPath();ctx.arc(p.x,p.y,st.id===s.id?22:12,0,Math.PI*2);ctx.fillStyle='#FFFFFF';ctx.fill();ctx.strokeStyle='#16181D';ctx.lineWidth=st.id===s.id?8:5;ctx.stroke()});
  ctx.beginPath();ctx.arc(540,centerY,38,0,Math.PI*2);ctx.strokeStyle='#16181D';ctx.lineWidth=3;ctx.setLineDash([8,7]);ctx.stroke();ctx.restore();
  ctx.fillStyle='#5A5E66';ctx.font='400 23px Barlow, sans-serif';
  textBlock(ctx,real(s.source)?'Forrás: '+real(s.source):'A teljes hír és a havi térkép: hirjarat.hu',72,1210,936,2,30);
  ctx.fillStyle='#16181D';ctx.font='700 30px Barlow, sans-serif';ctx.fillText('hirjarat.hu',72,1300);
  return canvas;
}
function ensureDialog(){
  if(dialog)return;
  dialog=h('dialog','share-dialog');dialog.setAttribute('aria-labelledby','share-title');
  var header=h('div','share-heading'),title=h('h2',null,'Megosztókártya');title.id='share-title';
  header.appendChild(title);header.appendChild(button('Bezárás',function(){dialog.close()},true));dialog.appendChild(header);
  var img=h('img','share-preview');img.id='share-preview';img.hidden=true;dialog.appendChild(img);
  var actions=h('div','share-actions');
  var share=button('Kép megosztása',function(){
    if(!shareData)return;
    var current=shareData;share.disabled=true;
    navigator.share({files:[current.file],title:current.title,text:current.url}).catch(function(e){if(e.name!=='AbortError')message('Nem sikerült megosztani. Töltsd le a képet, vagy másold a linket.')}).finally(function(){share.disabled=false});
  });share.id='share-native';share.hidden=true;actions.appendChild(share);
  var download=h('a','btn ghost','Kép letöltése');download.id='share-download';download.hidden=true;actions.appendChild(download);dialog.appendChild(actions);
  var label=h('label',null,'Közvetlen link ehhez a hírhez');label.htmlFor='share-url';dialog.appendChild(label);
  var input=h('input');input.id='share-url';input.readOnly=true;input.type='url';dialog.appendChild(input);
  dialog.appendChild(button('Link másolása',function(){
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(input.value).then(function(){message('Link másolva.')},manualCopy);else manualCopy();
    function manualCopy(){input.focus();input.select();message('Jelöld ki és másold ki a fenti linket.')}
  },true));
  var status=h('p','share-message');status.id='share-message';status.setAttribute('role','status');dialog.appendChild(status);
  dialog.addEventListener('close',function(){if(!dialog.open){shareVersion++;shareData=null}});document.body.appendChild(dialog);
}
function message(text){document.getElementById('share-message').textContent=text}
function openShare(id,ed,s,info){
  ensureDialog();var version=++shareVersion;shareData=null;
  document.getElementById('share-url').value=stationUrl(id,s);
  var img=document.getElementById('share-preview'),download=document.getElementById('share-download'),native=document.getElementById('share-native');
  img.hidden=true;img.removeAttribute('src');download.hidden=true;native.hidden=true;native.disabled=false;
  message('A kép készül…');dialog.showModal();
  var ready=document.fonts?Promise.all([document.fonts.load('700 68px "Barlow Condensed"'),document.fonts.load('400 34px Barlow'),document.fonts.load('700 30px Barlow')]).catch(function(){}):Promise.resolve();
  ready.then(function(){
    if(version!==shareVersion||!dialog.open)return;
    var canvas=makeCard(id,ed,s,info),url=canvas.toDataURL('image/png');
    img.src=url;img.alt='Hírjárat megosztókártya: '+s.name;img.hidden=false;
    download.href=url;download.download='hirjarat-'+id+'-'+String(s.id).replace(/[^a-z0-9_-]/gi,'_')+'.png';download.hidden=false;
    message('A kép PNG formátumú. A link közvetlenül ehhez a megállóhoz vezet.');
    canvas.toBlob(function(blob){
      if(!blob||version!==shareVersion||!dialog.open)return;
      var file=new File([blob],download.download,{type:'image/png'});
      shareData={file:file,title:String(s.name).replace(/\n/g,' '),url:stationUrl(id,s)};
      native.hidden=!(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]}));
    },'image/png');
  }).catch(function(){if(version===shareVersion)message('A képet nem sikerült elkészíteni. A hír linkjét továbbra is másolhatod.')});
}
window.HJJourney={setup:setup,step:step,isActive:function(){return !!(state&&state.active)},reset:function(){if(state&&state.active){state.active=false;visit(state.index,false)}},selectCard:function(id){
  if(!state||!state.active)return false;
  var i=state.list.findIndex(function(s){return 'm-'+s.id===id});
  if(i<0)return false;visit(i,true);return true;
}};
})();
