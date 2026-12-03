// Belépés oldal: e-mailes belépő link kérése, hibaüzenetek, visszatérési cím megjegyzése.
(function(){
'use strict';
var q=new URLSearchParams(location.search);
var back=q.get('vissza');
if(back&&back.startsWith('/')&&!back.startsWith('//')&&!back.includes('\\')&&new URL(back,location.origin).origin===location.origin){try{localStorage.setItem('hj_return',back)}catch(e){}}
var notice=document.getElementById('notice');
function say(t){notice.textContent=t;notice.hidden=false}
var hiba=q.get('hiba');
if(hiba==='lejart')say('Ez a belépő link lejárt vagy már felhasználták. Kérj egy újat.');
if(hiba==='tiltott')say('A fiókod fel van függesztve vagy ki van tiltva. Kapcsolat: support@hirjarat.hu.');
if(hiba==='google')say('A Google-belépés nem sikerült. Próbáld újra, vagy lépj be e-maillel.');
// A levélben kapott belépő link ide hoz (#belepo=…); a belépés csak a gombnyomásra történik meg,
// hogy a levelezők automatikus linkellenőrzése ne használja el a linket.
var m=/^#belepo=([A-Za-z0-9_-]+)$/.exec(location.hash);
if(m){
  var token=m[1];
  history.replaceState(null,'',location.pathname+location.search);
  document.getElementById('loginBox').hidden=true;
  var box=document.getElementById('confirmBox');box.hidden=false;
  var go=document.getElementById('confirmBtn');
  go.addEventListener('click',function(){
    go.disabled=true;
    HJ.api('/api/auth/email/verify',{method:'POST',body:{token:token}}).then(function(d){location.replace(d.securityRequired?'/biztonsag.html':'/fiok.html')},function(e){
      go.disabled=false;box.hidden=true;document.getElementById('loginBox').hidden=false;say(e.message);
    });
  });
}else if(q.get('ujra')!=='1')HJ.me().then(function(u){if(u)location.replace('/fiok.html')});
var form=document.getElementById('emailForm');
form.addEventListener('submit',function(ev){
  ev.preventDefault();
  var btn=form.querySelector('button');btn.disabled=true;
  var email=document.getElementById('email').value.trim();
  HJ.api('/api/auth/email',{method:'POST',body:{email:email}}).then(function(d){
    say('Elküldtük a belépő linket a(z) '+email+' címre. Nézd meg a leveleidet (a spam mappát is).');
    form.hidden=true;
  },function(e){say(e.message)}).then(function(){btn.disabled=false});
});
})();
