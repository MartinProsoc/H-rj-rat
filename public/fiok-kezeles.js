(function(){
'use strict';
const $=id=>document.getElementById(id);
const labels={reader:'Olvasó',editor:'Szerkesztő',moderator:'Moderátor',editor_moderator:'Szerkesztő és moderátor',admin:'Adminisztrátor'};
const api='/api/admin/accounts';
const el=(tag,cls,t)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(t!=null)e.textContent=t;return e};
const btn=(t,fn,cls='btn ghost')=>{const b=el('button',cls,t);b.type='button';b.onclick=fn;return b};
let user,offset=0,query='',generation=0,selected=null,action='',busy=false;
const list=$('accountList'),status=$('accountsStatus'),dialog=$('accountDialog'),form=$('sanctionForm');
function restricted(a){return a.blockedUntil===-1||a.blockedUntil>Date.now()}
function state(a){return a.blockedUntil===-1?'Kitiltva':restricted(a)?'Felfüggesztve '+HJ.fmtDate(a.blockedUntil)+'-ig':'Aktív'}
async function load(){
  const g=++generation;status.textContent='Betöltés…';
  $('accountPrev').disabled=$('accountNext').disabled=true;
  try{
    const d=await HJ.api(api+'?'+new URLSearchParams({q:query,offset:String(offset)}));
    if(g!==generation)return;
    list.replaceChildren();status.textContent=d.accounts.length?'Találatok: '+(offset+1)+'–'+(offset+d.accounts.length):'Nincs ilyen fiók.';
    $('accountPrev').disabled=offset===0;$('accountNext').disabled=!d.more;
    for(const a of d.accounts){
      const li=el('li','card'),name=el('h3',null,a.name);
      const meta=el('p','hint',labels[a.role]+' · '+state(a));
      li.append(name,meta,el('p','hint','Azonosító: '+a.id));
      if(a.email)li.append(el('p','hint',a.email));
      if(restricted(a)&&a.reason)li.append(el('p',null,'Indoklás: '+a.reason));
      if(a.manageable){
        const row=el('div','row');
        if(user.admin){
          const label=el('label',null,'Szerepkör '),select=el('select');
          select.setAttribute('aria-label','Szerepkör: '+a.name);
          for(const [key,value] of Object.entries(labels)){if(key!=='admin')select.add(new Option(value,key))}
          select.value=a.role;label.append(select);row.append(label,btn('Szerepkör mentése',async()=>{
            if(select.value===a.role)return;
            if(!confirm(a.name+' új szerepköre: '+labels[select.value]+'?'))return;
            await change(a,{action:'role',role:select.value});
          }));
        }
        if(restricted(a))row.append(btn('Korlátozás feloldása',async()=>{if(confirm('Feloldod '+a.name+' korlátozását?'))await change(a,{action:'restore'})}));
        else row.append(btn('Felfüggesztés',()=>open(a,'suspend')));
        if(a.blockedUntil!==-1)row.append(btn('Kitiltás',()=>open(a,'ban'),'btn danger'));
        li.append(row);
      }else li.append(el('p','hint','Védett fiók vagy saját profil.'));
      list.append(li);
    }
  }catch(e){if(g===generation)status.textContent=e.message}
}
async function change(a,body){
  if(busy)return;busy=true;status.textContent='Mentés…';
  try{await HJ.api(api+'/'+encodeURIComponent(a.id),{method:'PATCH',body:{...body,revision:a.revision}});await load();status.textContent='Módosítás elmentve.'}
  catch(e){await load();status.textContent=e.message}
  finally{busy=false}
}
function open(a,kind){
  if(busy)return;selected=a;action=kind;form.reset();
  $('sanctionTitle').textContent=(kind==='ban'?'Kitiltás: ':'Felfüggesztés: ')+a.name;
  $('durationField').hidden=kind==='ban';$('sanctionStatus').textContent='';dialog.showModal();
}
$('sanctionCancel').onclick=()=>{if(!busy)dialog.close()};
form.onsubmit=async e=>{
  e.preventDefault();if(!selected||busy)return;
  const reason=$('sanctionReason').value.trim();if(!reason){$('sanctionStatus').textContent='Adj meg indoklást.';return}
  busy=true;form.querySelectorAll('button').forEach(b=>b.disabled=true);
  try{
    await HJ.api(api+'/'+encodeURIComponent(selected.id),{method:'PATCH',body:{action,reason,days:Number($('sanctionDays').value),revision:selected.revision}});
    dialog.close();await load();status.textContent='A korlátozás életbe lépett.';
  }catch(e){$('sanctionStatus').textContent=e.message}
  finally{busy=false;form.querySelectorAll('button').forEach(b=>b.disabled=false)}
};
dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
$('accountSearch').onsubmit=e=>{e.preventDefault();query=$('accountQuery').value.trim();offset=0;load()};
$('accountPrev').onclick=()=>{offset=Math.max(0,offset-50);load()};
$('accountNext').onclick=()=>{offset+=50;load()};
HJ.me().then(async u=>{
  user=u;if(!u)return;
  $('staffStatus').textContent=labels[u.role]||'';
  $('staffEditorLink').hidden=!u.canEdit;
  if(!u.canModerate)return;
  $('accountsSection').hidden=false;
  if(u.admin)$('accountQuery').placeholder='Név, e-mail vagy azonosító';
  load();
  if(!u.admin)return;
  const check=$('preapproval'),msg=$('preapprovalStatus');
  $('preapprovalBox').hidden=false;check.disabled=true;
  try{const d=await HJ.api(api+'/settings');check.checked=d.preapprove;check.disabled=false}
  catch(e){msg.textContent=e.message}
  check.onchange=async()=>{
    const desired=check.checked;check.disabled=true;
    try{await HJ.api(api+'/settings',{method:'PUT',body:{preapprove:desired}});msg.textContent='Beállítás mentve.'}
    catch(e){check.checked=!desired;msg.textContent=e.message}
    finally{check.disabled=false}
  };
});
})();
