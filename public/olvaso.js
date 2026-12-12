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
  var oldReport=document.getElementById('newsReportDialog');if(oldReport)oldReport.remove();
  var report=h('dialog','news-report');report.id='newsReportDialog';report.setAttribute('aria-labelledby','newsReportTitle');
  var reportTitle=h('h2',null,'Hiba jelzése');reportTitle.id='newsReportTitle';
  var reportNews=h('p','report-news');reportNews.id='newsReportNews';report.setAttribute('aria-describedby',reportNews.id);
  var close=h('button','btn ghost','Bezárás');close.type='button';
  var form=h('form'),label=h('label',null,'Mi a probléma?'),text=h('textarea');
  text.required=true;text.name='report';text.maxLength=1000;text.rows=4;label.appendChild(text);
  var send=h('button','btn','Jelzés elküldése');send.type='submit';
  var result=h('p','hint');result.setAttribute('role','status');
  var login=h('a','btn ghost','Lépj be a hibajelzéshez');login.hidden=true;
  form.append(label,send);report.append(reportTitle,reportNews,result,form,login,close);document.body.appendChild(report);
  var activeStation=null,reportTrigger=null,request=0;
  close.addEventListener('click',function(){report.close()});
  report.addEventListener('close',function(){request++;if(reportTrigger&&reportTrigger.isConnected)reportTrigger.focus()});
  function openReport(s,trigger){
    activeStation=s;reportTrigger=trigger;var current=++request;
    reportNews.textContent=String(s.name).replace(/\n/g,' ');text.value='';form.hidden=true;login.hidden=true;
    result.textContent='Belépés ellenőrzése…';report.showModal();close.focus();
    HJ.me().then(function(user){
      if(current!==request||!report.open)return;
      form.hidden=!user;login.hidden=!!user;login.href=HJ.loginUrl('#m-'+s.id);
      result.textContent=user?'Legfeljebb 1000 karakterben írd le a hibát.':'Az elküldéshez belépés szükséges.';
      if(user)text.focus();else login.focus();
    }).catch(function(e){if(current===request&&report.open)result.textContent=e.message||'A belépést most nem sikerült ellenőrizni.'});
  }
  form.addEventListener('submit',function(e){
    e.preventDefault();if(!text.value.trim()||send.disabled)return;
    var station=activeStation,current=request,body=text.value.trim();send.disabled=true;
    HJ.me().then(function(user){
      if(!user){location.href=HJ.loginUrl('#m-'+station.id);return}
      return HJ.api('/api/news-reports',{method:'POST',body:{edition:id,station:station.id,body:body}}).then(function(){
        if(current!==request)return;
        result.textContent='Köszönjük, a szerkesztő megkapta a jelzést.';text.value='';
      });
    }).catch(function(e){if(current===request)result.textContent=e.message}).finally(function(){send.disabled=false});
  });
  var fresh=newStations(id,list.map(function(s){return s.id}));
  var legend=document.getElementById('legend');legend.innerHTML='';
  var mobileTopic=document.getElementById('mobileTopic');if(mobileTopic)mobileTopic.innerHTML='';
  var status=document.getElementById('filterStatus');
  if(!status){status=h('p','hint');status.id='filterStatus';status.setAttribute('role','status');legend.after(status)}
  var selected=null;
  function filter(line){
    if(window.HJJourney)HJJourney.reset();
    selected=line;
    if(mobileTopic)mobileTopic.value=line||'';
    Array.from(legend.querySelectorAll('button')).forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.line===(line||'')))});
    var count=0;
    list.forEach(function(s){var visible=!line||(info.mem[s.id]||[]).indexOf(line)>=0;document.getElementById('m-'+s.id).hidden=!visible;if(visible)count++});
    var map=document.getElementById('map');
    map.querySelectorAll('path[data-line]').forEach(function(p){p.classList.toggle('topic-dimmed',!!line&&p.getAttribute('data-line')!==line)});
    map.querySelectorAll('a.stn').forEach(function(a){var sid=(a.getAttribute('href')||'').slice(3);a.classList.toggle('topic-dimmed',!!line&&(info.mem[sid]||[]).indexOf(line)<0)});
    if(window.HJExplorer)HJExplorer.filter(line);
    status.textContent=count+' hír látható'+(line?' ebben a témában.':'.');
  }
  function filterButton(line,label){
    var li=h('li'),b=h('button','topic-filter');b.type='button';b.dataset.line=line?line.id:'';
    if(line)b.appendChild(HJMap.codeChip(line));b.appendChild(document.createTextNode(label));
    b.addEventListener('click',function(){filter(line&&selected!==line.id?line.id:null)});li.appendChild(b);legend.appendChild(li);
    if(mobileTopic){var option=h('option',null,(line?(line.code?line.code+' ':''):'')+label);option.value=line?line.id:'';mobileTopic.appendChild(option)}
  }
  filterButton(null,'Minden téma');ed.lines.forEach(function(l){var count=list.filter(function(s){return (info.mem[s.id]||[]).indexOf(l.id)>=0}).length;filterButton(l,l.name+' ('+count+')')});
  if(mobileTopic)mobileTopic.onchange=function(){filter(mobileTopic.value||null)};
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
    card.classList.add('reportable');
    var reportButton=h('button','report-button');reportButton.type='button';
    reportButton.title='Hiba jelzése';reportButton.setAttribute('aria-label','Hiba jelzése: '+String(s.name).replace(/\n/g,' '));
    reportButton.setAttribute('aria-haspopup','dialog');reportButton.setAttribute('aria-controls',report.id);
    var icon=h('span',null,'!');icon.setAttribute('aria-hidden','true');reportButton.appendChild(icon);
    reportButton.addEventListener('click',function(){openReport(s,reportButton)});card.prepend(reportButton);
  });
  filter(null);
  // A közvetlenül megosztott hír szűrés után is előhozható.
  window.HJReader.resetFilter=function(){filter(null)};
  window.onhashchange=function(){if(!(window.HJJourney&&HJJourney.isActive()))filter(null)};
}
window.HJReader={enhance:enhance,newStations:newStations};
})();

