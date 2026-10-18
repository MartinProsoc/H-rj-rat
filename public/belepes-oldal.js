// Belépés oldal: e-mailes belépő link kérése, hibaüzenetek, visszatérési cím megjegyzése.
(function(){
'use strict';
var q=new URLSearchParams(location.search);
var back=q.get('vissza');
if(back&&back.charAt(0)==='/'&&back.charAt(1)!=='/'){try{localStorage.setItem('hj_return',back)}catch(e){}}
var notice=document.getElementById('notice');
function say(t){notice.textContent=t;notice.hidden=false}
var hiba=q.get('hiba');
if(hiba==='lejart')say('Ez a belépő link lejárt vagy már felhasználták. Kérj egy újat.');
if(hiba==='google')say('A Google-belépés nem sikerült. Próbáld újra, vagy lépj be e-maillel.');
HJ.me().then(function(u){if(u)location.replace('/fiok.html')});
var form=document.getElementById('emailForm');
form.addEventListener('submit',function(ev){
  ev.preventDefault();
  var btn=form.querySelector('button');btn.disabled=true;
  var email=document.getElementById('email').value.trim();
  HJ.api('/api/auth/email',{method:'POST',body:{email:email}}).then(function(d){
    if(d.devLink){say('Fejlesztői mód: ');var a=document.createElement('a');a.href=d.devLink;a.textContent='belépő link';notice.appendChild(a);return}
    say('Elküldtük a belépő linket a(z) '+email+' címre. Nézd meg a leveleidet (a spam mappát is).');
    form.hidden=true;
  },function(e){say(e.message)}).then(function(){btn.disabled=false});
});
})();
