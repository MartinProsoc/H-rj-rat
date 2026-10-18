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
      meta.appendChild(document.createTextNode(' ('+(c.email||'nincs e-mail')+') · '+HJ.fmtDate(c.createdAt)+' · '+c.edition+' / '));
      var a=el('a',null,'megálló');a.href='/?ho='+encodeURIComponent(c.edition)+'#m-'+encodeURIComponent(c.station);meta.appendChild(a);
      li.appendChild(meta);
      if(c.reports)li.appendChild(el('p','flag',c.reports+' jelentés'));
      if(c.hidden)li.appendChild(el('p','flag','Elrejtve'));
      li.appendChild(el('p','cbody',c.body));
      var row=el('div','row');
      var hide=el('button','btn ghost',c.hidden?'Visszaállítás':'Elrejtés');hide.type='button';
      hide.addEventListener('click',function(){HJ.api('/api/admin/comments/'+c.id,{method:'PATCH',body:{hidden:!c.hidden}}).then(load,function(e){alert(e.message)})});
      var keep=el('button','btn ghost','Rendben van');keep.type='button';keep.hidden=!c.reports;
      keep.addEventListener('click',function(){HJ.api('/api/admin/comments/'+c.id,{method:'PATCH',body:{hidden:false}}).then(load,function(e){alert(e.message)})});
      var del=el('button','btn danger','Törlés');del.type='button';
      del.addEventListener('click',function(){if(confirm('Végleg törlöd?'))HJ.api('/api/comments/'+c.id,{method:'DELETE'}).then(load,function(e){alert(e.message)})});
      row.appendChild(hide);row.appendChild(keep);row.appendChild(del);li.appendChild(row);
      list.appendChild(li);
    });
  },function(e){say(e.status===403?'Ehhez szerkesztői jogosultság kell.':e.message)});
}
load();
})();
