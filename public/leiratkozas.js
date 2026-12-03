// Leiratkozás oldal: a levélben kapott linkkel, belépés nélkül kikapcsolja a havi értesítőt.
(function(){
'use strict';
var t=new URLSearchParams(location.search).get('t')||'';
var btn=document.getElementById('unsubBtn'),notice=document.getElementById('notice');
function say(m){notice.textContent=m;notice.hidden=false}
if(!t){btn.hidden=true;say('Ez a leiratkozó link hiányos. Nyisd meg újra a levélből, vagy kapcsold ki az értesítőt a fiókodban.');return}
btn.addEventListener('click',function(){
  btn.disabled=true;
  HJ.api('/api/leiratkozas?t='+encodeURIComponent(t),{method:'POST'}).then(function(){
    btn.hidden=true;document.getElementById('ask').hidden=true;
    say('Kész, leiratkoztál a havi térkép értesítőjéről. A fiókkal és az adatkezeléssel kapcsolatos szükséges leveleket továbbra is megkaphatod.');
  },function(e){btn.disabled=false;say(e.message)});
});
})();
