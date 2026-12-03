(function(){
'use strict';
const $=id=>document.getElementById(id),root='/api/auth/security';
let current=null,busy=false,replacing=false;
function status(s){$('securityStatus').textContent=s}
function show(id,on){$(id).hidden=!on}
function action(path,body){return HJ.api(root+path,{method:'POST',body})}
function hideAll(){for(const id of ['securityLogin','securitySetup','securityVerify','recoveryBox','securitySettings'])show(id,false)}
function goAccount(){try{if(localStorage.getItem('hj_return')==='/biztonsag.html')localStorage.removeItem('hj_return')}catch(e){}location.replace('/fiok.html')}
function load(){HJ.api(root).then(d=>{
 current=d;replacing=false;hideAll();
 if(!d.ready&&(!d.verified||!d.enabled)){status('A biztonsági titkosítás még nincs beállítva. Kérd az üzemeltető segítségét.');if(!d.verified){show('securityLogin',true);return}}
 else status(d.required?'Munkatársi fióknál a kétlépcsős azonosítás kötelező.':'A kétlépcsős azonosítás olvasói fióknál választható.');
 if(!d.verified){
  if(!d.fresh){show('securityLogin',true);return}
  show(d.enabled?'securityVerify':'securitySetup',true);return;
 }
 show('securitySettings',true);
 $('securityInfo').textContent=d.enabled?'Bekapcsolva · '+d.recoveryCount+' fel nem használt helyreállítási kód.':'Kikapcsolva.';
 show('securitySetup',!d.enabled&&d.fresh&&d.ready);
 show('freshHint',!d.fresh);
 show('disableForm',d.enabled&&d.fresh&&!d.required);
 show('rotateForm',d.enabled&&d.fresh);
 show('replaceAuthenticator',d.enabled&&d.fresh&&d.ready);
 loadSessions();
},e=>{hideAll();status(e.message);show('securityLogin',true)})}
function run(button,fn){if(busy)return;busy=true;button.disabled=true;Promise.resolve().then(fn).catch(e=>status(e.message)).finally(()=>{busy=false;button.disabled=false})}
$('setupStart').onclick=()=>run($('setupStart'),async()=>{const d=await action('/setup',{replace:replacing});$('setupKey').textContent=d.secret;window.HJTotpQR.draw($('setupQr'),d.uri);$('setupApp').href=d.uri;show('setupKeyBox',true);status('Add hozzá a kulcsot a hitelesítő alkalmazásodhoz.');});
$('replaceAuthenticator').onclick=()=>{if(!confirm('Az új hitelesítő megerősítésekor a korábbi kulcs, a helyreállítási kódok és a többi munkamenet érvénytelenné válik. Folytatod?'))return;replacing=true;show('securitySetup',true);$('setupStart').scrollIntoView({block:'center'});};
function codes(d){hideAll();$('setupQr').getContext('2d').clearRect(0,0,$('setupQr').width,$('setupQr').height);$('setupKey').textContent='';$('setupApp').removeAttribute('href');$('setupForm').reset();$('recoveryCodes').textContent=d.codes.join('\n');$('codesSaved').checked=false;$('codesContinue').disabled=true;show('recoveryBox',true);status('A kódok elkészültek. Mentsd el őket, mielőtt továbblépsz.')}
$('setupForm').onsubmit=e=>{e.preventDefault();run(e.currentTarget.querySelector('button'),async()=>codes(await action('/confirm',{code:$('setupForm').elements.code.value})))};
$('verifyForm').onsubmit=e=>{e.preventDefault();run(e.currentTarget.querySelector('button'),async()=>{await action('/verify',{code:$('verifyForm').elements.code.value});goAccount()})};
$('rotateForm').onsubmit=e=>{e.preventDefault();if(!confirm('A korábbi helyreállítási kódok érvénytelenek lesznek. Folytatod?'))return;run(e.currentTarget.querySelector('button'),async()=>codes(await action('/recovery',{code:$('rotateForm').elements.code.value})))};
$('disableForm').onsubmit=e=>{e.preventDefault();if(!confirm('Kikapcsolod a kétlépcsős azonosítást és kilépsz minden eszközről?'))return;run(e.currentTarget.querySelector('button'),async()=>{await action('/disable',{code:$('disableForm').elements.code.value});location.replace('/belepes.html')})};
$('copyCodes').onclick=()=>navigator.clipboard.writeText($('recoveryCodes').textContent).then(()=>status('Másolva. Beillesztés után töröld a vágólapot.'),()=>status('A másolás nem sikerült, mentsd el kézzel.'));
$('codesSaved').onchange=()=>{$('codesContinue').disabled=!$('codesSaved').checked};
$('codesContinue').onclick=()=>{if(!$('codesSaved').checked)return;$('recoveryCodes').textContent='';goAccount()};
$('securityLogout').onclick=()=>run($('securityLogout'),async()=>{await HJ.api('/api/auth/logout',{method:'POST'});location.replace('/')});
function el(tag,t){const n=document.createElement(tag);if(t!=null)n.textContent=t;return n}
function loadSessions(){HJ.api(root+'/sessions').then(d=>{$('sessionList').replaceChildren();for(const s of d.sessions){const li=el('li');li.className='card';li.append(el('b',s.device+(s.current?' · Jelenlegi eszköz':'')),el('p',s.createdAt?'Belépés: '+HJ.fmtDate(s.createdAt):'Korábbi munkamenet'),el('p','Lejárat: '+new Date(s.expiresAt).toLocaleString('hu-HU')));if(s.id&&!s.current){const b=el('button','Kijelentkeztetés');b.type='button';b.className='btn ghost';b.onclick=()=>run(b,async()=>{await action('/revoke',{id:s.id});loadSessions()});li.append(b)}$('sessionList').append(li)}},e=>status(e.message))}
$('revokeOthers').onclick=()=>{if(confirm('Minden más eszköz munkamenetét lezárod?'))run($('revokeOthers'),async()=>{await action('/revoke',{others:true});loadSessions();status('A többi munkamenetet lezártuk.')})};
load();
})();