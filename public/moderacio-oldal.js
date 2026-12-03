// Moderálás: jelentett és friss hozzászólások elrejtése, visszaállítása, törlése.
(function(){
'use strict';
var list=document.getElementById('list'),notice=document.getElementById('notice');
function say(t){notice.textContent=t;notice.hidden=false}
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function load(){
  HJ.api('/api/admin/comments').then(function(d){
    list.innerHTML='';
    if(!d.comments.length)say('Még nincs hozzászólás.');
    d.comments.forEach(function(c){
      var li=el('li','card'+(c.hidden?' muted':''));
      var meta=el('p','cmeta');
      meta.appendChild(el('b',null,c.name));
      meta.appendChild(document.createTextNode((c.email?' ('+c.email+')':'')+' · '+HJ.fmtDate(c.createdAt)+' · '+c.edition+' / '));
      var a=el('a',null,'megálló');a.href='/?ho='+encodeURIComponent(c.edition)+'#m-'+encodeURIComponent(c.station);meta.appendChild(a);
      li.appendChild(meta);
      if(c.flagged)li.appendChild(el('p','flag','A szűrő visszatartotta: '+c.flagged));
      if(c.reports)li.appendChild(el('p','flag',c.reports+' jelentés'));
      if(c.hidden&&!c.flagged)li.appendChild(el('p','flag','Elrejtve'));
      li.appendChild(el('p','cbody',c.body));
      var row=el('div','row');
      var hide=el('button','btn ghost',c.flagged?'Megjelenhet':c.hidden?'Visszaállítás':'Elrejtés');hide.type='button';
      hide.addEventListener('click',function(){HJ.api('/api/admin/comments/'+c.id,{method:'PATCH',body:{hidden:!c.hidden}}).then(load,function(e){alert(e.message)})});
      var keep=el('button','btn ghost','Rendben van');keep.type='button';keep.hidden=!c.reports||c.hidden;
      keep.addEventListener('click',function(){HJ.api('/api/admin/comments/'+c.id,{method:'PATCH',body:{hidden:false}}).then(load,function(e){alert(e.message)})});
      var del=el('button','btn danger','Törlés');del.type='button';
      del.addEventListener('click',function(){if(confirm('Végleg törlöd?'))HJ.api('/api/comments/'+c.id,{method:'DELETE'}).then(load,function(e){alert(e.message)})});
      row.appendChild(hide);row.appendChild(keep);row.appendChild(del);if(c.userId){var profile=el('a','btn ghost','Fiók kezelése');profile.href='#accountsSection';profile.addEventListener('click',function(){var q=document.getElementById('accountQuery');q.value=c.userId;document.getElementById('accountSearch').requestSubmit()});row.appendChild(profile)}li.appendChild(row);
      list.appendChild(li);
    });
  },function(e){say(e.status===403?'Ehhez moderátori jogosultság kell.':e.message)});
}
HJ.me().then(function(u){if(u&&u.canModerate){document.getElementById('commentsSection').hidden=false;load()}});
function loadNewsReports(){
  HJ.api('/api/admin/news-reports').then(function(d){
    var ul=document.getElementById('newsReports');ul.innerHTML='';
    document.getElementById('newsReportState').textContent=d.reports.length?'':'Nincs nyitott hibajelzés.';
    d.reports.forEach(function(r){
      var li=el('li','card'),a=el('a',null,r.edition+' / '+r.station);a.href='/?ho='+encodeURIComponent(r.edition)+'#m-'+encodeURIComponent(r.station);
      var done=el('button','btn ghost','Megoldva');done.type='button';
      done.addEventListener('click',function(){done.disabled=true;HJ.api('/api/admin/news-reports',{method:'PATCH',body:{id:r.id}}).then(loadNewsReports,function(e){done.disabled=false;document.getElementById('newsReportState').textContent=e.message})});
      li.append(a,el('p','cmeta',HJ.fmtDate(r.created_at)),el('p','cbody',r.body),done);ul.appendChild(li);
    });
  },function(e){document.getElementById('newsReportState').textContent=e.message});
}
loadNewsReports();

// A felülvizsgálat rögzítése az értesítési verziótól független.
(function(){
  var box=document.getElementById('policyReview'),state=document.getElementById('policyReviewState'),btn=document.getElementById('policyReviewed');
  var endpoint='/api/admin/policy-review';
  function date(ms){return new Date(ms).toLocaleDateString('hu-HU',{year:'numeric',month:'long',day:'numeric',timeZone:'Europe/Budapest'})}
  function show(d){box.hidden=false;state.textContent='Utolsó felülvizsgálat: '+date(d.reviewedAt)+' · Következő: '+date(d.nextReviewAt)+(d.due?' – Esedékes.':'');}
  HJ.me().then(function(u){if(u&&u.admin)HJ.api(endpoint).then(show,function(e){box.hidden=false;btn.disabled=true;state.textContent=e.message})});
  btn.onclick=function(){
    if(!confirm('Elvégezted az adatkezelés és a dokumentumok teljes felülvizsgálatát?'))return;
    btn.disabled=true;
    HJ.api(endpoint,{method:'POST',body:{reviewed:true}}).then(show,function(e){state.textContent=e.message}).finally(function(){btn.disabled=false});
  };
})();

// Az adatkezelési tájékoztató változásáról szóló levél csak a szerkesztő jóváhagyása után megy ki.
var pol=document.getElementById('policy'),polGo=document.getElementById('policyGo'),polEdit=document.getElementById('policyEdit'),polForm=document.getElementById('policyForm');
function showPolicy(d){
  var p=d.pending;if(!p){pol.hidden=true;return}
  pol.hidden=false;
  document.getElementById('policyHead').textContent='Új változat: '+p.version+(p.effective?' (hatályos: '+p.effective+')':'')+'. Mi változik:';
  var ul=document.getElementById('policyItems');ul.innerHTML='';
  p.items.forEach(function(t){ul.appendChild(el('li',null,t))});
  var st=document.getElementById('policyState');
  var prev=document.getElementById('policyPreview');
  prev.srcdoc=d.pending.preview||'';
  prev.onload=function(){try{prev.style.height=prev.contentDocument.body.scrollHeight+'px'}catch(e){}};
  polEdit.hidden=!!p.approved;
  var skip=document.getElementById('policySkip');skip.hidden=!!p.approved;
  skip.onclick=function(){
    if(!confirm('Erről a változásról nem megy ki levél, és a doboz eltűnik. Biztos?'))return;
    HJ.api('/api/admin/policy',{method:'POST',body:{version:p.version,skip:true}}).then(showPolicy,function(e){alert(e.message)});
  };
  polForm.hidden=true;
  document.getElementById('pmReset').hidden=!p.mail.edited;
  polEdit.onclick=function(){
    var m=p.mail;
    document.getElementById('pmSubject').value=m.subject;
    document.getElementById('pmTitle').value=m.title;
    document.getElementById('pmIntro').value=m.intro;
    document.getElementById('pmItems').value=m.items.join('\n');
    document.getElementById('pmOutro').value=m.outro;
    polForm.hidden=false;document.getElementById('pmSubject').focus();
  };
  polForm.onsubmit=function(ev){
    ev.preventDefault();
    var mail={
      subject:document.getElementById('pmSubject').value,title:document.getElementById('pmTitle').value,
      intro:document.getElementById('pmIntro').value,outro:document.getElementById('pmOutro').value,
      items:document.getElementById('pmItems').value.split('\n')
    };
    HJ.api('/api/admin/policy',{method:'POST',body:{version:p.version,mail:mail}}).then(showPolicy,function(e){alert(e.message)});
  };
  document.getElementById('pmCancel').onclick=function(){polForm.hidden=true};
  document.getElementById('pmReset').onclick=function(){
    if(!confirm('Visszaállítod az alapszöveget? A módosításaid elvesznek.'))return;
    HJ.api('/api/admin/policy',{method:'POST',body:{version:p.version,mail:'alap'}}).then(showPolicy,function(e){alert(e.message)});
  };
  if(p.approved){
    polGo.hidden=true;
    st.textContent=p.sent>=p.recipients?'Kész: mind a '+p.recipients+' fiók megkapta a levelet.':'Jóváhagyva. Eddig '+p.sent+' / '+p.recipients+' fiók kapta meg. A levelek minden reggel 9–10 óra körül mennek ki, napi legfeljebb 900.';
  }else{
    polGo.hidden=false;
    st.textContent=p.recipients+' fiók kapja meg. Jóváhagyás után a következő reggel indul a kiküldés.';
  }
  polGo.onclick=function(){
    if(!confirm('Kiküldöd a levelet '+p.recipients+' fióknak? Ezt nem lehet visszavonni.'))return;
    HJ.api('/api/admin/policy',{method:'POST',body:{version:p.version}}).then(showPolicy,function(e){alert(e.message)});
  };
}
HJ.api('/api/admin/policy').then(showPolicy,function(){});

// Kézi körlevél: a mentett verzió és a jóváhagyás külön művelet.
(function(){
  var $=function(id){return document.getElementById(id)},c=null,dirty=false,busy=false;
  var endpoint='/api/admin/manual-policy-mail';
  var fields=['mpSubject','mpTitle','mpMessage'];
  function controls(){
    $('mpNew').disabled=busy;
    $('mpSave').disabled=busy;
    $('mpDiscard').disabled=busy;
    $('mpTest').disabled=busy||dirty||!c||!c.message;
    $('mpApprove').disabled=busy||dirty||!c||!c.message;
  }
  function show(d){
    $('manualPolicy').hidden=false;c=d.campaign;dirty=false;
    $('mpNew').hidden=!!c;$('mpForm').hidden=!c||!!c.approved_at;
    $('mpPreviewBox').hidden=!c;
    $('mpTest').hidden=!c||!!c.approved_at;$('mpApprove').hidden=!c||!!c.approved_at;
    if(!c){$('mpState').textContent=d.last?'Utolsó befejezett körlevél: '+d.last.subject+' · '+HJ.fmtDate(d.last.completed_at):'Még nincs kézi körlevél.';controls();return}
    $('mpSubject').value=c.subject;$('mpTitle').value=c.title;$('mpMessage').value=c.message;
    var prev=$('mpPreview');prev.onload=function(){try{prev.style.height=prev.contentDocument.body.scrollHeight+'px'}catch(e){}};prev.srcdoc=c.preview;
    $('mpState').textContent=c.approved_at?'Jóváhagyva · '+c.sent+' / '+c.recipients+' fióknak elküldve. A következő napi küldési ciklusban folytatódik.':'Piszkozat · jelenleg '+c.recipients+' e-mail-címmel rendelkező fiók. Jóváhagyás után a következő napi ciklusban indul a küldés.';
    controls();
  }
  function request(action,extra){
    if(busy)return;busy=true;controls();
    var body=Object.assign({action:action,id:c&&c.id,revision:c&&c.revision},extra||{});
    HJ.api(endpoint,{method:'POST',body:body}).then(function(d){
      if(d.tested)$('mpState').textContent='Tesztlevél elküldve a saját fiókod címére.';else show(d);
    },function(e){$('mpState').textContent=e.message}).then(function(){busy=false;controls()});
  }
  fields.forEach(function(id){$(id).addEventListener('input',function(){dirty=true;controls();$('mpState').textContent='Nem mentett módosítások. Előbb mentsd el a piszkozatot.'})});
  $('mpNew').onclick=function(){request('create')};
  $('mpForm').onsubmit=function(e){e.preventDefault();request('save',{mail:{subject:$('mpSubject').value,title:$('mpTitle').value,message:$('mpMessage').value}})};
  $('mpDiscard').onclick=function(){if(confirm('Törlöd a körlevél piszkozatát?'))request('discard')};
  $('mpTest').onclick=function(){if(!dirty)request('test')};
  $('mpApprove').onclick=function(){if(c&&!dirty&&confirm('Jóváhagyod a mentett adatvédelmi körlevelet? A következő napi ciklusban a jóváhagyáskor már regisztrált, e-mail-címmel rendelkező fiókoknak megy ki. Ez nem vonható vissza.'))request('approve',{confirm:true})};
  HJ.me().then(function(u){if(u&&u.admin)HJ.api(endpoint).then(show,function(e){$('manualPolicy').hidden=false;$('mpNew').disabled=true;$('mpState').textContent=e.message})});
})();

// Tesztlevél a szerkesztő saját címére, hogy lássa, hogyan néz ki egy levél a postafiókjában.
var tmState=document.getElementById('testmailState');
var tmTo=document.getElementById('testmailTo');
HJ.me().then(function(u){if(u&&u.admin){document.getElementById('testmail').hidden=false;tmTo.value=u.email||''}});
Array.prototype.forEach.call(document.querySelectorAll('#testmail [data-kind]'),function(b){
  b.addEventListener('click',function(){
    b.disabled=true;tmState.textContent='Küldés…';
    HJ.api('/api/admin/testmail',{method:'POST',body:{kind:b.dataset.kind,to:tmTo.value}}).then(function(d){
      tmState.textContent='Elküldtük ide: '+d.to+'. Pár percen belül megjön (nézd meg a spam mappát is).';
    },function(e){tmState.textContent=e.message}).then(function(){b.disabled=false});
  });
});
})();
