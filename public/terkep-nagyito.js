// Teljes képernyős térkép: az egész térkép kifér a képernyőre, a + és − gombbal nagyítható,
// húzással (telefonon ujjal) mozgatható. A telefon „vissza” gombja is bezárja.
(function(){
'use strict';
var $=function(id){return document.getElementById(id)};
var btn=$('zoomBtn'),zoom=$('zoom'),box=$('zoomBox'),map=$('map');
if(!btn||!zoom)return;
var STEPS=[1,1.5,2,3,4],step=0,svg=null,aspect=1,opener=null;

// A gomb csak akkor látszik, ha van kirajzolt térkép.
function available(){btn.hidden=!map.querySelector('svg[role="group"]')}
new MutationObserver(available).observe(map,{childList:true});available();

function size(keepCenter){
  if(!svg)return;
  var cx=keepCenter&&box.scrollWidth?(box.scrollLeft+box.clientWidth/2)/box.scrollWidth:.5;
  var cy=keepCenter&&box.scrollHeight?(box.scrollTop+box.clientHeight/2)/box.scrollHeight:.5;
  var base=Math.min(box.clientWidth,box.clientHeight*aspect),w=base*STEPS[step];
  svg.style.width=w+'px';svg.style.height=w/aspect+'px';
  box.scrollLeft=cx*box.scrollWidth-box.clientWidth/2;box.scrollTop=cy*box.scrollHeight-box.clientHeight/2;
  $('zoomLvl').textContent=Math.round(STEPS[step]*100)+'%';
  $('zoomOut').disabled=step===0;$('zoomIn').disabled=step===STEPS.length-1;
}
function open(){
  var src=map.querySelector('svg[role="group"]');if(!src)return;
  opener=document.activeElement;
  svg=src.cloneNode(true);
  var vb=svg.viewBox.baseVal;aspect=vb&&vb.height?vb.width/vb.height:1;
  box.innerHTML='';box.appendChild(svg);step=window.innerWidth<=600?2:0;
  zoom.hidden=false;document.body.style.overflow='hidden';
  size(false);$('zoomClose').focus();
  try{history.pushState({hjZoom:1},'')}catch(e){}
}
function close(fromHistory){
  if(zoom.hidden)return;
  zoom.hidden=true;document.body.style.overflow='';box.innerHTML='';svg=null;
  if(!fromHistory&&history.state&&history.state.hjZoom)history.back();
  if(opener&&opener.focus)opener.focus();
}
btn.addEventListener('click',open);
$('zoomClose').addEventListener('click',function(){close(false)});
$('zoomIn').addEventListener('click',function(){if(step<STEPS.length-1){step++;size(true)}});
$('zoomOut').addEventListener('click',function(){if(step>0){step--;size(true)}});
window.addEventListener('popstate',function(){close(true)});
window.addEventListener('resize',function(){size(true)});
document.addEventListener('keydown',function(e){
  if(zoom.hidden)return;
  if(e.key==='Escape')close(false);
  // A Tab a nagyítón belül marad (gombok és megállók között körbe).
  if(e.key==='Tab'){
    var f=[].slice.call(zoom.querySelectorAll('button:not(:disabled),a[href]')),i=f.indexOf(document.activeElement);
    if(!f.length)return;
    if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}
    else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}
  }
});
// Megállóra koppintva bezárjuk, és a lap a hírhez ugrik.
box.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a');if(!a)return;
  e.preventDefault();var id=(a.getAttribute('href')||'').slice(1);
  close(false);
  setTimeout(function(){if(window.HJJourney&&HJJourney.selectCard(id))return;if(window.HJExplorer&&HJExplorer.select(id.slice(2),true,true))return;var t=document.getElementById(id);if(t){history.replaceState(null,'','#'+id);t.scrollIntoView()}},50);
});
// Egérrel húzva is mozgatható (telefonon az ujj magától görget).
var drag=null;
box.addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse')return;drag={x:e.clientX,y:e.clientY,l:box.scrollLeft,t:box.scrollTop,moved:false}});
window.addEventListener('pointermove',function(e){if(!drag)return;var dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;box.scrollLeft=drag.l-dx;box.scrollTop=drag.t-dy});
window.addEventListener('pointerup',function(){setTimeout(function(){drag=null},0)});
box.addEventListener('click',function(e){if(drag&&drag.moved){e.preventDefault();e.stopImmediatePropagation()}},true);
})();
