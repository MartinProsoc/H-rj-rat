(function(){
'use strict';
var h=HJMap.h,visits={};
function newStations(edition,ids){
  if(!visits[edition]){
    var previous=null;try{previous=JSON.parse(localStorage.getItem('hj-seen-'+edition))}catch(e){}
    visits[edition]=Array.isArray(previous)?ids.filter(function(id){return previous.indexOf(id)<0}):[];
    try{localStorage.setItem('hj-seen-'+edition,JSON.stringify(ids))}catch(e){}
  }
  return visits[edition];
}
function enhance(ed,id,list,info){
  var fresh=newStations(id,list.map(function(s){return s.id}));
  var legend=document.getElementById('legend');legend.innerHTML='';
  var status=document.getElementById('filterStatus');
  if(!status){status=h('p','hint');status.id='filterStatus';status.setAttribute('role','status');legend.after(status)}
  var selected=null;
  function filter(line){
    selected=line;
    Array.from(legend.querySelectorAll('button')).forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.line===(line||'')))});
    var count=0;
    list.forEach(function(s){var visible=!line||(info.mem[s.id]||[]).indexOf(line)>=0;document.getElementById('m-'+s.id).hidden=!visible;if(visible)count++});
    var mapData=Object.assign({},ed);
    if(line){mapData.lines=ed.lines.filter(function(l){return l.id===line});mapData.stations=ed.stations.filter(function(s){return (info.mem[s.id]||[]).indexOf(line)>=0})}
    HJMap.drawMap(mapData,document.getElementById('map'));
    status.textContent=count+' hír látható'+(line?' ebben a témában.':'.');
  }
  function filterButton(line,label){
    var li=h('li'),b=h('button','topic-filter');b.type='button';b.dataset.line=line?line.id:'';
    if(line)b.appendChild(HJMap.codeChip(line));b.appendChild(document.createTextNode(label));
    b.addEventListener('click',function(){filter(line&&selected!==line.id?line.id:null)});li.appendChild(b);legend.appendChild(li);
  }
  filterButton(null,'Minden téma');ed.lines.forEach(function(l){filterButton(l,l.name)});
  list.forEach(function(s){
    var card=document.getElementById('m-'+s.id);
    if(fresh.indexOf(s.id)>=0)card.querySelector('h3').appendChild(h('span','new-station','Új'));
    var row=h('div','reader-actions');
    var share=h('button','btn ghost','Link másolása');share.type='button';
    var message=h('p','hint');message.setAttribute('role','status');
    var url=new URL('/',location.origin);url.searchParams.set('ho',id);url.hash='m-'+s.id;
    share.addEventListener('click',function(){
      function fallback(){
        message.textContent='Másold ki a hivatkozást:';
        var input=row.querySelector('input');if(!input){input=h('input');input.readOnly=true;input.setAttribute('aria-label','A hír hivatkozása');row.appendChild(input)}
        input.value=url.href;input.focus();input.select();
      }
      if(!navigator.clipboard){fallback();return}
      navigator.clipboard.writeText(url.href).then(function(){message.textContent='A linket kimásoltuk.'},fallback);
    });
    row.appendChild(share);row.appendChild(message);card.appendChild(row);
    var details=h('details','news-report'),summary=h('summary',null,'Hiba jelzése');details.appendChild(summary);
    var form=h('form'),label=h('label',null,'Mi a probléma?'),text=h('textarea');
    text.required=true;text.name='report';text.maxLength=1000;text.rows=3;label.appendChild(text);
    var send=h('button','btn ghost','Jelzés elküldése');send.type='submit';
    var result=h('p','hint','Az elküldéshez belépés szükséges.');result.setAttribute('role','status');
    form.append(label,send,result);details.appendChild(form);card.appendChild(details);
    details.addEventListener('toggle',function(){
      if(!details.open)return;
      HJ.me().then(function(user){
        form.hidden=!user;
        if(!user&&!details.querySelector('.report-login')){
          var login=h('a','report-login','Lépj be a hibajelzéshez');login.href=HJ.loginUrl('#m-'+s.id);details.appendChild(login);
        }
      });
    });
    form.addEventListener('submit',function(e){
      e.preventDefault();if(!text.value.trim())return;send.disabled=true;
      HJ.me().then(function(user){
        if(!user){location.href=HJ.loginUrl('#m-'+s.id);return}
        return HJ.api('/api/news-reports',{method:'POST',body:{edition:id,station:s.id,body:text.value.trim()}}).then(function(){result.textContent='Köszönjük, a szerkesztő megkapta a jelzést.';text.value=''});
      }).catch(function(e){result.textContent=e.message}).finally(function(){send.disabled=false});
    });
  });
  filter(null);
  // A közvetlenül megosztott hír szűrés után is előhozható.
  window.onhashchange=function(){filter(null)};
}
window.HJReader={enhance:enhance,newStations:newStations};
})();
