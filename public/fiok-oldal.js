// Fiók oldal: név és értesítő beállítása, mentett megállók, kilépés, fióktörlés.
(function(){
'use strict';
var $=function(id){return document.getElementById(id)};
HJ.me().then(function(u){
  if(!u){$('anon').hidden=false;return}
  // Ha egy megállótól jött belépni, oda visszük vissza.
  var back=null;try{back=localStorage.getItem('hj_return');localStorage.removeItem('hj_return')}catch(e){}
  if(back&&back.startsWith('/')&&!back.startsWith('//')&&!back.includes('\\')&&new URL(back,location.origin).origin===location.origin&&back.indexOf('/belepes')!==0&&back.indexOf('/fiok')!==0){location.replace(back);return}
  $('account').hidden=false;
  $('who').textContent='Belépve: '+(u.email||'Google-fiók')+(u.google?' (Google)':'');
  $('name').value=u.name; renderNewsletter(u.notify, !!u.email);
  $('modLink').hidden=!(u.canEdit||u.canModerate);
  $('editorLink').hidden=!u.canEdit;
  $('moderatorLink').hidden=!(u.canEdit||u.canModerate);
  $('accountsLink').hidden=!u.canModerate;
  $('staffRole').textContent=({admin:'Adminisztrátor',editor:'Szerkesztő',moderator:'Moderátor',editor_moderator:'Szerkesztő és moderátor'})[u.role]||'';
  loadFavs();
});
$('profileForm').addEventListener('submit',function(ev){
  ev.preventDefault();
  HJ.api('/api/me',{method:'PATCH',body:{name:$('name').value}}).then(function(){$('profileMsg').textContent='Elmentve.'},function(e){$('profileMsg').textContent=e.message});
});
function renderNewsletter(subscribed, hasEmail){
  $('notify').checked=false;
  $('newsletterState').textContent=!hasEmail?'A feliratkozáshoz e-mail-cím szükséges.':subscribed?'Feliratkozva.':'Nem vagy feliratkozva.';
  $('newsletterForm').hidden=!hasEmail||subscribed;
  $('unsubscribeBtn').hidden=!subscribed;
}
function changeNewsletter(subscribe){
  $('subscribeBtn').disabled=true;$('unsubscribeBtn').disabled=true;
  $('newsletterMsg').textContent='';
  HJ.api('/api/me/newsletter',{method:'POST',body:{subscribe:subscribe,version:'2026-12-03-v1'}}).then(function(d){
    renderNewsletter(d.subscribed,true);
    $('newsletterMsg').textContent=d.subscribed?'Sikeresen feliratkoztál.':'Sikeresen leiratkoztál.';
  },function(e){$('newsletterMsg').textContent=e.message}).finally(function(){
    $('subscribeBtn').disabled=false;$('unsubscribeBtn').disabled=false;
  });
}
$('newsletterForm').addEventListener('submit',function(ev){ev.preventDefault();if($('notify').checked)changeNewsletter(true)});
$('unsubscribeBtn').addEventListener('click',function(){changeNewsletter(false)});
$('logout').addEventListener('click',function(){HJ.api('/api/auth/logout',{method:'POST'}).then(function(){location.href='/'})});
$('deleteAcc').addEventListener('click',function(){
  if(!confirm('Biztosan törlöd a fiókodat? A hozzászólásaid és a mentett megállóid is törlődnek, és ez nem vonható vissza.'))return;
  HJ.api('/api/me',{method:'DELETE'}).then(function(){alert('A fiókodat töröltük.');location.href='/'},function(e){alert(e.message)});
});
function loadFavs(){
  Promise.all([HJ.api('/api/favorites'),HJ.api('/api/terkep')]).then(function(r){
    var favs=r[0].favorites,eds=r[1].editions||{},ul=$('favs');
    ul.innerHTML='';
    favs.forEach(function(f){
      var ed=eds[f.edition];var st=ed&&(ed.stations||[]).find(function(s){return s.id===f.station});
      if(!st)return;
      var li=document.createElement('li');var a=document.createElement('a');
      a.href='/?ho='+encodeURIComponent(f.edition)+'#m-'+encodeURIComponent(f.station);
      a.textContent=String(st.name||'').replace(/\n/g,' ');
      var meta=document.createElement('span');meta.className='hint';meta.textContent=' · '+ed.year+'. '+String(ed.month||'').toLowerCase()+(st.date?', '+st.date:'');
      li.appendChild(a);li.appendChild(meta);ul.appendChild(li);
    });
    $('favEmpty').hidden=ul.children.length>0;
  },function(){$('favEmpty').hidden=false});
}
})();
