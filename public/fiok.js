// Közös fiók-segéd: bejelentkezett felhasználó lekérése, API-hívások, a fejléc „Belépés” linkje.
(function(){
'use strict';
function api(path,opts){
  opts=opts||{};
  var init={method:opts.method||'GET',credentials:'same-origin',headers:{}};
  if(opts.body!==undefined){init.headers['content-type']='application/json';init.body=JSON.stringify(opts.body)}
  return fetch(path,init).then(function(r){
    return r.json().catch(function(){return {}}).then(function(d){
      if(!r.ok){var e=new Error(d.error||'Valami hiba történt. Próbáld újra.');e.status=r.status;throw e}
      return d;
    });
  });
}
// A főoldalba a szerver beleteszi a kezdő adatokat (térkép, belépett felhasználó stb.), így ezeket nem kell külön lekérni.
var boot=null;
try{var el=document.getElementById('kezdoAdat');if(el)boot=JSON.parse(el.textContent)}catch(e){}
var meP=boot&&'user' in boot?Promise.resolve(boot.user):null;
function me(refresh){
  if(!meP||refresh)meP=api('/api/me').then(function(d){return d.user},function(){return null});
  return meP;
}
// A belépés után ide térünk vissza (pl. ahhoz a megállóhoz, ahol kommentelni akart).
function loginUrl(hash){
  return '/belepes.html?vissza='+encodeURIComponent(location.pathname+location.search+(hash||location.hash));
}
function fmtDate(ms){
  try{return new Date(ms).toLocaleString('hu-HU',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}catch(e){return ''}
}
window.HJ={boot:boot,api:api,me:me,loginUrl:loginUrl,fmtDate:fmtDate};

document.addEventListener('DOMContentLoaded',function(){
  var a=document.getElementById('navAccount');if(!a)return;
  a.href=loginUrl();
  me().then(function(u){if(u){a.textContent=u.name;a.href='/fiok.html'}});
});
})();
