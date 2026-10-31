(function(){
'use strict';
var KEY='hj-kuldes';
var notice=document.getElementById('notice');
var match=String(location.hash||'').match(/(?:^|[#&])kuldes=([0-9]+\.[A-Za-z0-9_-]+)/);
if(!match){
  notice.textContent='Nem találtam átvehető térképet a hivatkozásban.';
  return;
}
if(match[1].length>400000){
  notice.textContent='A küldött térkép túl nagy.';
  return;
}
try{
  localStorage.setItem(KEY,match[1]);
  history.replaceState(null,'',location.pathname+location.search);
  location.replace('/belepes.html?vissza='+encodeURIComponent('/kiadas.html'));
}catch(e){
  notice.textContent='Nem sikerült elmenteni az átadott térképet ezen az eszközön.';
}
})();
