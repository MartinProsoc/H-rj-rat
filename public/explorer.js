// Egyetlen élő hírkártyát mozgatunk: a fiók-, megosztás- és jelentéskezelők megmaradnak.
(function(){
'use strict';
var $=function(id){return document.getElementById(id)},h=HJMap.h,state=null,scale=1,opener=null;
if(!$('explorer'))return;
var sheet=$('explorerStory'),head=sheet.querySelector('.explorer-story-head'),handle=$('explorerHandle');
var drag=null,ignoreClick=false,locked=[],pageOverflow='';
function expanded(on){
  if(on&&window.innerWidth>1000)return;
  var was=sheet.classList.contains('sheet-expanded');
  sheet.classList.toggle('sheet-expanded',on);handle.setAttribute('aria-expanded',String(on));
  handle.setAttribute('aria-label',on?'Hírpanel visszaállítása félképernyőre':'Hírpanel nagyítása teljes képernyőre');
  if(on===was)return;
  if(on){
    sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');
    pageOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
    // A teljes képernyős panel mögötti oldal nem fogadhat fókuszt; a meglévő jelentés/megosztás dialógusok elérhetők maradnak.
    for(var node=sheet;node.parentElement&&node!==document.body;node=node.parentElement){
      Array.from(node.parentElement.children).forEach(function(sibling){if(sibling!==node&&sibling.tagName!=='DIALOG'&&!sibling.inert){sibling.inert=true;locked.push(sibling)}});
    }
  }else{
    sheet.removeAttribute('role');sheet.removeAttribute('aria-modal');
    locked.forEach(function(node){node.inert=false});locked=[];document.body.style.overflow=pageOverflow;
  }
}
function endDrag(){
  var previous=drag;drag=null;sheet.classList.remove('sheet-dragging');sheet.style.removeProperty('height');sheet.style.removeProperty('transform');
  if(previous&&previous.capture.hasPointerCapture(previous.id))previous.capture.releasePointerCapture(previous.id);
}
function resetSheet(){endDrag();expanded(false)}
function restore(){
  if(!state||!state.card)return;
  state.placeholder.replaceWith(state.card);state.card.classList.remove('explorer-selected');
  state.card=null;state.placeholder=null;
}
function reset(){resetSheet();restore();state=null;$('explorerStory').hidden=true;$('explorerEntry').hidden=true;zoom(1)}
function visible(){return state.list.filter(function(s){return !state.line||(state.info.mem[s.id]||[]).indexOf(state.line)>=0})}
function highlight(){
  $('map').querySelectorAll('a.stn').forEach(function(a){
    var current=(a.getAttribute('href')||'')==='#m-'+state.selected;
    a.classList.toggle('explorer-current',current);
    if(current)a.setAttribute('aria-current','true');else if(!(window.HJJourney&&HJJourney.isActive()))a.removeAttribute('aria-current');
  });
}
function select(id,focus,update){
  if(!state)return false;
  var s=state.list.find(function(item){return String(item.id)===String(id)});if(!s)return false;
  restore();state.selected=String(s.id);
  var card=$('m-'+s.id);if(!card)return false;
  var placeholder=h('div','explorer-placeholder');
  var link=h('a',null,String(s.name).replace(/\n/g,' ')+' →');link.href='#m-'+s.id;
  link.addEventListener('click',function(e){if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();select(s.id,true,true)});
  placeholder.appendChild(h('p','hint','A térkép mellett olvasod'));placeholder.appendChild(link);
  card.before(placeholder);state.placeholder=placeholder;state.card=card;
  card.hidden=false;card.classList.add('explorer-selected');$('explorerStoryBody').appendChild(card);
  $('explorerStory').hidden=false;
  zoom(scale);
  var items=visible(),index=items.findIndex(function(item){return String(item.id)===String(s.id)});
  $('explorerProgress').textContent=(index<0?'Másik téma':(index+1)+' / '+items.length+' megálló')+(window.HJJourney&&HJJourney.isActive()?' · Vezetett utazás':'');
  $('explorerPrev').disabled=index<=0;$('explorerNext').disabled=index<0||index>=items.length-1;
  highlight();
  if(update){var u=new URL(location.href);u.searchParams.set('ho',state.id);u.hash='m-'+s.id;history.replaceState(history.state,'',u)}
  if(focus){var title=card.querySelector('h3');title.tabIndex=-1;title.focus({preventScroll:true});$('explorerStoryBody').scrollTop=0}
  return true;
}
function close(returnFocus){
  if(!state)return;
  resetSheet();
  var target=opener&&opener.isConnected?opener:Array.from($('map').querySelectorAll('a.stn')).find(function(a){return a.getAttribute('href')==='#m-'+state.selected});
  if(window.HJJourney)HJJourney.reset();
  restore();state.selected=null;$('explorerStory').hidden=true;highlight();
  zoom(scale);
  if(returnFocus!==false&&target)target.focus({preventScroll:true});
}
function filter(line){
  if(!state)return;state.line=line;
  var items=visible();
  if(!items.length){close();return}
  if(window.innerWidth<=1000&&!state.selected)return;
  var s=items.find(function(s){return String(s.id)===state.selected})||items[0];select(s.id,false,false);
}
function zoom(value){
  scale=Math.max(1,Math.min(3,value));
  var map=$('map'),svg=map.querySelector('svg[role="group"]');
  if(svg){var vb=svg.viewBox.baseVal,aspect=vb.width/vb.height;
    var mobile=window.innerWidth<=1000;
    var bounds=map.getBoundingClientRect(),width=Math.floor(bounds.width);
    var base=mobile?Math.min(width-16,(Math.floor(bounds.height)-80)*aspect):width;
    if(!mobile){if($('explorerStory').hidden)base=Math.min(base,(Math.floor(window.innerHeight*.8)-1)*aspect);map.style.setProperty('--map-height',Math.ceil(base/aspect)+'px')}
    svg.style.width=(scale*base)+'px';svg.style.height=(scale*base/aspect)+'px';
  }
  $('mapZoomReset').textContent=window.innerWidth<=1000&&scale===1?'Teljes térkép':Math.round(scale*100)+'%';$('mapZoomOut').disabled=scale===1;$('mapZoomIn').disabled=scale===3;
}
function setup(id,ed,list,info){
  state={id:id,list:list,info:info,line:null,selected:null};
  $('explorerEntry').hidden=!list.length;
  var tools=document.querySelector('.reader-tools');if(tools)$('explorerJourney').appendChild(tools);
  var featured=$('explorerFeatured');featured.replaceChildren();
  var first=list.find(function(s){return s.star||s.breaking})||list[list.length-1];
  if(first){var b=h('button','explorer-featured');b.type='button';b.append(h('span',null,first.star||first.breaking?'Kiemelt történet':'A hónap legutóbbi híre'),h('strong',null,String(first.name).replace(/\n/g,' ')));b.addEventListener('click',function(){opener=b;if(window.HJReader)HJReader.resetFilter();select(first.id,true,true)});featured.appendChild(b)}
  var hash='';try{hash=decodeURIComponent(location.hash.slice(1))}catch(e){}
  var linked=hash.indexOf('m-')===0&&list.some(function(s){return 'm-'+s.id===hash});
  if(list.length&&(linked||window.innerWidth>1000))select(linked?hash.slice(2):list[0].id,false,false);
  zoom(1);
}
$('map').addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a.stn');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();opener=a;var id=(a.getAttribute('href')||'').slice(3);
  if(state&&state.line&&(state.info.mem[id]||[]).indexOf(state.line)<0)HJReader.resetFilter();
  if(window.HJJourney&&HJJourney.selectCard('m-'+id))return;
  select(id,true,true);
});
$('explorerClose').addEventListener('click',close);
// A húzás után generált kattintás nem aktiválhatja újra a fogantyút vagy az alatta lévő linket.
document.addEventListener('pointerdown',function(){ignoreClick=false},true);
document.addEventListener('click',function(e){if(e.detail&&ignoreClick){ignoreClick=false;e.preventDefault();e.stopImmediatePropagation()}},true);
handle.addEventListener('click',function(){expanded(!sheet.classList.contains('sheet-expanded'))});
handle.addEventListener('keydown',function(e){if(e.key==='ArrowUp'){e.preventDefault();expanded(true)}else if(e.key==='ArrowDown'){e.preventDefault();close()}});
head.addEventListener('pointerdown',function(e){
  var button=e.target.closest('button,a,input,select,textarea');
  if(window.innerWidth>1000||sheet.hidden||!e.isPrimary||e.button!==0||(button&&button!==handle)||drag)return;
  var capture=button||head;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now(),height:sheet.getBoundingClientRect().height,axis:null,capture:capture};capture.setPointerCapture(e.pointerId);
});
head.addEventListener('pointermove',function(e){
  if(!drag||e.pointerId!==drag.id)return;
  var dy=e.clientY-drag.y,dx=e.clientX-drag.x;
  if(!drag.axis&&Math.max(Math.abs(dy),Math.abs(dx))>8)drag.axis=Math.abs(dy)>Math.abs(dx)?'y':'x';
  if(drag.axis!=='y')return;
  e.preventDefault();sheet.classList.add('sheet-dragging');
  sheet.style.height=Math.min(window.innerHeight,drag.height+Math.max(0,-dy))+'px';sheet.style.transform='translateY('+Math.max(0,dy)+'px)';
});
head.addEventListener('pointerup',function(e){
  if(!drag||e.pointerId!==drag.id)return;
  var dy=e.clientY-drag.y,elapsed=Math.max(1,performance.now()-drag.time),vertical=drag.axis==='y',tap=!drag.axis&&drag.capture===handle;
  var commit=vertical&&(Math.abs(dy)>=64||(Math.abs(dy)>=20&&Math.abs(dy)/elapsed>=.45));
  ignoreClick=!!drag.axis||tap;
  endDrag();if(commit){if(dy<0)expanded(true);else close()}else if(tap)expanded(!sheet.classList.contains('sheet-expanded'));
});
head.addEventListener('pointercancel',endDrag);head.addEventListener('lostpointercapture',function(){if(drag)endDrag()});
document.addEventListener('keydown',function(e){
  if(sheet.hidden||!$('zoom').hidden||document.querySelector('dialog[open]'))return;
  if(e.key==='Escape')close();
  if(e.key==='Tab'&&sheet.classList.contains('sheet-expanded')){
    var focusable=Array.from(sheet.querySelectorAll('button:not(:disabled),a[href],input,textarea,select,summary')).filter(function(el){return el.getClientRects().length}),i=focusable.indexOf(document.activeElement);
    if(e.shiftKey&&i<=0){e.preventDefault();focusable[focusable.length-1].focus()}else if(!e.shiftKey&&i===focusable.length-1){e.preventDefault();focusable[0].focus()}
  }
});
['Prev','Next'].forEach(function(dir){$('explorer'+dir).addEventListener('click',function(){
  if(!state)return;var items=visible(),i=items.findIndex(function(s){return String(s.id)===state.selected}),s=items[i+(dir==='Next'?1:-1)];
  if(!s)return;if(window.HJJourney&&HJJourney.selectCard('m-'+s.id))return;select(s.id,true,true);
})});
$('mapZoomIn').addEventListener('click',function(){zoom(scale+.5)});
$('mapZoomOut').addEventListener('click',function(){zoom(scale-.5)});
$('mapZoomReset').addEventListener('click',function(){zoom(1);$('map').scrollTo(0,0)});
window.addEventListener('hashchange',function(){var hash;try{hash=decodeURIComponent(location.hash.slice(1))}catch(e){return}if(hash.indexOf('m-')===0)select(hash.slice(2),false,false)});
window.addEventListener('resize',function(){endDrag();if(window.innerWidth>1000)expanded(false);zoom(scale)});
document.addEventListener('focusin',function(e){
  if(window.innerWidth<=1000&&!sheet.hidden&&!sheet.contains(e.target)&&!e.target.closest('dialog,.zoom')){
    if(sheet.classList.contains('sheet-expanded'))handle.focus({preventScroll:true});else close(false);
  }
});
window.HJExplorer={setup:setup,reset:reset,select:select,filter:filter};
})();
