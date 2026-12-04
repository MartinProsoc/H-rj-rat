(function(){
'use strict';
const W=1080,H=1350,SW=1080,SH=1920,PI2=Math.PI*2,REEL_T=13;
const DARK='#16181D',LIGHT='#FFFFFF',YEL='#EDB800';
const DAY={ground:'#F4F1EA',ink:'#16181D',muted:'#5A5E66',body:'#3A3E46',white:'#FFFFFF',ph:'#A7AAB0',photo:'#DDD8CD',grid:'rgba(22,24,29,.14)',orphan:'#9AA0A8'};
const NIGHT={ground:'#111318',ink:'#F1EEE6',muted:'#A2A7AF',body:'#CDD0D5',white:'#111318',ph:'#5D626B',photo:'#262A31',grid:'rgba(255,255,255,.13)',orphan:'#6B7079'};
const K=Object.assign({yellow:YEL},DAY);
function applyTheme(ed){Object.assign(K,ed&&ed.theme==='night'?NIGHT:DAY)}
const FC="'Barlow Condensed','Arial Narrow','Roboto Condensed','Avenir Next Condensed',sans-serif";
const FB="'Barlow','Helvetica Neue',Roboto,Arial,sans-serif";
const PALETTE=[{n:'Piros',v:'#E41F18'},{n:'Kék',v:'#005CA5'},{n:'Zöld',v:'#3F9C2C'},{n:'Sárga',v:'#EDB800'},{n:'Lila',v:'#7B3F98'},{n:'Narancs',v:'#E5762A'},{n:'Türkiz',v:'#00909E'},{n:'Barna',v:'#8A5A3C'}];
const MONTHS=['Január','Február','Március','Április','Május','Június','Július','Augusztus','Szeptember','Október','November','December'];
const MAB=['Jan.','Febr.','Márc.','Ápr.','Máj.','Jún.','Júl.','Aug.','Szept.','Okt.','Nov.','Dec.'];
const ELA=['januárból','februárból','márciusból','áprilisból','májusból','júniusból','júliusból','augusztusból','szeptemberből','októberből','novemberből','decemberből'];
const SIDES=[['n','Fent'],['ne','Jobbra fent'],['e','Jobbra'],['se','Jobbra lent'],['s','Lent'],['sw','Balra lent'],['w','Balra'],['nw','Balra fent']];
const STATUS={loading:'Betöltés…',saving:'Mentés…',ok:'Mentve',local:'Ezen a készüléken mentve',offline:'Offline · a készüléken mentve',error:'Mentés nem sikerült'};
const SAMPLE={id:'2026-10',year:'2026',month:'Október',theme:'day',eyebrow:'Hírjárat · 2026',title:'Október vonalai',badge:'Minta · kitalált megállók',subtitle:'',handle:'@[FIÓKNÉV]',web:'hirjarat.hu',footLeft:'Forrás minden megállónál',footRight:'Lapozz a megállókért →',caption:'',
lines:[
{id:'l1',code:'H1',name:'Politika',color:'#E41F18',dashed:false,stops:['s1','s2','s3','s4','s5']},
{id:'l2',code:'H2',name:'Gazdaság',color:'#005CA5',dashed:false,stops:['s6','s2','s7','s8']},
{id:'l3',code:'H3',name:'Tudomány',color:'#3F9C2C',dashed:false,stops:['s9','s4','s10']},
{id:'l4',code:'H4',name:'Kultúra',color:'#EDB800',dashed:false,stops:['s9','s11','s5','s12']}],
stations:[
{id:'s1',date:'Okt. 2.',name:'Költségvetési\nvita',x:110,y:820,side:'se',bend:'auto',summary:'[1–2 mondat: mi történt, és miért számít]',source:'[MÉDIUM]'},
{id:'s2',date:'Okt. 9.',name:'Uniós csúcs',x:330,y:700,side:'nw',bend:'diag',summary:'[1–2 mondat: mit döntöttek, és miért gazdasági hír is egyben]',source:'[MÉDIUM]'},
{id:'s3',date:'Okt. 17.',name:'Oktatási törvény',x:480,y:700,side:'n',bend:'auto',summary:'[1–2 mondat: mi változik, és kit érint]',source:'[MÉDIUM]'},
{id:'s4',date:'Okt. 21.',name:'Klímacsúcs',x:640,y:700,side:'se',bend:'auto',star:true,summary:'[1–2 mondat: mi született a csúcson]',source:'[MÉDIUM]'},
{id:'s5',date:'Okt. 23.',name:'Nemzeti ünnep',x:900,y:700,side:'nw',bend:'diag',summary:'',source:''},
{id:'s6',date:'Okt. 1.',name:'Inflációs adat',x:330,y:360,side:'e',bend:'auto',summary:'[1–2 mondat: mi történt, és mit jelent ez a hétköznapokban]',source:'[MÉDIUM]'},
{id:'s7',date:'Okt. 20.',name:'Kamatdöntés',x:330,y:860,side:'e',bend:'auto',summary:'[1–2 mondat: mi változott, és kit érint: hitelesek, megtakarítók]',source:'[MÉDIUM]'},
{id:'s8',date:'Okt. 30.',name:'GDP-gyorsbecslés',x:600,y:1060,side:'s',bend:'diag',summary:'[1–2 mondat: hogyan zárult a negyedév]',source:'[MÉDIUM]'},
{id:'s9',date:'Okt. 6.',name:'Nobel-díjak',x:640,y:430,side:'sw',bend:'auto',summary:'',source:''},
{id:'s10',date:'Okt. 27.',name:'Űrmisszió',x:740,y:980,side:'s',bend:'auto',summary:'',source:''},
{id:'s11',date:'Okt. 12.',name:'Filmfesztivál',x:780,y:430,side:'n',bend:'auto',summary:'',source:''},
{id:'s12',date:'Okt. 31.',name:'Lemezpremier',x:900,y:900,side:'s',bend:'auto',summary:'',source:''}],
slides:[
{id:'sl1',type:'cover'},
{id:'sl2',type:'line',lineId:'l2'},
{id:'sl3',type:'transfer',stationId:'s4',swap:false,textA:'[2 mondat: ki mit vállalt, és miről szólt a vita]',textB:'[2 mondat: mit mondanak a kutatók, mi az új adat]',sources:'[MÉDIUM], [MÉDIUM]'},
{id:'sl4',type:'next',title:'November',subtitle:'A novemberi térkép a hónap végén indul.',terminus:'Nov. 30.',footRight:'Kövess a következő járatért',items:[{title:'Folytatódó vonal',text:'A kamatdöntés történetét novemberben új megállóval visszük tovább.'},{title:'Te rajzolod a vonalat',text:'Melyik megálló hiányzott októberből? Írd meg kommentben, és felkerülhet a következő térképre.'},{title:'Mentsd el a térképet',text:'Év végére egymás mellé teheted mind a tizenkettőt.'}]}],
breaking:[{id:'b1',lineId:'l1',date:'Okt. 13.',time:'14:32',headline:'[Címsor: mi történt, egy mondatban]',what:'[2–3 mondat a biztos tényekről]',unknown:'[Ami még nyitott kérdés]',updated:'15:10',source:'[MÉDIUM]',mapName:'',stationId:''}],
inbox:[{id:'i1',title:'[Példa: ide írd fel a hónap közben olvasott híreket]',link:'',lineId:'l2',note:'',date:'Okt. 13.',stationId:''}]};

const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const uid=p=>(p||'x')+Date.now().toString(36).slice(-4)+Math.random().toString(36).slice(2,6);
const snap=v=>Math.round(v/10)*10;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pad=n=>String(n).padStart(2,'0');
const IC={plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',up:'<path d="M12 19V5M6 11l6-6 6 6"/>',down:'<path d="M12 5v14M6 13l6 6 6-6"/>',left:'<path d="M19 12H5M11 6l-6 6 6 6"/>',right:'<path d="M5 12h14M13 6l6 6-6 6"/>',undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',redo:'<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>',dl:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',play:'<path d="M7 5l12 7-12 7z"/>',copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/>'};
const ico=n=>'<svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IC[n]+'</svg>';
function lum(hex){const n=parseInt(String(hex).slice(1),16)||0;const c=[n>>16&255,n>>8&255,n&255].map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*c[0]+.7152*c[1]+.0722*c[2]}
function textOn(hex){return lum(hex)>.4?DARK:LIGHT}
const HOSTED=!!(window.claude&&typeof window.claude.use==='function');
const WEBSITE=!!(window.HJ&&!HOSTED&&/^\/szerkeszto(?:\.html)?$/.test(location.pathname));
const EDITOR_API='/api/admin/editor';
const MAX_SITE_IMAGE=1500000;
const CLIENT=uid('c');
const REDUCED=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);

let idbP=null;
function idb(){if(!idbP)idbP=new Promise(res=>{try{const r=indexedDB.open('hirterkep',1);r.onupgradeneeded=()=>{try{r.result.createObjectStore('kv')}catch(e){}};r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null)}catch(e){res(null)}});return idbP}
async function idbGet(k){const db=await idb();if(!db)return null;return new Promise(res=>{try{const q=db.transaction('kv','readonly').objectStore('kv').get(k);q.onsuccess=()=>res(q.result==null?null:q.result);q.onerror=()=>res(null)}catch(e){res(null)}})}
async function idbPut(k,v){const db=await idb();if(!db)return false;return new Promise(res=>{try{const tx=db.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=()=>res(true);tx.onerror=()=>res(false)}catch(e){res(false)}})}

const S={mode:'loading',store:null,db:null,editions:{},pending:new Set(),curId:null,ed:null,tab:'carousel',slideId:null,stationId:null,breakingId:null,grid:true,drag:true,collide:true,scale:2,status:'loading',undo:[],redo:[],lastPush:0,dirtyAt:0,saving:false,dragging:null,addOpen:false,newOpen:false,importData:null,open:{},busy:false,pubView:'reel',issues:[],checkedAt:0,base:{},resetOpen:false,recording:false,autoReel:true,gotRemote:false,ibLine:'',siteLink:''};

const PK='hirterkep-prefs',LK=WEBSITE?'hirjarat-web-editor':'hirterkep-local';
const versions={};
const published=new Set();
const websiteConflicts=new Set();
let articleReads=null;
function showArticleReads(edition,station,output){
  if(!articleReads||articleReads.edition!==edition||Date.now()-articleReads.started>30000){
    const request={edition,started:Date.now()};
    request.result=HJ.api('/api/admin/article-reads?edition='+encodeURIComponent(edition)).catch(()=>{
      if(articleReads===request)articleReads=null;
      return null;
    });
    articleReads=request;
  }
  articleReads.result.then(data=>{
    if(!output.isConnected)return;
    if(!data)output.textContent='Az olvasottsági adat most nem érhető el.';
    else if(!Object.hasOwn(data.reads,station))output.textContent='Az olvasottság a közzétett összefoglalóknál mérhető.';
    else output.textContent='Mért olvasások: '+data.reads[station].toLocaleString('hu-HU');
  });
}
function prefLoad(){try{return JSON.parse(localStorage.getItem(PK)||'{}')||{}}catch(e){return {}}}
function prefSave(){try{localStorage.setItem(PK,JSON.stringify({grid:S.grid,drag:S.drag,collide:S.collide,scale:S.scale,cur:S.curId}))}catch(e){}}
function cacheLoad(){try{return JSON.parse(localStorage.getItem(LK)||'null')}catch(e){return null}}
function cacheSave(){try{localStorage.setItem(LK,JSON.stringify({editions:S.editions,pending:[...S.pending],...(WEBSITE?{versions,published:[...published]}:{})}));return true}catch(e){return false}}
async function useCap(name){try{if(HOSTED)return await window.claude.use(name)}catch(e){}return null}

function stMap(ed){const m={};ed.stations.forEach(s=>m[s.id]=s);return m}
function lnMap(ed){const m={};ed.lines.forEach(l=>m[l.id]=l);return m}
function membership(ed){const m={};ed.lines.forEach(l=>{[...new Set(l.stops)].forEach(id=>{(m[id]=m[id]||[]).push(l.id)})});return m}
function stName(s){return (s.name||'').replace(/\n/g,' ').trim()||'Névtelen megálló'}
function stLabel(s){return (s.date?s.date+' · ':'')+stName(s)}
function monthIndex(ed){return clamp((parseInt(String(ed.id).slice(5),10)||1)-1,0,11)}
function editionIds(){return Object.keys(S.editions).sort().reverse()}
function edLabel(id){const y=String(id).slice(0,4),m=parseInt(String(id).slice(5),10)-1;return y+'. '+(MONTHS[m]||'').toLowerCase()}
function thisMonthId(){const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)}
function nowHM(){const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())}
function todayLabel(){const d=new Date();return MAB[d.getMonth()]+' '+d.getDate()+'.'}
function slug(s){return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)}
function art(w){return /^[aáeéiíoóöőuúüű]/i.test(String(w||'').trim())?'az':'a'}
function Art(w){const a=art(w);return a[0].toUpperCase()+a.slice(1)}
function colorName(hex){const p=PALETTE.find(x=>x.v.toLowerCase()===String(hex).toLowerCase());return p?p.n.toLowerCase():''}
function domain(u){try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return ''}}

function normImg(r){if(!r||typeof r!=='object')return null;const n=(v,d,a,b)=>{v=Number(v);return isFinite(v)?clamp(v,a,b):d};const o={id:String(r.id||''),lid:String(r.lid||''),w:Number(r.w)||0,h:Number(r.h)||0,fx:n(r.fx,.5,0,1),fy:n(r.fy,.5,0,1),zoom:n(r.zoom,1,1,3),credit:String(r.credit||'')};return o.id||o.lid?o:null}
function normPrev(p){if(!p||typeof p!=='object'||!p.ed||!p.sid)return null;return {ed:String(p.ed),sid:String(p.sid),name:String(p.name||''),date:String(p.date||'')}}
function normalize(o,id){
const e=clone(o||{});e.id=id||e.id||thisMonthId();
const defs={eyebrow:'',title:'',badge:'',subtitle:'',handle:'@[FIÓKNÉV]',web:'hirjarat.hu',footLeft:'Forrás minden megállónál',footRight:'Lapozz a megállókért →',month:'',year:'',caption:'',updatedAt:'',savedBy:''};
Object.keys(defs).forEach(k=>{if(typeof e[k]!=='string')e[k]=defs[k]});
e.subtitle=e.subtitle.replace(/^\s*\d+\s+vonal\s*·\s*(?=\d+\s+megálló)/i,'');
if(!e.year)e.year=String(e.id).slice(0,4);
e.theme=e.theme==='night'?'night':'day';const pr=e.promo&&typeof e.promo==='object'?e.promo:{};e.promo={title:String(pr.title||''),cta:String(pr.cta||'')};const ai=e.ai&&typeof e.ai==='object'?e.ai:{};e.ai={on:!!ai.on,where:['last','all','caption'].includes(ai.where)?ai.where:'last',text:String(ai.text||''),caption:ai.caption!==false};
e.lines=Array.isArray(e.lines)?e.lines:[];
e.lines.forEach(l=>{l.id=String(l.id||uid('l'));l.code=String(l.code||'');l.name=String(l.name||'');l.color=/^#[0-9a-f]{6}$/i.test(l.color)?l.color:'#5A5E66';l.dashed=!!l.dashed;l.stops=Array.isArray(l.stops)?l.stops.map(String):[];const w={};const src=l.wps&&typeof l.wps==='object'&&!Array.isArray(l.wps)?l.wps:{};Object.keys(src).forEach(k=>{const p=src[k];if(p&&isFinite(+p.x)&&isFinite(+p.y))w[String(k)]={x:clamp(Math.round(+p.x),40,1040),y:clamp(Math.round(+p.y),280,1240)}});l.wps=w});
e.stations=Array.isArray(e.stations)?e.stations:[];
e.stations.forEach(s=>{s.id=String(s.id||uid('s'));s.x=clamp(Number(s.x)||540,40,1040);s.y=clamp(Number(s.y)||700,280,1240);['date','name','summary','source'].forEach(k=>s[k]=String(s[k]||''));s.side=SIDES.some(x=>x[0]===s.side)?s.side:'e';s.bend=['auto','straight','diag'].includes(s.bend)?s.bend:(s.flip===true?'diag':'auto');delete s.flip;s.breaking=!!s.breaking;s.star=!!s.star;s.draft=!!s.draft;s.draftNote=String(s.draftNote||'');s.prev=normPrev(s.prev);s.img=normImg(s.img)});
const ids=new Set(e.stations.map(s=>s.id));e.lines.forEach(l=>{l.stops=l.stops.filter(x=>ids.has(x)||l.wps[x]);Object.keys(l.wps).forEach(k=>{if(!l.stops.includes(k))delete l.wps[k]})});
e.slides=(Array.isArray(e.slides)?e.slides:[]).filter(sl=>sl&&['cover','line','transfer','next','photo','year'].includes(sl.type));
if(!e.slides.length)e.slides=[{id:uid('sl'),type:'cover'}];
e.slides.forEach(sl=>{sl.id=String(sl.id||uid('sl'));
if(sl.type==='line')sl.lineId=String(sl.lineId||'');
if(sl.type==='transfer'){sl.stationId=String(sl.stationId||'');sl.swap=!!sl.swap;['textA','textB','sources'].forEach(k=>sl[k]=String(sl[k]||''));sl.img=normImg(sl.img)}
if(sl.type==='photo'){['stationId','title','caption'].forEach(k=>sl[k]=String(sl[k]||''));sl.img=normImg(sl.img)}
if(sl.type==='year')sl.title=String(sl.title||'');
if(sl.type==='next'){['title','subtitle','terminus','footRight'].forEach(k=>sl[k]=String(sl[k]||''));sl.items=Array.isArray(sl.items)?sl.items.slice(0,3):[];while(sl.items.length<3)sl.items.push({title:'',text:''});sl.items.forEach(it=>{it.title=String(it.title||'');it.text=String(it.text||'')})}});
e.breaking=Array.isArray(e.breaking)?e.breaking:[];
e.breaking.forEach(b=>{b.id=String(b.id||uid('b'));['lineId','date','time','headline','what','unknown','updated','source','mapName','stationId'].forEach(k=>b[k]=String(b[k]||''));b.img=normImg(b.img)});
e.inbox=Array.isArray(e.inbox)?e.inbox:[];
e.inbox.forEach(it=>{it.id=String(it.id||uid('i'));['title','link','lineId','note','date','stationId'].forEach(k=>it[k]=String(it[k]||''))});
return e;
}
function allImgRefs(e){const out=[];e.stations.forEach(s=>{if(s.img)out.push(s.img)});e.slides.forEach(sl=>{if(sl.img)out.push(sl.img)});e.breaking.forEach(b=>{if(b.img)out.push(b.img)});return out}
function defaultNext(y,mi){
const nm=(mi+1)%12,ny=mi===11?y+1:y,last=new Date(ny,nm+1,0).getDate();
return {id:uid('sl'),type:'next',title:MONTHS[nm],subtitle:'A '+MONTHS[nm].toLowerCase()+'i térkép a hónap végén indul.',terminus:MAB[nm]+' '+last+'.',footRight:'Kövess a következő járatért',items:[{title:'Folytatódó vonal',text:'[Melyik történetet viszed tovább a következő hónapban?]'},{title:'Te rajzolod a vonalat',text:'Melyik megálló hiányzott '+ELA[mi]+'? Írd meg kommentben, és felkerülhet a következő térképre.'},{title:'Mentsd el a térképet',text:'Így a hónapok végén egymás mellé teheted a térképeket.'}]};
}
function makeEdition(id,mode,base){
const y=parseInt(id.slice(0,4),10),mi=parseInt(id.slice(5),10)-1;
let ed;
if(mode==='sample'){ed=clone(SAMPLE);if(id!==SAMPLE.id){ed.slides=ed.slides.filter(x=>x.type!=='next');ed.slides.push(defaultNext(y,mi));ed.inbox=[]}}
else{
const src=base||SAMPLE;
ed={lines:src.lines.map(l=>Object.assign(clone(l),{stops:mode==='layout'?l.stops.slice():[]})),stations:[],slides:[],breaking:[],inbox:[],handle:src.handle,web:typeof src.web==='string'?src.web:'hirjarat.hu',footLeft:src.footLeft,footRight:src.footRight,theme:src.theme||'day',ai:src.ai?clone(src.ai):null};
if(mode==='layout')ed.stations=src.stations.map(s=>Object.assign(clone(s),{date:'',name:'',summary:'',source:'',breaking:false,star:false,draft:false,draftNote:'',prev:null,img:null}));
ed.slides=[{id:uid('sl'),type:'cover'}];
if(ed.lines[0])ed.slides.push({id:uid('sl'),type:'line',lineId:ed.lines[0].id});
ed.slides.push(defaultNext(y,mi));
ed.badge='';
}
ed.id=id;ed.year=String(y);ed.month=MONTHS[mi];ed.title=MONTHS[mi]+' vonalai';ed.eyebrow='Hírjárat · '+y;ed.subtitle='';ed.caption='';ed.updatedAt='';
return normalize(ed,id);
}

const IMG=new Map(),LOCALIMG=new Map();
function imgKey(r){return r.lid?'l:'+r.lid:'a:'+r.id}
function remoteImage(id){return WEBSITE?(/^[a-f0-9]{64}$/.test(id)?EDITOR_API+'/images/'+id:''):'/_blob/'+encodeURIComponent(id)}
async function loadImg(r){
let src='';
if(r.lid){src=LOCALIMG.get(r.lid)||'';if(!src){const b=await idbGet('img:'+r.lid);if(b){src=URL.createObjectURL(b);LOCALIMG.set(r.lid,src)}}}
else if(r.id){const path=remoteImage(r.id);if(path){const res=await fetch(path);if(res.ok)src=URL.createObjectURL(await res.blob())}}
if(!src)throw new Error('nosrc');
return await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(new Error('load'));im.src=src});
}
function getImg(r){const k=imgKey(r);let e=IMG.get(k);if(!e){e={img:null,state:'loading',p:null};IMG.set(k,e);e.p=loadImg(r).then(im=>{e.img=im;e.state='ok';scheduleDraw(true);return im},()=>{e.state='err';scheduleDraw(true);return null})}return e}
function imagesReady(refs){return Promise.all(refs.filter(Boolean).map(r=>getImg(r).p))}
function imgSrc(r){if(r.lid)return LOCALIMG.get(r.lid)||'';return r.id?remoteImage(r.id):''}
async function prepImage(file){
const url=URL.createObjectURL(file);
try{
const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url});
const iw=im.naturalWidth,ih=im.naturalHeight;const s=Math.min(1,3240/Math.max(iw,ih));const w=Math.max(1,Math.round(iw*s)),h=Math.max(1,Math.round(ih*s));
const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');c.fillStyle='#FFFFFF';c.fillRect(0,0,w,h);c.drawImage(im,0,0,w,h);
const encode=quality=>new Promise((res,rej)=>cv.toBlob(b=>b?res(b):rej(new Error('enc')),'image/jpeg',quality));
let blob=await encode(.9);
while(WEBSITE&&blob.size>MAX_SITE_IMAGE){
  const preview=document.createElement('canvas');preview.width=cv.width;preview.height=cv.height;
  preview.getContext('2d').drawImage(cv,0,0);
  cv.width=Math.max(1,Math.floor(cv.width*.75));cv.height=Math.max(1,Math.floor(cv.height*.75));
  c.drawImage(preview,0,0,cv.width,cv.height);
  blob=await encode(.85);
}
return {blob,w:cv.width,h:cv.height};
}finally{URL.revokeObjectURL(url)}
}
let assetsP=null;
function assetsCap(){if(!assetsP)assetsP=HOSTED?useCap('assets'):Promise.resolve(null);return assetsP}
async function uploadRef(ref){
if(!ref||!ref.lid||!HOSTED||navigator.onLine===false)return false;const assets=await assetsCap();if(!assets)return false;
const blob=await idbGet('img:'+ref.lid);if(!blob)return false;
try{const r=await assets.upload(blob,{type:blob.type||'image/jpeg'});const e=IMG.get('l:'+ref.lid);ref.id=String(r.id);if(e)IMG.set('a:'+ref.id,e);ref.lid='';return true}catch(e){return false}
}
async function uploadPendingImages(ed){let ch=false;for(const r of allImgRefs(ed)){if(r.lid&&await uploadRef(r))ch=true}return ch}
function imgHolder(t){const i=String(t).indexOf(':');const k=t.slice(0,i),id=t.slice(i+1);const ed=S.ed;if(!ed)return null;if(k==='st')return ed.stations.find(s=>s.id===id)||null;if(k==='sl')return ed.slides.find(s=>s.id===id)||null;if(k==='br')return ed.breaking.find(b=>b.id===id)||null;return null}
async function pickImage(file,t){
if(!file||!S.ed)return;
if(file.type&&!/^image\//.test(file.type)){toast('Ez nem képfájl.');return}
toast('Kép előkészítése…');
let prep;try{prep=await prepImage(file)}catch(e){toast('Ezt a képet nem tudom megnyitni. Próbáld JPG vagy PNG formátumban.');return}
const lid=uid('img');if(!await idbPut('img:'+lid,prep.blob)&&WEBSITE){toast('A képet nem sikerült előkészíteni a mentéshez.');return}
const local=URL.createObjectURL(prep.blob);LOCALIMG.set(lid,local);
const ref={id:'',lid,w:prep.w,h:prep.h,fx:.5,fy:.5,zoom:1,credit:''};
const im=await new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src=local});
if(im)IMG.set('l:'+lid,{img:im,state:'ok',p:Promise.resolve(im)});
const h=imgHolder(t);if(!h)return;
pushUndo(true);if(h.img&&h.img.credit)ref.credit=h.img.credit;h.img=ref;touch();renderAll();
if(HOSTED){const ok=await uploadRef(ref);if(ok){touch();renderInspector()}toast(ok?'Kép hozzáadva.':'Kép hozzáadva ezen a készüléken. Feltöltöm, amint lesz internet.')}
else toast('Kép hozzáadva.');
}

function setFont(ctx,w,s,f){ctx.font=w+' '+s+'px '+f}
function wrapText(ctx,text,maxW){
const out=[];
String(text||'').split('\n').forEach(par=>{
const words=par.split(/\s+/).filter(Boolean);
if(!words.length){out.push('');return}
let line='';
words.forEach(w=>{if(ctx.measureText(w).width>maxW){if(line){out.push(line);line=''}let cur='';for(const ch of w){if(cur&&ctx.measureText(cur+ch).width>maxW){out.push(cur);cur=ch}else cur+=ch}line=cur;return}const t=line?line+' '+w:w;if(!line||ctx.measureText(t).width<=maxW)line=t;else{out.push(line);line=w}});
out.push(line);
});
while(out.length&&out[out.length-1]==='')out.pop();
return out;
}
function trackedWidth(ctx,text,sp){const ch=[...text];if(!ch.length)return 0;return ch.reduce((a,c)=>a+ctx.measureText(c).width,0)+sp*(ch.length-1)}
function tracked(ctx,text,x,y,sp,align){
const ch=[...text];const ws=ch.map(c=>ctx.measureText(c).width);const w=ws.reduce((a,b)=>a+b,0)+sp*Math.max(ch.length-1,0);
let cx=align==='right'?x-w:align==='center'?x-w/2:x;
const pa=ctx.textAlign;ctx.textAlign='left';
ch.forEach((c,i)=>{ctx.fillText(c,cx,y);cx+=ws[i]+sp});
ctx.textAlign=pa;return w;
}
function fitSize(ctx,text,w,size,fam,maxW,min){let s=size;setFont(ctx,w,s,fam);while(s>min&&ctx.measureText(text).width>maxW){s-=2;setFont(ctx,w,s,fam)}return s}
function ellipsize(ctx,t,maxW){if(ctx.measureText(t).width<=maxW)return t;let s=t;while(s.length>1&&ctx.measureText(s+'…').width>maxW)s=s.slice(0,-1);return s+'…'}
function rr(ctx,x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function dashedRing(ctx,x,y,r,w){ctx.save();ctx.strokeStyle=K.ink;ctx.lineWidth=w||4;ctx.setLineDash([8,7]);ctx.beginPath();ctx.arc(x,y,r,0,PI2);ctx.stroke();ctx.restore()}
function dashedStroke(ctx,color,x1,y1,x2,y2,w,dash){ctx.save();ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineCap='butt';ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.restore()}
function hazard(ctx,x,y,w,h){ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.fillStyle=YEL;ctx.fillRect(x,y,w,h);ctx.fillStyle=DARK;for(let i=-h;i<w+h;i+=56){ctx.beginPath();ctx.moveTo(x+i,y+h);ctx.lineTo(x+i+h,y);ctx.lineTo(x+i+h+28,y);ctx.lineTo(x+i+28,y+h);ctx.closePath();ctx.fill()}ctx.restore()}
function drawBadge(ctx,l,x,y,size,rad,fs){
rr(ctx,x,y,size,size,rad);
if(l.dashed){ctx.fillStyle=K.ground;ctx.fill();ctx.save();ctx.setLineDash([6,5]);ctx.lineWidth=3;ctx.strokeStyle=l.color;ctx.stroke();ctx.restore();ctx.fillStyle=lum(l.color)>.4?K.ink:l.color}
else{ctx.fillStyle=l.color;ctx.fill();ctx.fillStyle=textOn(l.color)}
setFont(ctx,800,fs,FC);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(l.code||'',x+size/2,y+size/2+1);ctx.textAlign='left';ctx.textBaseline='top';
}
function lineChip(ctx,l,x,y,suf){drawBadge(ctx,l,x,y,44,10,22);setFont(ctx,600,26,FB);ctx.fillStyle=K.ink;ctx.textBaseline='middle';ctx.fillText(l.name||'',x+56,y+23);if(suf){const nw=ctx.measureText(l.name||'').width;setFont(ctx,500,24,FB);ctx.fillStyle=K.muted;ctx.fillText(suf,x+58+nw,y+23)}ctx.textBaseline='top'}
function drawTopRow(ctx,left,right){ctx.textBaseline='top';setFont(ctx,700,22,FB);ctx.fillStyle=K.muted;tracked(ctx,left.toUpperCase(),72,66,3.5,'left');if(right)tracked(ctx,right,1008,66,3.5,'right')}
function drawFooter(ctx,h,left,right){
const y=h-94;ctx.fillStyle=K.ink;ctx.fillRect(72,y,936,2);ctx.textBaseline='top';left=left||'';right=right||'';
let fs=22;const fits=()=>{setFont(ctx,500,fs,FB);const lw=ctx.measureText(left).width;setFont(ctx,700,fs,FB);return lw+ctx.measureText(right).width+32<=936};
while(fs>13&&!fits())fs--;
setFont(ctx,700,fs,FB);const rw=Math.min(ctx.measureText(right).width,600);
setFont(ctx,500,fs,FB);ctx.fillStyle=K.muted;ctx.fillText(ellipsize(ctx,left,936-rw-32),72,y+22+(22-fs)*.5);
setFont(ctx,700,fs,FB);ctx.fillStyle=K.ink;ctx.textAlign='right';ctx.fillText(ellipsize(ctx,right,600),1008,y+22+(22-fs)*.5);ctx.textAlign='left';
}
function drawNote(ctx,msg,y,w){setFont(ctx,500,30,FB);ctx.fillStyle=K.muted;ctx.textAlign='center';wrapText(ctx,msg,800).forEach((t,i)=>ctx.fillText(t,(w||W)/2,y+i*40));ctx.textAlign='left'}
function chipTransfer(ctx,l,x,y,pre,full){setFont(ctx,600,20,FB);const t=full!=null?full:(pre==null?'Átszállás: ':pre)+(l.name||'');const tw=ctx.measureText(t).width;const w=4+28+10+tw+14;rr(ctx,x+1,y+1,w-2,34,17);ctx.lineWidth=2;ctx.strokeStyle=K.ink;ctx.stroke();ctx.beginPath();ctx.arc(x+18,y+18,14,0,PI2);ctx.fillStyle=l.color;ctx.fill();setFont(ctx,800,13,FC);ctx.fillStyle=textOn(l.color);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(l.code||'',x+18,y+19);ctx.textAlign='left';setFont(ctx,600,20,FB);ctx.fillStyle=K.ink;ctx.fillText(t,x+42,y+19);ctx.textBaseline='top';return w}
function chipFill(ctx,t,x,y,bg,fg){setFont(ctx,700,18,FB);const T=t.toUpperCase();const w=trackedWidth(ctx,T,1.4)+28;rr(ctx,x,y+2,w,32,16);ctx.fillStyle=bg;ctx.fill();ctx.fillStyle=fg;ctx.textBaseline='middle';tracked(ctx,T,x+14,y+19,1.4,'left');ctx.textBaseline='top';return w}
function chipOutline(ctx,t,x,y){setFont(ctx,600,20,FB);const w=ctx.measureText(t).width+28;ctx.save();rr(ctx,x+1,y+1,w-2,34,17);ctx.setLineDash([5,4]);ctx.lineWidth=2;ctx.strokeStyle=K.ink;ctx.stroke();ctx.restore();ctx.fillStyle=K.ink;ctx.textBaseline='middle';ctx.fillText(t,x+14,y+19);ctx.textBaseline='top';return w}
function drawPhoto(ctx,ref,x,y,w,h,o,radius){
ctx.save();if(radius)rr(ctx,x,y,w,h,radius);else{ctx.beginPath();ctx.rect(x,y,w,h)}ctx.clip();
const e=ref?getImg(ref):null;
if(e&&e.state==='ok'&&e.img){const iw=e.img.naturalWidth||e.img.width,ih=e.img.naturalHeight||e.img.height;const sc=Math.max(w/iw,h/ih)*(ref.zoom||1);const dw=iw*sc,dh=ih*sc;ctx.drawImage(e.img,x+(w-dw)*ref.fx,y+(h-dh)*ref.fy,dw,dh)}
else{ctx.fillStyle=K.photo;ctx.fillRect(x,y,w,h);if(o&&o.editor&&w>200){setFont(ctx,500,26,FB);ctx.fillStyle=K.muted;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(!ref?'Kép helye':(e&&e.state==='err'?'A kép nem érhető el':'Kép betöltése…'),x+w/2,y+h/2);ctx.textAlign='left';ctx.textBaseline='top'}}
ctx.restore();
}

function route(a,b,mode,pd){
const dx=b.x-a.x,dy=b.y-a.y,ax=Math.abs(dx),ay=Math.abs(dy),sx=Math.sign(dx),sy=Math.sign(dy);
const end={x:b.x,y:b.y,st:true};
if(ax===0||ay===0||ax===ay)return [end];
const ms=ax>ay?{x:a.x+sx*(ax-ay),y:a.y,st:false}:{x:a.x,y:a.y+sy*(ay-ax),st:false};
const md=ax>ay?{x:a.x+sx*ay,y:b.y,st:false}:{x:b.x,y:a.y+sy*ax,st:false};
let m=ms;
if(mode==='diag')m=md;
if(pd){const turn=p=>{const vx=p.x-a.x,vy=p.y-a.y,L=Math.hypot(vx,vy)||1;return Math.acos(clamp((vx*pd.x+vy*pd.y)/L,-1,1))};
if(mode==='auto'){if(turn(md)<turn(ms)-1e-6)m=md}
else{const o=m===ms?md:ms;if(turn(m)>2.9&&turn(o)<2.9)m=o}}
return [m,end];
}
function linePoints(ed,l){
const st=stMap(ed);const pts=[];const wps=l.wps||{};
l.stops.forEach(id=>{const s=st[id];const w=s?null:wps[id];const P=s||w;if(!P)return;
if(!pts.length){pts.push(s?{x:s.x,y:s.y,st:true,sid:s.id}:{x:w.x,y:w.y,st:true});return}
const a=pts[pts.length-1];let pd=null;
if(pts.length>1){const p=pts[pts.length-2];const vx=a.x-p.x,vy=a.y-p.y,L=Math.hypot(vx,vy);if(L>0)pd={x:vx/L,y:vy/L}}
route(a,P,s?(s.bend||'auto'):'auto',pd).forEach(p=>{if(w&&p.st){p.st=false;p.wp=true}const q=pts[pts.length-1];if(Math.abs(p.x-q.x)>.5||Math.abs(p.y-q.y)>.5){if(p.st&&s)p.sid=s.id;pts.push(p)}else if(p.st&&s){q.st=true;q.sid=q.sid||s.id}})});
return pts;
}
function strokeLine(ctx,l,pts){
ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=K.ground;ctx.lineWidth=24;polyPath(ctx,pts,40);ctx.stroke();
ctx.strokeStyle=l.color;ctx.lineWidth=16;ctx.lineCap=l.dashed?'butt':'round';if(l.dashed)ctx.setLineDash([30,22]);polyPath(ctx,pts,40);ctx.stroke();ctx.restore();
}
function drawWpHandle(ctx,w,color,sel){
ctx.save();ctx.translate(w.x,w.y);
if(sel){ctx.strokeStyle='rgba(0,92,165,.9)';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,21,0,PI2);ctx.stroke()}
ctx.rotate(Math.PI/4);ctx.fillStyle=K.white;ctx.strokeStyle=color;ctx.lineWidth=4;ctx.fillRect(-8,-8,16,16);ctx.strokeRect(-8,-8,16,16);ctx.restore();
}
function polyPath(ctx,pts,r){
ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);
for(let i=1;i<pts.length-1;i++){
const a=pts[i-1],b=pts[i],c=pts[i+1];
if(b.st){ctx.lineTo(b.x,b.y);continue}
const v1x=a.x-b.x,v1y=a.y-b.y,v2x=c.x-b.x,v2y=c.y-b.y,l1=Math.hypot(v1x,v1y),l2=Math.hypot(v2x,v2y);
if(l1<1||l2<1){ctx.lineTo(b.x,b.y);continue}
const th=Math.acos(clamp((v1x*v2x+v1y*v2y)/(l1*l2),-1,1));
if(th<.05||th>Math.PI-.02){ctx.lineTo(b.x,b.y);continue}
const f1=(i-1===0||a.st)?.9:.5,f2=(i+1===pts.length-1||c.st)?.9:.5;
const rad=Math.min(b.wp?14:r,Math.min(l1*f1,l2*f2)*Math.tan(th/2));
if(rad<1)ctx.lineTo(b.x,b.y);else ctx.arcTo(b.x,b.y,c.x,c.y,rad);
}
const z=pts[pts.length-1];ctx.lineTo(z.x,z.y);
}
function legendLayout(ed){const items=ed.lines.map(l=>({l}));if(ed.stations.some(s=>s.breaking))items.push({br:true});const n=Math.max(items.length,1);const cols=n<=4?n:(n<=6?3:4);const rows=Math.max(1,Math.ceil(items.length/cols));return {items,cols,rows,top:1232-(rows*48+(rows-1)*14)}}
function drawLegend(ctx,lg){
const cw=(936-(lg.cols-1)*16)/lg.cols;
lg.items.forEach((it,i)=>{const x=72+(i%lg.cols)*(cw+16),y=lg.top+Math.floor(i/lg.cols)*62;
if(it.l)drawBadge(ctx,it.l,x,y,48,10,24);
else{dashedRing(ctx,x+24,y+24,21,4);ctx.beginPath();ctx.arc(x+24,y+24,10,0,PI2);ctx.fillStyle=K.white;ctx.fill();ctx.lineWidth=6;ctx.strokeStyle=K.ink;ctx.stroke()}
setFont(ctx,600,26,FB);ctx.fillStyle=K.ink;ctx.textBaseline='middle';ctx.fillText(ellipsize(ctx,it.l?(it.l.name||''):'Rendkívüli',cw-62),x+60,y+25);ctx.textBaseline='top'});
}
function autoSubtitle(ed){const m=membership(ed);const t=ed.stations.filter(s=>(m[s.id]||[]).length>1).length;return ed.stations.length+' megálló · '+t+' átszállás'}
function markerR(m){return m.length>1?20:12}
function drawMarker(ctx,ed,s,m,sel){
const lm=lnMap(ed);const r=markerR(m);
if(s.breaking)dashedRing(ctx,s.x,s.y,r+14,4);
ctx.beginPath();ctx.arc(s.x,s.y,r,0,PI2);ctx.fillStyle=K.white;ctx.fill();
ctx.save();
if(m.length>1){ctx.strokeStyle=K.ink;ctx.lineWidth=8}
else if(m.length===1){ctx.strokeStyle=lm[m[0]].color;ctx.lineWidth=7}
else{ctx.strokeStyle=K.orphan;ctx.lineWidth=5;ctx.setLineDash([5,5])}
ctx.stroke();ctx.restore();
if(sel){ctx.save();ctx.strokeStyle='rgba(0,92,165,.9)';ctx.lineWidth=4;ctx.beginPath();ctx.arc(s.x,s.y,r+(s.breaking?26:13),0,PI2);ctx.stroke();ctx.restore()}
}
function labelLayout(ctx,s,m,side){
setFont(ctx,700,30,FC);const name=(s.name||'').trim();const nl=name?wrapText(ctx,name,300):[];let w=0;nl.forEach(t=>{w=Math.max(w,ctx.measureText(t).width)});
const d=(s.date||'').trim().toUpperCase();if(d){setFont(ctx,700,18,FB);w=Math.max(w,trackedWidth(ctx,d,1.8))}
const h=(d?24:0)+nl.length*32;if(!h)return null;
const r=markerR(m)+(s.breaking?14:0),g=10;let x=s.x,top,al='left';
switch(side){
case 'n':al='center';top=s.y-r-g-h;break;
case 's':al='center';top=s.y+r+g;break;
case 'w':al='right';x=s.x-r-12;top=s.y-h/2;break;
case 'ne':x=s.x+12;top=s.y-r-g-h;break;
case 'nw':al='right';x=s.x-12;top=s.y-r-g-h;break;
case 'se':x=s.x+12;top=s.y+r+g;break;
case 'sw':al='right';x=s.x-12;top=s.y+r+g;break;
default:x=s.x+r+12;top=s.y-h/2;
}
const x0=al==='left'?x:al==='right'?x-w:x-w/2;
return {x,top,al,h,w,d,nl,box:{x0,y0:top,x1:x0+w,y1:top+h}};
}
const DRAFT='#C25E00';
function drawDraftMark(ctx,s,m){const r=markerR(m)+(s.breaking?14:0);ctx.save();ctx.strokeStyle=DRAFT;ctx.lineWidth=4;ctx.setLineDash([7,6]);ctx.beginPath();ctx.arc(s.x,s.y,r+10,0,PI2);ctx.stroke();ctx.setLineDash([]);const bx=s.x+(r+6)*.72,by=s.y-(r+6)*.72;ctx.beginPath();ctx.arc(bx,by,12,0,PI2);ctx.fillStyle=DRAFT;ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=K.ground;ctx.stroke();setFont(ctx,800,17,FB);ctx.fillStyle='#FFFFFF';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('!',bx,by+1);ctx.restore()}
function drawStationLabel(ctx,s,m,lay){
const L=lay||labelLayout(ctx,s,m,s.side);if(!L)return;let y=L.top;ctx.textBaseline='top';
if(L.d){setFont(ctx,700,18,FB);ctx.fillStyle=K.muted;tracked(ctx,L.d,L.x,y+2,1.8,L.al);y+=24}
setFont(ctx,700,30,FC);ctx.fillStyle=K.ink;ctx.textAlign=L.al;L.nl.forEach(t=>{ctx.fillText(t,L.x,y);y+=32});ctx.textAlign='left';
}
function drawGrid(ctx,lgTop){
ctx.save();ctx.fillStyle=K.grid;
for(let x=40;x<=1040;x+=40)for(let y=300;y<=lgTop-30;y+=40){ctx.beginPath();ctx.arc(x,y,2.2,0,PI2);ctx.fill()}
ctx.strokeStyle='rgba(0,92,165,.45)';ctx.lineWidth=2;ctx.setLineDash([10,8]);ctx.strokeRect(30,282,1020,lgTop-30-282);ctx.restore();
}

const MCTX=document.createElement('canvas').getContext('2d');
function mapObstacles(ed){const pts=[];ed.lines.forEach(l=>{const P=linePoints(ed,l);for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/10));for(let k=0;k<=n;k++)pts.push({x:a.x+(b.x-a.x)*k/n,y:a.y+(b.y-a.y)*k/n})}});return pts}
function markersOf(ed,memb){return ed.stations.map(s=>({id:s.id,x:s.x,y:s.y,r:markerR(memb[s.id]||[])+(s.breaking?14:0)}))}
function labelCost(L,sid,others,pts,markers,lgTop){
let c=0;const b=L.box;
if(b.x0<36||b.x1>1044||b.y0<276||b.y1>lgTop-8)c+=400;
for(const p of pts){if(p.x>b.x0-8&&p.x<b.x1+8&&p.y>b.y0-8&&p.y<b.y1+8)c+=6}
for(const mk of markers){if(mk.id!==sid&&b.x0<mk.x+mk.r+4&&b.x1>mk.x-mk.r-4&&b.y0<mk.y+mk.r+4&&b.y1>mk.y-mk.r-4)c+=120}
for(const o of others){if(o&&b.x0<o.x1+6&&b.x1+6>o.x0&&b.y0<o.y1+6&&b.y1+6>o.y0)c+=200}
return c;
}
function collisions(ed){
const memb=membership(ed);const pts=mapObstacles(ed);const lg=legendLayout(ed);const mk=markersOf(ed,memb);
const lays=ed.stations.map(s=>labelLayout(MCTX,s,memb[s.id]||[],s.side));
const bad=[];
ed.stations.forEach((s,i)=>{const L=lays[i];if(!L)return;const others=lays.map((x,j)=>j!==i&&x?x.box:null);if(labelCost(L,s.id,others,pts,mk,lg.top)>=100)bad.push({id:s.id,box:L.box})});
return bad;
}
function autoArrange(ed){
const memb=membership(ed);const pts=mapObstacles(ed);const lg=legendLayout(ed);const mk=markersOf(ed,memb);
const cur={};ed.stations.forEach(s=>cur[s.id]=s.side);
for(let pass=0;pass<4;pass++){
ed.stations.forEach(s=>{
const m=memb[s.id]||[];
const others=ed.stations.filter(o=>o.id!==s.id).map(o=>{const L=labelLayout(MCTX,o,memb[o.id]||[],cur[o.id]);return L?L.box:null});
let best=cur[s.id],bc=Infinity;
SIDES.forEach(sd=>{const L=labelLayout(MCTX,s,m,sd[0]);if(!L)return;let c=labelCost(L,s.id,others,pts,mk,lg.top);if(sd[0]!==cur[s.id])c+=3;if(c<bc){bc=c;best=sd[0]}});
cur[s.id]=best;
});
}
let n=0;ed.stations.forEach(s=>{if(s.side!==cur[s.id]){s.side=cur[s.id];n++}});return n;
}

function drawCover(ctx,ed,i,n,o){
const lg=legendLayout(ed);
if(o.grid)drawGrid(ctx,lg.top);
const memb=membership(ed);
for(let k=ed.lines.length-1;k>=0;k--){const l=ed.lines[k];const pts=linePoints(ed,l);if(pts.length<2)continue;strokeLine(ctx,l,pts)}
if(o.editor)ed.lines.forEach(l=>Object.keys(l.wps||{}).forEach(id=>drawWpHandle(ctx,l.wps[id],l.color,o.wsel===id)));
ed.stations.forEach(s=>drawMarker(ctx,ed,s,memb[s.id]||[],o.sel===s.id));
if(o.editor)ed.stations.forEach(s=>{if(s.draft)drawDraftMark(ctx,s,memb[s.id]||[])});
ed.stations.forEach(s=>drawStationLabel(ctx,s,memb[s.id]||[]));
ctx.textBaseline='top';
let bd=(ed.badge||'').trim().toUpperCase();let pw=0;
if(bd){let bfs=18;setFont(ctx,700,bfs,FB);while(bfs>12&&trackedWidth(ctx,bd,2.2)+36>560){bfs--;setFont(ctx,700,bfs,FB)}while(bd.length>2&&trackedWidth(ctx,bd,2.2)+36>560)bd=bd.replace(/…$/,'').slice(0,-1)+'…';pw=trackedWidth(ctx,bd,2.2)+36;const px=W-72-pw;rr(ctx,px,57,pw,40,20);ctx.lineWidth=2;ctx.strokeStyle=K.ink;ctx.stroke();ctx.fillStyle=K.ink;ctx.textBaseline='middle';tracked(ctx,bd,px+18,78,2.2,'left');ctx.textBaseline='top'}
let eb=(ed.eyebrow||'').toUpperCase();const ew=936-(pw?pw+24:0);let efs=22;setFont(ctx,700,efs,FB);while(efs>14&&trackedWidth(ctx,eb,3.5)>ew){efs--;setFont(ctx,700,efs,FB)}while(eb.length>2&&trackedWidth(ctx,eb,3.5)>ew)eb=eb.replace(/…$/,'').slice(0,-1)+'…';ctx.fillStyle=K.muted;tracked(ctx,eb,72,66+(22-efs)*.5,3.5,'left');
const t=ed.title||'';const fs=fitSize(ctx,t,800,116,FC,936,60);setFont(ctx,800,fs,FC);ctx.fillStyle=K.ink;ctx.fillText(ellipsize(ctx,t,936),72,104+(116-fs)*.6);
const sub=(ed.subtitle||'').trim()||autoSubtitle(ed);const sfs=fitSize(ctx,sub,500,26,FB,936,18);setFont(ctx,500,sfs,FB);ctx.fillStyle=K.muted;ctx.fillText(ellipsize(ctx,sub,936),72,234+(26-sfs)*.5);
drawLegend(ctx,lg);
drawFooter(ctx,H,ed.footLeft,ed.footRight);
let warn=null;
if(o.editor&&o.collide){const bad=collisions(ed);if(bad.length){ctx.save();ctx.strokeStyle='rgba(228,31,24,.95)';ctx.lineWidth=3;ctx.setLineDash([7,5]);bad.forEach(b=>ctx.strokeRect(b.box.x0-5,b.box.y0-5,b.box.x1-b.box.x0+10,b.box.y1-b.box.y0+10));ctx.restore();warn=bad.length+' felirat ütközik vagy lelóg (pirossal keretezve). A „Feliratok rendezése” gomb szétválogatja őket.'}}
if(!warn&&ed.stations.some(s=>s.y>lg.top-40))warn='Egy megálló túl közel van a jelmagyarázathoz, húzd feljebb.';
return {warn};
}
function footRightFor(ed,i){const nx=ed.slides[i+1];if(!nx)return '';if(nx.type==='transfer')return 'Átszállás következik →';if(nx.type==='next')return 'Következő járat →';if(nx.type==='line')return 'Következő vonal →';return 'Lapozz →'}
function srcLine(s){const a=[];if(s.source.trim())a.push('Forrás: '+s.source.trim());if(s.img&&s.img.credit.trim())a.push('Fotó: '+s.img.credit.trim());return a.join(' · ')}
const MIN_S=.62;
function scales(a,b,st){const r=[];for(let s=a;s>=b-1e-9;s-=st)r.push(Math.round(s*100)/100);return r}
function cutLast(ctx,lines,maxW){if(!lines.length)return lines;const o=lines.slice();let t=o[o.length-1];while(t.length&&ctx.measureText(t+'…').width>maxW)t=t.slice(0,-1);o[o.length-1]=t.replace(/[\s,.;:–-]+$/,'')+'…';return o}
function pctPart(sc){return sc<.995?'kisebb betű ('+Math.round(sc*100)+'%)':null}
function fitInfo(parts){const p=parts.filter(Boolean);return p.length?'Sok a szöveg, ezért a dia alkalmazkodott: '+p.join(', ')+'.':null}
const CUT_WARN='Ennyi szöveg már csak olvashatatlanul kicsin férne el, ezért a vége le van vágva (…). Rövidíts, vagy bontsd két diára.';

function fitSrc(ctx,text,maxW,base){const mn=Math.min(base,Math.max(16,base-4));let z=base;setFont(ctx,400,z,FB);while(z>mn&&ctx.measureText(text).width>maxW){z--;setFont(ctx,400,z,FB)}const lines=ctx.measureText(text).width>maxW?wrapText(ctx,text,maxW):[text];return {s:z,lines,lh:Math.round(z*1.3)}}
function prevLabel(p){return 'Folytatás: '+(p.date||edLabel(p.ed))}
let LCTX=null;
function slideNumbers(ed){const r={line:{},transfer:{}};ed.slides.forEach((sl,i)=>{if(sl.type==='line'&&sl.lineId&&r.line[sl.lineId]==null)r.line[sl.lineId]=i+1;if(sl.type==='transfer'&&sl.stationId&&r.transfer[sl.stationId]==null)r.transfer[sl.stationId]=i+1});return r}
function chipSpecs(ctx,s,two,isLast){
const C=LCTX;const out=[];
const d=(s.date||'').trim().toUpperCase();
if(d){setFont(ctx,700,20,FB);out.push({w:trackedWidth(ctx,d,2),gap:16,f:(x,y)=>{setFont(ctx,700,20,FB);ctx.fillStyle=K.muted;ctx.textBaseline='middle';tracked(ctx,d,x,y+19,2,'left');ctx.textBaseline='top'}})}
if(C){
(C.memb[s.id]||[]).filter(id=>id!==C.l.id).forEach(id=>{const ol=C.lm[id];if(!ol)return;const num=C.nums.line[id];const t=(two?'':'Átszállás: ')+(ol.name||'')+(num&&num!==C.cur?' · '+num+'. dia':'');setFont(ctx,600,20,FB);out.push({w:56+ctx.measureText(t).width,gap:10,f:(x,y)=>chipTransfer(ctx,ol,x,y,'',t)})});
const tn=C.nums.transfer[s.id];if(tn&&tn!==C.cur){const t=(two?'Közelről: ':'Átszállás közelről: ')+tn+'. dia';setFont(ctx,600,20,FB);out.push({w:ctx.measureText(t).width+28,gap:10,f:(x,y)=>chipOutline(ctx,t,x,y)})}
}
if(s.breaking){setFont(ctx,700,18,FB);out.push({w:trackedWidth(ctx,'RENDKÍVÜLI',1.4)+28,gap:10,f:(x,y)=>chipFill(ctx,'Rendkívüli',x,y,YEL,DARK)})}
if(s.prev){const t=prevLabel(s.prev);setFont(ctx,600,20,FB);out.push({w:ctx.measureText(t).width+28,gap:10,f:(x,y)=>chipOutline(ctx,t,x,y)})}
if(isLast){setFont(ctx,700,18,FB);out.push({w:trackedWidth(ctx,'VÉGÁLLOMÁS',1.4)+28,gap:10,f:(x,y)=>chipFill(ctx,'Végállomás',x,y,K.ink,K.white)})}
if(C&&C.editor&&s.draft){setFont(ctx,700,18,FB);out.push({w:trackedWidth(ctx,'FÉLKÉSZ',1.4)+28,gap:10,opt:true,f:(x,y)=>chipFill(ctx,'Félkész',x,y,DRAFT,'#FFFFFF')})}
return out;
}
function chipRows(specs,w){const rows=[[]];let x=0;specs.forEach(sp=>{if(x>0&&x+sp.w>w){if(sp.opt)return;rows.push([]);x=0}rows[rows.length-1].push({sp,x});x+=sp.w+sp.gap});return rows}
function stopBlockH(b){let h=b.chipH+8+b.nl.length*b.nameS;if(b.sl.length)h+=10+b.sl.length*b.lh;if(b.sf)h+=8+b.sf.lines.length*b.sf.lh;if(b.img)h=Math.max(h,b.imgSz+8);return h}
function stopBlock(ctx,s,sc,TW,imgSz,two,isLast){
let nameS=Math.round(44*sc);const bodyS=Math.round(26*sc),lh=Math.round(bodyS*1.35),srcS=Math.max(15,Math.round(20*sc));
const w=s.img?TW-imgSz-18:TW;
const longest=()=>Math.max(...stName(s).split(/\s+/).map(x=>ctx.measureText(x).width));
setFont(ctx,700,nameS,FC);while(nameS>24&&longest()>w){nameS-=2;setFont(ctx,700,nameS,FC)}const nl=wrapText(ctx,stName(s),w);
setFont(ctx,400,bodyS,FB);const sl=s.summary.trim()?wrapText(ctx,s.summary.trim(),w):[];
const src=srcLine(s);const rows=chipRows(chipSpecs(ctx,s,two,isLast),w);const b={s,nameS,bodyS,lh,srcS,w,nl,sl,src,sf:src?fitSrc(ctx,src,w,srcS):null,img:!!s.img,imgSz,cut:false,rows,chipH:36+Math.max(0,rows.length-1)*42};b.h=stopBlockH(b);return b;
}
function colH(bl,a,z,g){let h=0;for(let i=a;i<z;i++)h+=bl[i].h;return h+Math.max(0,z-a-1)*g}
function layLine(ctx,stops,v,sc){
const two=v==='C',TOP=v==='A'?348:262,BOT=1222,TW=two?348:792,imgSz=Math.round((two?84:132)*Math.max(sc,.75)),g=Math.round(24*sc);
const bl=stops.map((s,k)=>stopBlock(ctx,s,sc,TW,imgSz,two,k===stops.length-1&&stops.length>1));
let cols=[{a:0,z:stops.length}];
if(two&&stops.length>1){let best=1,bv=1e9;for(let m=1;m<stops.length;m++){const v2=Math.max(colH(bl,0,m,g),colH(bl,m,stops.length,g));if(v2<bv){bv=v2;best=m}}cols=[{a:0,z:best},{a:best,z:stops.length}]}
const L={v,two,TOP,BOT,TW,imgSz,g,bl,cols,sc,over:false};
L.maxH=Math.max(...cols.map(c=>colH(bl,c.a,c.z,g)));L.fits=L.maxH<=BOT-TOP;return L;
}
function trimLine(L){
const lim=L.BOT-L.TOP;let guard=600;
const ch=c=>colH(L.bl,c.a,c.z,L.g);
while(Math.max(...L.cols.map(ch))>lim&&guard-->0){
const col=L.cols.reduce((m,c)=>ch(c)>ch(m)?c:m,L.cols[0]);
let bi=-1,bn=0;for(let i=col.a;i<col.z;i++){if(L.bl[i].sl.length>bn){bn=L.bl[i].sl.length;bi=i}}
if(bi<0)break;const b=L.bl[bi];b.sl=b.sl.slice(0,-1);b.cut=true;b.h=stopBlockH(b);
}
L.maxH=Math.max(...L.cols.map(ch));
}
function pickLine(ctx,stops){
const tryV=(v,ss)=>{for(const s of ss){const L=layLine(ctx,stops,v,s);if(L.fits)return L}return null};
const canC=stops.length>=4;
const a=tryV('A',scales(1,.86,.02));if(a)return a;
let b=tryV('B',scales(1,.74,.02)),c=canC?tryV('C',scales(1,.74,.02)):null;
if(b||c)return b&&c?(c.sc>b.sc+.08?c:b):(b||c);
b=tryV('B',scales(.72,MIN_S,.02));c=canC?tryV('C',scales(.72,MIN_S,.02)):null;
if(b||c)return b&&c?(c.sc>b.sc+.04?c:b):(b||c);
const L=layLine(ctx,stops,canC?'C':'B',MIN_S);L.over=true;trimLine(L);return L;
}
function drawLineSlide(ctx,ed,sl,i,n,o){
const l=lnMap(ed)[sl.lineId];drawTopRow(ctx,'Vonal közelről',(i+1)+' / '+n);
if(!l){drawNote(ctx,'Válassz vonalat ehhez a diához.',620);drawFooter(ctx,H,footId(ed),footRightFor(ed,i));return {warn:'Ehhez a diához még nincs vonal kiválasztva.'}}
const st=stMap(ed),memb=membership(ed),lm=lnMap(ed);
const stops=l.stops.map(id=>st[id]).filter(Boolean);
const tc=stops.filter(s=>(memb[s.id]||[]).length>1).length;
LCTX={memb,lm,l,nums:slideNumbers(ed),cur:i+1,editor:!!(o&&o.editor)};
const L=stops.length?pickLine(ctx,stops):null;
const nm=l.name||'Névtelen vonal';const sub=stops.length+' megálló · '+tc+' átszállás';
if(!L||L.v==='A'){drawBadge(ctx,l,72,108,96,18,48);const ts=fitSize(ctx,nm,800,112,FC,812,56);setFont(ctx,800,ts,FC);ctx.fillStyle=K.ink;ctx.textBaseline='middle';ctx.fillText(ellipsize(ctx,nm,812),196,158);ctx.textBaseline='top';setFont(ctx,500,26,FB);ctx.fillStyle=K.muted;ctx.fillText(sub,72,236)}
else{drawBadge(ctx,l,72,104,64,14,32);const ts=fitSize(ctx,nm,800,76,FC,856,44);setFont(ctx,800,ts,FC);ctx.fillStyle=K.ink;ctx.textBaseline='middle';ctx.fillText(ellipsize(ctx,nm,856),152,136);ctx.textBaseline='top';setFont(ctx,500,24,FB);ctx.fillStyle=K.muted;ctx.fillText(sub,72,190)}
if(!L){drawNote(ctx,'Ezen a vonalon még nincs megálló.',620);drawFooter(ctx,H,footId(ed),footRightFor(ed,i));return {}}
const avail=L.BOT-L.TOP;
let gap=64;L.cols.forEach(c=>{const cnt=c.z-c.a;if(cnt>1){let s2=0;for(let k=c.a;k<c.z;k++)s2+=L.bl[k].h;gap=Math.min(gap,(avail-s2)/(cnt-1))}});gap=Math.max(L.g,gap);
const mk=L.two?.85:1;
L.cols.forEach((c,ci)=>{
const cnt=c.z-c.a;if(!cnt)return;
const x0=72+ci*488,LX=L.two?x0+44:140,X=L.two?x0+100:216,stub=L.two?40:76,xmax=X+L.TW;
const ys=[];let yy=L.TOP;for(let k=c.a;k<c.z;k++){ys.push(yy);yy+=L.bl[k].h+gap}
const cy=ys.map(t=>t+18);
let y1=cy[0],y2=cy[cy.length-1];
if(L.two&&ci===0&&L.cols.length>1)y2=Math.min(L.BOT+14,y2+70);
if(L.two&&ci===1)y1=Math.max(L.TOP-44,y1-70);
if(y2>y1){if(l.dashed)dashedStroke(ctx,l.color,LX,y1,LX,y2,16,[30,22]);else{ctx.fillStyle=l.color;rr(ctx,LX-8,y1-8,16,y2-y1+16,8);ctx.fill()}}
for(let k=c.a;k<c.z;k++){const s=L.bl[k].s;const ot=(memb[s.id]||[]).filter(id=>id!==l.id);if(ot.length){ctx.fillStyle=lm[ot[0]].color;rr(ctx,LX-stub,cy[k-c.a]-8,X-14-(LX-stub),16,8);ctx.fill()}}
for(let k=c.a;k<c.z;k++){const s=L.bl[k].s,y=cy[k-c.a];const tr=(memb[s.id]||[]).length>1;if(s.breaking)dashedRing(ctx,LX,y,(tr?42:34)*mk,4);ctx.beginPath();ctx.arc(LX,y,(tr?23.5:16)*mk,0,PI2);ctx.fillStyle=K.white;ctx.fill();ctx.lineWidth=tr?9:8;ctx.strokeStyle=tr?K.ink:l.color;ctx.stroke()}
for(let k=c.a;k<c.z;k++){
const b=L.bl[k],s=b.s,top=ys[k-c.a];
b.rows.forEach((row,ri)=>row.forEach(it=>it.sp.f(X+it.x,top+ri*42)));
setFont(ctx,700,b.nameS,FC);ctx.fillStyle=K.ink;b.nl.forEach((t,j)=>ctx.fillText(t,X,top+b.chipH+8+j*b.nameS));
let y=top+b.chipH+8+b.nl.length*b.nameS;
if(b.sl.length){y+=10;setFont(ctx,400,b.bodyS,FB);ctx.fillStyle=K.body;(b.cut?cutLast(ctx,b.sl,b.w):b.sl).forEach(t=>{ctx.fillText(t,X,y);y+=b.lh})}
if(b.sf){y+=8;setFont(ctx,400,b.sf.s,FB);ctx.fillStyle=K.muted;b.sf.lines.forEach(t=>{ctx.fillText(t,X,y);y+=b.sf.lh})}
if(s.img){const z=b.imgSz;drawPhoto(ctx,s.img,X+L.TW-z,top+4,z,z,o,14);rr(ctx,X+L.TW-z,top+4,z,z,14);ctx.lineWidth=2;ctx.strokeStyle='rgba(128,128,128,.25)';ctx.stroke()}
}
});
drawFooter(ctx,H,footId(ed),footRightFor(ed,i));
const cut=L.bl.some(b=>b.cut);
return {info:fitInfo([pctPart(L.sc),L.v==='B'?'tömörebb fejléc':null,L.v==='C'?'két hasábos elrendezés':null]),warn:cut?CUT_WARN:(L.maxH>avail+1?'Túl sok megálló van ezen a vonalon egy diához. Bontsd két vonal-diára, vagy rövidítsd a neveket.':null)};
}

function barV(ctx,l,x,y1,y2){if(l.dashed)dashedStroke(ctx,l.color,x,y1,x,y2,16,[30,22]);else{ctx.fillStyle=l.color;rr(ctx,x-8,y1,16,y2-y1,8);ctx.fill()}}
function barH(ctx,l,x1,x2,y){if(l.dashed)dashedStroke(ctx,l.color,x1,y,x2,y,16,[30,22]);else{ctx.fillStyle=l.color;ctx.fillRect(x1,y-8,x2-x1,16)}}
function tFinish(T){
if(T.cols===2){const ml=Math.max(T.blocks[0].lines.length,T.blocks[1].lines.length);T.blocks.forEach((bk,k)=>{bk.x=72+k*(T.cw+40);bk.y=T.y0});T.end=T.y0+28+T.hs+12+ml*T.lh}
else{let y=T.y0;T.blocks.forEach(bk=>{bk.x=72;bk.y=y;y+=28+T.hs+12+bk.lines.length*T.lh+28});T.end=y-28}
T.srcY=null;if(T.sf){const sh=T.sf.lines.length*T.sf.lh;T.srcY=Math.max(T.end+30,1174-sh);T.end=T.srcY+sh}
T.fits=T.end<=1236;return T;
}
function layTransfer(ctx,s,sl,a,b,d,cols,sc,srcs){
const cy=120+280*d,Yd=120+560*d,yDate=Yd+32,yName=yDate+36;
const nm=stName(s);const ns=fitSize(ctx,nm,800,Math.round(120*Math.min(1,sc+.12)*(.75+.25*d)),FC,936,48);
const bs=Math.round(25*sc),lh=Math.round(bs*1.36),hs=Math.round(34*Math.max(sc,.8)),cw=cols===2?448:936;
setFont(ctx,400,bs,FB);
const blocks=[[a,sl.textA],[b,sl.textB]].map(p=>({l:p[0],lines:wrapText(ctx,p[1]||'',cw),cut:false}));
return tFinish({d,cols,sc,cy,Yd,yDate,yName,nm,ns,bs,lh,hs,cw,blocks,srcs,sf:srcs?fitSrc(ctx,srcs,936,20):null,y0:yName+ns+44});
}
function pickTransfer(ctx,s,sl,a,b,srcs){
const c1=[[2,1],[2,.8],[1,.8],[2,.62],[1,.62]],c2=[[2,.62],[1,.62],[2,.45],[1,.45]];
for(const sc of scales(1,.86,.02))for(const cb of c1){const T=layTransfer(ctx,s,sl,a,b,cb[1],cb[0],sc,srcs);if(T.fits)return T}
for(const sc of scales(1,MIN_S,.02))for(const cb of c2){const T=layTransfer(ctx,s,sl,a,b,cb[1],cb[0],sc,srcs);if(T.fits)return T}
const A=layTransfer(ctx,s,sl,a,b,.45,2,MIN_S,srcs),B=layTransfer(ctx,s,sl,a,b,.45,1,MIN_S,srcs);const T=A.end<=B.end?A:B;
let guard=400;while(!T.fits&&guard-->0){const bk=T.blocks[0].lines.length>=T.blocks[1].lines.length?T.blocks[0]:T.blocks[1];if(!bk.lines.length)break;bk.lines=bk.lines.slice(0,-1);bk.cut=true;tFinish(T)}
T.over=true;return T;
}
function drawTransfer(ctx,ed,sl,i,n,o){
drawTopRow(ctx,'Átszállás',(i+1)+' / '+n);
const s=stMap(ed)[sl.stationId];const m=s?(membership(ed)[s.id]||[]):[];const lm=lnMap(ed);
if(!s||m.length<2){drawNote(ctx,'Válassz átszálló megállót ehhez a diához.',620);drawFooter(ctx,H,footId(ed),footRightFor(ed,i));return {warn:'Átszálláshoz olyan megálló kell, amelyen legalább két vonal halad át.'}}
let a=lm[m[0]],b=lm[m[1]];if(sl.swap){const t=a;a=b;b=t}
const srcs=[sl.sources.trim()?'Források: '+sl.sources.trim():'',sl.img&&sl.img.credit.trim()?'Fotó: '+sl.img.credit.trim():''].filter(Boolean).join(' · ');
const T=pickTransfer(ctx,s,sl,a,b,srcs);const d=T.d,cy=T.cy,f=.55+.45*d;
barV(ctx,b,540,140,120+540*d);barH(ctx,a,0,1080,cy);
let R;
if(sl.img){R=Math.round(170*Math.max(d,.5));if(s.breaking)dashedRing(ctx,540,cy,R+30,5);drawPhoto(ctx,sl.img,540-R,cy-R,2*R,2*R,o,R);ctx.beginPath();ctx.arc(540,cy,R,0,PI2);ctx.lineWidth=Math.max(10,16*d);ctx.strokeStyle=K.ink;ctx.stroke()}
else{R=57*f;if(s.breaking)dashedRing(ctx,540,cy,R+33*f,5);ctx.beginPath();ctx.arc(540,cy,R,0,PI2);ctx.fillStyle=K.white;ctx.fill();ctx.lineWidth=18*f;ctx.strokeStyle=K.ink;ctx.stroke()}
const dy=cy-172,dx=dy<R+10?Math.sqrt(Math.max(0,(R+10)*(R+10)-dy*dy)):0;
const nums=slideNumbers(ed),sfx=q=>nums.line[q.id]?' · '+nums.line[q.id]+'. dia':'';lineChip(ctx,b,540+Math.max(36,dx+18),150,sfx(b));lineChip(ctx,a,72,cy+36,sfx(a));
setFont(ctx,700,24,FB);ctx.fillStyle=K.muted;tracked(ctx,((s.date.trim()?s.date.trim()+' · ':'')+'itt két vonal találkozik').toUpperCase(),72,T.yDate,2.4,'left');
setFont(ctx,800,T.ns,FC);ctx.fillStyle=K.ink;ctx.fillText(ellipsize(ctx,T.nm,936),72,T.yName);
T.blocks.forEach(bk=>{const l=bk.l,w=T.cw;ctx.fillStyle=l.color;ctx.fillRect(bk.x,bk.y,w,8);setFont(ctx,700,T.hs,FC);ctx.fillStyle=K.ink;ctx.fillText(ellipsize(ctx,Art(l.name)+' '+(l.name||'').toLowerCase()+' felől',w),bk.x,bk.y+28);setFont(ctx,400,T.bs,FB);ctx.fillStyle=K.body;(bk.cut?cutLast(ctx,bk.lines,w):bk.lines).forEach((t,j)=>ctx.fillText(t,bk.x,bk.y+28+T.hs+12+j*T.lh))});
if(T.sf){setFont(ctx,400,T.sf.s,FB);ctx.fillStyle=K.muted;T.sf.lines.forEach((t,j)=>ctx.fillText(t,72,T.srcY+j*T.sf.lh))}
drawFooter(ctx,H,footId(ed),footRightFor(ed,i));
const cut=T.blocks.some(x=>x.cut);
return {info:fitInfo([pctPart(T.sc),d<.99?'kisebb ábra':null,T.cols===1?'egymás alatti hasábok':null]),warn:cut?CUT_WARN:(T.fits?null:'Túl hosszú a szöveg ezen a dián, rövidítsd.')};
}

function numColor(ed,k){const ls=ed.lines;if(!ls.length)return K.ink;const c=ls[k%ls.length].color;return lum(c)>.4?K.ink:c}
function nextItemH(N,it){const th=Math.max(it.tl.length*Math.round(N.tS*1.12),Math.round(N.numS*.82));return th+(it.bl.length?8+it.bl.length*N.lh:0)}
function nextEnd(N){let y=N.iy;N.items.forEach((it,j)=>{y+=nextItemH(N,it)+(j<N.items.length-1?N.ig:0)});N.end=y;N.fits=y<=1236;return N}
function layNext(ctx,ed,sl,sc,g){
const t=sl.title||'';const ts=fitSize(ctx,t,800,Math.round(140*(.72+.28*g)),FC,936,56);
const subS=Math.round(26*Math.max(sc,.85));setFont(ctx,500,subS,FB);const subL=sl.subtitle.trim()?wrapText(ctx,sl.subtitle.trim(),936).slice(0,2):[];
const subY=104+ts+18;const subEnd=subY+subL.length*Math.round(subS*1.3);
const k=Math.min(ed.lines.length,8);const gap=(k>1?Math.min(60,240/(k-1)):0)*g;const spread=Math.max(0,k-1)*gap;
const boxPad=Math.round(36*Math.max(g,.6));
const gTop=subEnd+Math.round(80*g)+16;const center=gTop+boxPad+spread/2;const bot=center+spread/2+boxPad;
const iy=bot+(sl.terminus.trim()?Math.round(64+40*g):Math.round(40+40*g));
const numS=Math.round(56*sc),tS=Math.round(36*sc),bS=Math.round(25*sc),lh=Math.round(bS*1.36),ig=Math.round(40*sc),tx=72+Math.round(100*Math.max(sc,.8));
const items=[];
sl.items.forEach(it=>{if(!it.title.trim()&&!it.text.trim())return;setFont(ctx,700,tS,FC);const tl=it.title.trim()?wrapText(ctx,it.title.trim(),1008-tx):[];setFont(ctx,400,bS,FB);const bl=it.text.trim()?wrapText(ctx,it.text.trim(),1008-tx):[];items.push({tl,bl,cut:false})});
return nextEnd({ts,subS,subL,subY,k,gap,center,bot,boxPad,iy,numS,tS,bS,lh,ig,tx,items,sc,g});
}
function pickNext(ctx,ed,sl){
for(const sc of scales(1,.86,.02))for(const g of [1,.72,.45]){const N=layNext(ctx,ed,sl,sc,g);if(N.fits)return N}
for(const sc of scales(.84,MIN_S,.02)){const N=layNext(ctx,ed,sl,sc,.45);if(N.fits)return N}
const N=layNext(ctx,ed,sl,MIN_S,.45);let guard=300;
while(!N.fits&&guard-->0){let bi=-1,bn=0;N.items.forEach((it,j)=>{if(it.bl.length>bn){bn=it.bl.length;bi=j}});if(bi<0)break;const it=N.items[bi];it.bl=it.bl.slice(0,-1);it.cut=true;nextEnd(N)}
N.over=true;return N;
}
function drawNext(ctx,ed,sl,i,n,o){
drawTopRow(ctx,'Következő járat',(i+1)+' / '+n);
const N=pickNext(ctx,ed,sl);
setFont(ctx,800,N.ts,FC);ctx.fillStyle=K.ink;ctx.fillText(ellipsize(ctx,sl.title||'',936),72,104);
setFont(ctx,500,N.subS,FB);ctx.fillStyle=K.muted;N.subL.forEach((t,j)=>ctx.fillText(t,72,N.subY+j*Math.round(N.subS*1.3)));
const ls=ed.lines.slice(0,8),k=ls.length;const lw=k>1?Math.min(16,Math.max(6,N.gap*.7)):16;
const ys=ls.map((l,j)=>N.center-(k-1)*N.gap/2+j*N.gap);
ls.forEach((l,j)=>{const y=ys[j];if(l.dashed)dashedStroke(ctx,l.color,0,y,850,y,lw,[30,22]);else{ctx.fillStyle=l.color;rr(ctx,-10,y-lw/2,570,lw,lw/2);ctx.fill();dashedStroke(ctx,l.color,590,y,850,y,lw,[34,20])}});
const top=N.bot-2*N.boxPad-(k>1?(k-1)*N.gap:0);
rr(ctx,856,top,64,N.bot-top,32);ctx.fillStyle=K.white;ctx.fill();ctx.lineWidth=12;ctx.strokeStyle=K.ink;ctx.stroke();
if(sl.terminus.trim()){setFont(ctx,700,20,FB);ctx.fillStyle=K.muted;tracked(ctx,sl.terminus.trim().toUpperCase(),888,N.bot+26,2,'center')}
let y=N.iy;
N.items.forEach((it,j)=>{setFont(ctx,800,N.numS,FC);ctx.fillStyle=numColor(ed,j);ctx.fillText(pad(j+1),72,y);setFont(ctx,700,N.tS,FC);ctx.fillStyle=K.ink;const tlh=Math.round(N.tS*1.12);it.tl.forEach((t,q)=>ctx.fillText(t,N.tx,y+2+q*tlh));const by=y+Math.max(it.tl.length*tlh,Math.round(N.numS*.82))+8;setFont(ctx,400,N.bS,FB);ctx.fillStyle=K.body;(it.cut?cutLast(ctx,it.bl,1008-N.tx):it.bl).forEach((t,q)=>ctx.fillText(t,N.tx,by+q*N.lh));y+=nextItemH(N,it)+N.ig});
drawFooter(ctx,H,footId(ed),sl.footRight);
const cut=N.items.some(x=>x.cut);
return {info:fitInfo([pctPart(N.sc),N.g<.99?'kisebb ábra':null]),warn:cut?CUT_WARN:(N.fits?null:'A lista túl hosszú, rövidítsd a szövegeket.')};
}

function photoBlockH(P){return (P.hasRow?48:0)+(P.title?P.ts+12:0)+(P.cap.length?P.cap.length*P.lh+8:0)+(P.cf?P.cf.lines.length*P.cf.lh+4:0)}
function layPhoto(ctx,sl,title,credit,hasRow,sc){
const ts=title?fitSize(ctx,title,800,Math.round(76*Math.max(sc,.75)),FC,936,40):0;
const cs=Math.round(25*sc),lh=Math.round(cs*1.36);setFont(ctx,400,cs,FB);const cap=sl.caption.trim()?wrapText(ctx,sl.caption.trim(),936):[];
const P={ts,cs,lh,cap,hasRow,title,credit,sc,cut:false,cf:credit?fitSrc(ctx,'Fotó: '+credit,936,20):null};P.blockH=photoBlockH(P);P.fits=P.blockH<=1226-424;return P;
}
function pickPhoto(ctx,sl,title,credit,hasRow){
for(const sc of scales(1,MIN_S,.02)){const P=layPhoto(ctx,sl,title,credit,hasRow,sc);if(P.fits)return P}
const P=layPhoto(ctx,sl,title,credit,hasRow,MIN_S);let guard=300;
while(!P.fits&&P.cap.length&&guard-->0){P.cap=P.cap.slice(0,-1);P.cut=true;P.blockH=photoBlockH(P);P.fits=P.blockH<=1226-424}
P.over=true;return P;
}
function drawPhotoSlide(ctx,ed,sl,i,n,o){
drawTopRow(ctx,'Fotó',(i+1)+' / '+n);
const st=stMap(ed)[sl.stationId]||null;const lm=lnMap(ed);const ls=st?(membership(ed)[st.id]||[]).map(id=>lm[id]).filter(Boolean):[];
const title=sl.title.trim()||(st?stName(st):'');
const credit=sl.img?sl.img.credit.trim():'';
const hasRow=!!(st&&((st.date||'').trim()||ls.length||st.prev));
const P=pickPhoto(ctx,sl,title,credit,hasRow);
const top=1226-P.blockH;const pb=Math.max(380,top-44);
drawPhoto(ctx,sl.img,0,120,1080,pb-120,o,0);
const l0=ls[0];
if(l0&&l0.dashed)dashedStroke(ctx,l0.color,0,pb,1080,pb,16,[30,22]);else{ctx.fillStyle=l0?l0.color:K.ink;ctx.fillRect(0,pb-8,1080,16)}
if(st){const tr=ls.length>1;if(st.breaking)dashedRing(ctx,140,pb,tr?42:34,4);ctx.beginPath();ctx.arc(140,pb,tr?23.5:16,0,PI2);ctx.fillStyle=K.white;ctx.fill();ctx.lineWidth=tr?9:8;ctx.strokeStyle=tr?K.ink:(l0?l0.color:K.ink);ctx.stroke()}
let y=Math.max(top,pb+36);
if(hasRow){let x=72;const d=(st.date||'').trim().toUpperCase();if(d){setFont(ctx,700,20,FB);ctx.fillStyle=K.muted;ctx.textBaseline='middle';x+=tracked(ctx,d,x,y+19,2,'left')+16;ctx.textBaseline='top'}ls.forEach(l=>{setFont(ctx,600,20,FB);const w=56+ctx.measureText(l.name||'').width;if(x+w<=1008){chipTransfer(ctx,l,x,y,'');x+=w+10}});if(st.prev){const t=prevLabel(st.prev);setFont(ctx,600,20,FB);if(x+ctx.measureText(t).width+28<=1008)chipOutline(ctx,t,x,y)}y+=48}
if(P.title){setFont(ctx,800,P.ts,FC);ctx.fillStyle=K.ink;ctx.fillText(ellipsize(ctx,P.title,936),72,y);y+=P.ts+12}
if(P.cap.length){setFont(ctx,400,P.cs,FB);ctx.fillStyle=K.body;(P.cut?cutLast(ctx,P.cap,936):P.cap).forEach(t=>{ctx.fillText(t,72,y);y+=P.lh});y+=8}
if(P.cf){setFont(ctx,400,P.cf.s,FB);ctx.fillStyle=K.muted;P.cf.lines.forEach(t=>{ctx.fillText(t,72,y);y+=P.cf.lh});y+=4}
drawFooter(ctx,H,footId(ed),footRightFor(ed,i));
return {info:fitInfo([pctPart(P.sc),pb-120<560?'kisebb fotó':null]),warn:!sl.img?'Ehhez a diához még nincs kép. Add hozzá a panelen.':(P.cut?CUT_WARN:null)};
}

function yearData(ed){
const y=ed.year||String(ed.id).slice(0,4);const out=[];
for(let m=0;m<12;m++){const id=y+'-'+pad(m+1);const e=id===ed.id?ed:S.editions[id];let s=null,lines=[];
if(e){const memb=membership(e);const lm=lnMap(e);s=e.stations.find(x=>x.star)||e.stations.find(x=>(memb[x.id]||[]).length>1)||e.stations[0]||null;if(s)lines=(memb[s.id]||[]).map(i=>lm[i]).filter(Boolean)}
out.push({m,id,e,s,lines})}
return out;
}
function drawYear(ctx,ed,sl,i,n,o){
drawTopRow(ctx,'Évtérkép',(i+1)+' / '+n);
const y=ed.year||String(ed.id).slice(0,4);const t=sl.title.trim()||(y+' vonalai');const fs=fitSize(ctx,t,800,116,FC,936,60);setFont(ctx,800,fs,FC);ctx.fillStyle=K.ink;ctx.fillText(ellipsize(ctx,t,936),72,104+(116-fs)*.6);
const data=yearData(ed);const filled=data.filter(d=>d.s).length;
setFont(ctx,500,26,FB);ctx.fillStyle=K.muted;ctx.fillText('12 hónap · '+filled+' kiemelt megálló',72,234);
const xs=[150,410,670,930],ys=[400,680,960];
const pos=data.map((d,k)=>{const row=Math.floor(k/4),col=k%4;return {x:row===1?xs[3-col]:xs[col],y:ys[row]}});
ctx.save();ctx.lineCap='round';
for(let k=0;k<11;k++){const a=pos[k],b=pos[k+1];const c=data[k].lines[0]?data[k].lines[0].color:K.orphan;ctx.strokeStyle=c;ctx.lineWidth=16;ctx.setLineDash(data[k].s?[]:[18,16]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
ctx.restore();
data.forEach((d,k)=>{const p=pos[k];const tr=d.lines.length>1;ctx.save();if(d.s&&d.s.breaking)dashedRing(ctx,p.x,p.y,(tr?20:14)+14,4);ctx.beginPath();ctx.arc(p.x,p.y,tr?20:14,0,PI2);ctx.fillStyle=K.white;ctx.fill();if(!d.s){ctx.setLineDash([5,5]);ctx.strokeStyle=K.orphan;ctx.lineWidth=5}else{ctx.strokeStyle=tr?K.ink:(d.lines[0]?d.lines[0].color:K.ink);ctx.lineWidth=tr?8:7}ctx.stroke();ctx.restore();
setFont(ctx,700,18,FB);ctx.fillStyle=K.muted;tracked(ctx,MONTHS[k].toUpperCase(),p.x,p.y+34,1.8,'center');
setFont(ctx,700,28,FC);ctx.fillStyle=d.s?K.ink:K.ph;ctx.textAlign='center';wrapText(ctx,d.s?stName(d.s):'–',220).slice(0,2).forEach((ln,j)=>ctx.fillText(ln,p.x,p.y+58+j*30));ctx.textAlign='left'});
drawFooter(ctx,H,footId(ed),footRightFor(ed,i));
return {warn:filled?null:'Ebben az évben még egyik hónapban sincs megálló.'};
}
function slideImgRefs(ed,sl){const out=[];if(sl.type==='line'){const l=lnMap(ed)[sl.lineId];const st=stMap(ed);if(l)l.stops.forEach(id=>{const s=st[id];if(s&&s.img)out.push(s.img)})}if((sl.type==='transfer'||sl.type==='photo')&&sl.img)out.push(sl.img);return out}
const AI_TEXT='A hírek gyűjtésében AI segített.';
function footId(ed){return [ed.handle,ed.web].map(x=>String(x||'').trim()).filter(Boolean).join(' · ')}
function aiText(ed){return ((ed.ai&&ed.ai.text)||'').trim()||AI_TEXT}
function drawAiNote(ctx,ed,y){ctx.save();setFont(ctx,400,16,FB);ctx.fillStyle=K.muted;ctx.globalAlpha=.85;ctx.textBaseline='top';ctx.textAlign='left';ctx.fillText(ellipsize(ctx,aiText(ed),936),72,y);ctx.restore()}
function drawSlide(ctx,ed,sl,i,n,o){
o=o||{};applyTheme(ed);ctx.save();ctx.textBaseline='top';ctx.textAlign='left';ctx.setLineDash([]);ctx.fillStyle=K.ground;ctx.fillRect(0,0,W,H);
let r={};
if(sl.type==='cover')r=drawCover(ctx,ed,i,n,o);
else if(sl.type==='line')r=drawLineSlide(ctx,ed,sl,i,n,o);
else if(sl.type==='transfer')r=drawTransfer(ctx,ed,sl,i,n,o);
else if(sl.type==='next')r=drawNext(ctx,ed,sl,i,n,o);
else if(sl.type==='photo')r=drawPhotoSlide(ctx,ed,sl,i,n,o);
else if(sl.type==='year')r=drawYear(ctx,ed,sl,i,n,o);
if(ed.ai&&ed.ai.on&&(ed.ai.where==='all'||(ed.ai.where==='last'&&i===n-1)))drawAiNote(ctx,ed,H-40);
ctx.restore();return r||{};
}
function layoutBreaking(ctx,ed,b,f,draw,o,phH){
const lm=lnMap(ed);const l=lm[b.lineId]||{code:'P',name:'Pótlóbusz',color:K.muted,dashed:true};
const ph=!!(o&&o.editor);
let y=250;
setFont(ctx,700,24,FB);const pill='RENDKÍVÜLI';const pw=trackedWidth(ctx,pill,2.6)+44;
if(draw){rr(ctx,72,y,pw,52,26);ctx.fillStyle=K.ink;ctx.fill();ctx.fillStyle=K.white;ctx.textBaseline='middle';tracked(ctx,pill,94,y+27,2.6,'left');const dt=[b.date.trim(),b.time.trim()].filter(Boolean).join(' · ');setFont(ctx,700,40,FC);ctx.fillStyle=K.ink;ctx.fillText(dt,72+pw+20,y+27);ctx.textBaseline='top'}
const hasImg=!!b.img;const ly=hasImg?330+(phH||0):470;
if(draw){if(hasImg)drawPhoto(ctx,b.img,0,330,1080,phH||0,o,0);if(l.dashed)dashedStroke(ctx,l.color,0,ly,1080,ly,18,[30,22]);else{ctx.fillStyle=l.color;ctx.fillRect(0,ly-9,1080,18)}dashedRing(ctx,220,ly,52,5);ctx.beginPath();ctx.arc(220,ly,30,0,PI2);ctx.fillStyle=K.white;ctx.fill();ctx.lineWidth=10;ctx.strokeStyle=K.ink;ctx.stroke();lineChip(ctx,l,300,hasImg?ly+28:392)}
y=hasImg?ly+112:560;
const hs=Math.round(104*f);setFont(ctx,800,hs,FC);const hl=wrapText(ctx,b.headline.trim()||(ph?'[Címsor]':''),936);
if(draw){ctx.fillStyle=b.headline.trim()?K.ink:K.ph;hl.forEach((t,j)=>ctx.fillText(t,72,y+j*hs*.98))}
y+=hl.length*hs*.98+48*f;
[['Mi történt',b.what,K.ink],['Amit még nem tudunk',b.unknown,K.body]].forEach(p=>{
const txt=p[1].trim();if(!txt&&!ph)return;
if(draw){setFont(ctx,700,22,FB);ctx.fillStyle=K.muted;tracked(ctx,p[0].toUpperCase(),72,y,2.6,'left')}
y+=38;const bs=Math.round(34*f),lh=bs*1.36;setFont(ctx,500,bs,FB);const ls=wrapText(ctx,txt||'[…]',936);
if(draw){ctx.fillStyle=txt?p[2]:K.ph;ls.forEach((t,j)=>ctx.fillText(t,72,y+j*lh))}
y+=ls.length*lh+40*f;
});
if(b.updated.trim()){setFont(ctx,700,20,FB);const t=('Frissítve '+b.updated.trim()).toUpperCase();const w=trackedWidth(ctx,t,2)+36;if(draw){rr(ctx,73,y+1,w-2,42,21);ctx.lineWidth=2;ctx.strokeStyle=K.ink;ctx.stroke();ctx.fillStyle=K.ink;ctx.textBaseline='middle';tracked(ctx,t,90,y+23,2,'left');ctx.textBaseline='top'}y+=60}
const bsrc=[b.source.trim()?'Forrás: '+b.source.trim():'',b.img&&b.img.credit.trim()?'Fotó: '+b.img.credit.trim():''].filter(Boolean).join(' · ');
if(bsrc){setFont(ctx,400,22,FB);const ls=wrapText(ctx,bsrc,936);if(draw){ctx.fillStyle=K.muted;ls.forEach((t,j)=>ctx.fillText(t,72,y+j*30))}y+=ls.length*30}
return y;
}
function drawBreaking(ctx,ed,b,o){
applyTheme(ed);ctx.save();ctx.textBaseline='top';ctx.textAlign='left';ctx.setLineDash([]);
ctx.fillStyle=K.ground;ctx.fillRect(0,0,SW,SH);hazard(ctx,0,0,SW,64);hazard(ctx,0,SH-64,SW,64);
const phs=b.img?[440,360,290,220,160]:[0];let ph=phs[phs.length-1],f=.6;
search:for(let ff=1;ff>.59;ff-=.02){for(const p of phs){if(layoutBreaking(ctx,ed,b,ff,false,o,p)<=1600){ph=p;f=ff;break search}}}
const end=layoutBreaking(ctx,ed,b,f,true,o,ph);
ctx.fillStyle=K.ink;ctx.fillRect(72,1650,936,2);setFont(ctx,500,24,FB);ctx.fillStyle=K.muted;ctx.fillText(footId(ed),72,1676);setFont(ctx,700,24,FB);ctx.fillStyle=K.ink;ctx.textAlign='right';ctx.fillText('Követjük az eseményeket',1008,1676);ctx.textAlign='left';if(ed.ai&&ed.ai.on&&ed.ai.where==='all')drawAiNote(ctx,ed,1716);
ctx.restore();
return {info:fitInfo([pctPart(f),b.img&&ph<440?'kisebb fotó':null]),warn:end>1610?'A sztori túl hosszú, rövidítsd a szöveget.':null};
}

function eo(x){x=clamp(x,0,1);return 1-Math.pow(1-x,3)}
function eio(x){x=clamp(x,0,1);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2}
function back(x){if(x<=0)return 0;if(x>=1)return 1;const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)}
function buildReel(ed){
const memb=membership(ed);const st=stMap(ed);
let minY=1e9,maxY=-1e9;ed.stations.forEach(s=>{minY=Math.min(minY,s.y);maxY=Math.max(maxY,s.y)});if(!ed.stations.length){minY=600;maxY=800}
const oy=Math.round(1000-(minY+maxY)/2);
const n=ed.lines.length;const stg=n>1?Math.min(.7,2.6/(n-1)):0;const dur=Math.max(2.2,6-(n-1)*stg);
const lines=ed.lines.map((l,k)=>{const pts=linePoints(ed,l);const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y));const L=cum[cum.length-1]||0;return {l,pts,cum,L,start:.9+k*stg,dur,stops:pts.map((p,i)=>p.sid?{sid:p.sid,d:cum[i]}:null).filter(Boolean)}});
const appear={};lines.forEach(rl=>rl.stops.forEach(sp=>{const t=rl.start+(rl.L?sp.d/rl.L:0)*rl.dur;if(appear[sp.sid]==null||t<appear[sp.sid])appear[sp.sid]=t}));
ed.stations.forEach(s=>{if(appear[s.id]==null)appear[s.id]=7});
const trSl=ed.slides.find(x=>x.type==='transfer'&&st[x.stationId]&&(memb[x.stationId]||[]).length>1);
const feat=trSl?st[trSl.stationId]:(ed.stations.find(s=>(memb[s.id]||[]).length>1)||null);
const lays={};ed.stations.forEach(s=>{lays[s.id]=labelLayout(MCTX,s,memb[s.id]||[],s.side)});
return {memb,oy,lines,appear,feat,lg:legendLayout(ed),lays};
}
function partialPts(rl,len){if(len>=rl.L)return rl.pts;const out=[rl.pts[0]];for(let i=1;i<rl.pts.length;i++){if(rl.cum[i]<=len){out.push(rl.pts[i]);continue}const a=rl.pts[i-1],b=rl.pts[i],seg=rl.cum[i]-rl.cum[i-1];const u=seg?(len-rl.cum[i-1])/seg:0;out.push({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,st:true});break}return out}
function drawReel(ctx,ed,R,t){
applyTheme(ed);ctx.save();ctx.textBaseline='top';ctx.textAlign='left';ctx.setLineDash([]);
ctx.fillStyle=K.ground;ctx.fillRect(0,0,SW,SH);
const zIn=R.feat?(t<7.4?0:t<8.4?eio(t-7.4):t<10.2?1:t<11?1-eio((t-10.2)/.8):0):0;
const endA=eo((t-11)/.7);
ctx.globalAlpha=eo(t/.8)*(1-zIn*.85);
setFont(ctx,700,24,FB);ctx.fillStyle=K.muted;tracked(ctx,(ed.eyebrow||'').toUpperCase(),72,200,3.5,'left');
const tt=ed.title||'';const fs=fitSize(ctx,tt,800,120,FC,936,60);setFont(ctx,800,fs,FC);ctx.fillStyle=K.ink;ctx.fillText(tt,72,240+(120-fs)*.6);
setFont(ctx,500,28,FB);ctx.fillStyle=K.muted;ctx.fillText((ed.subtitle||'').trim()||autoSubtitle(ed),72,376);
ctx.globalAlpha=1;
ctx.save();
if(zIn>0&&R.feat){const px=R.feat.x,py=R.feat.y+R.oy;const z=1+.85*zIn;ctx.translate((540-px)*zIn,(860-py)*zIn);ctx.translate(px,py);ctx.scale(z,z);ctx.translate(-px,-py)}
ctx.translate(0,R.oy);
for(let k=R.lines.length-1;k>=0;k--){const rl=R.lines[k];if(rl.pts.length<2)continue;const p=clamp((t-rl.start)/rl.dur,0,1);if(p<=0)continue;const pts=partialPts(rl,p*rl.L);if(pts.length<2)continue;strokeLine(ctx,rl.l,pts)}
ed.stations.forEach(s=>{const k=back((t-R.appear[s.id])/.35);if(k<=0)return;ctx.save();ctx.translate(s.x,s.y);ctx.scale(k,k);ctx.translate(-s.x,-s.y);drawMarker(ctx,ed,s,R.memb[s.id]||[],false);ctx.restore()});
ed.stations.forEach(s=>{let a=clamp((t-R.appear[s.id]-.15)/.4,0,1);if(R.feat&&s.id!==R.feat.id)a*=1-.75*zIn;if(a<=0)return;ctx.globalAlpha=a;drawStationLabel(ctx,s,R.memb[s.id]||[],R.lays[s.id]);ctx.globalAlpha=1});
ctx.restore();
const legA=eo((t-6.8)/.6)*(1-zIn)*(1-endA);
if(legA>0){ctx.save();ctx.globalAlpha=legA;ctx.translate(0,1530-R.lg.top);drawLegend(ctx,R.lg);ctx.restore()}
if(zIn>0&&R.feat){const s=R.feat;const m=(R.memb[s.id]||[]).map(id=>lnMap(ed)[id]).filter(Boolean);ctx.save();ctx.globalAlpha=eo(zIn*1.2);rr(ctx,48,1300,984,250,28);ctx.fillStyle=K.ground;ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=K.ink;ctx.stroke();let x=88;const d=(s.date||'').trim().toUpperCase();if(d){setFont(ctx,700,22,FB);ctx.fillStyle=K.muted;ctx.textBaseline='middle';x+=tracked(ctx,d,x,1352,2.4,'left')+18;ctx.textBaseline='top'}m.forEach(l=>{x+=chipTransfer(ctx,l,x,1334,'')+10});const nm=stName(s);const f2=fitSize(ctx,nm,800,84,FC,904,48);setFont(ctx,800,f2,FC);ctx.fillStyle=K.ink;ctx.fillText(nm,88,1392+(84-f2)*.5);setFont(ctx,600,24,FB);ctx.fillStyle=K.muted;ctx.fillText('Itt két téma találkozik',88,1494);ctx.restore()}
if(endA>0){ctx.save();ctx.globalAlpha=endA;rr(ctx,48,1330,984,260,28);ctx.fillStyle=K.ink;ctx.fill();setFont(ctx,800,72,FC);ctx.fillStyle=K.ground;ctx.fillText('Részletek a posztban →',88,1372);setFont(ctx,600,30,FB);ctx.fillText(footId(ed),88,1478);ctx.restore()}
ctx.restore();
}

function genCaption(ed){
const memb=membership(ed);const st=stMap(ed);const L=[];
L.push(ed.title||'');L.push((ed.subtitle||'').trim()||autoSubtitle(ed));L.push('');
ed.lines.forEach(l=>{const ss=l.stops.map(id=>st[id]).filter(Boolean);if(ss.length)L.push(l.code+' '+l.name+': '+ss.map(stName).join(' → '))});
const tr=ed.stations.filter(s=>(memb[s.id]||[]).length>1).map(stName);if(tr.length){L.push('');L.push('Átszállások: '+tr.join(', '))}
L.push('');L.push('Lapozz végig a megállókon! Melyik hír hiányzott? Írd meg kommentben.');if((ed.web||'').trim())L.push(ed.web.trim());
if(ed.ai&&ed.ai.on&&(ed.ai.caption||ed.ai.where==='caption')){L.push('');L.push(aiText(ed))}
const tags=['#hírek','#hírjárat','#'+(MONTHS[monthIndex(ed)]||'').toLowerCase()].concat(ed.lines.map(l=>'#'+(l.name||'').toLowerCase().replace(/[^0-9a-záéíóöőúüű]+/g,''))).filter(t=>t.length>2);
L.push('');L.push([...new Set(tags)].join(' '));
return L.join('\n');
}
function altFor(ed,sl,i){
const memb=membership(ed);const st=stMap(ed);const lm=lnMap(ed);
if(sl.type==='cover'){const ls=ed.lines.map(l=>{const ss=l.stops.map(id=>st[id]).filter(Boolean).map(stName);const c=colorName(l.color);return l.name+(c?' ('+c+')':'')+(ss.length?': '+ss.join(', '):'')}).join('; ');const tr=ed.stations.filter(s=>(memb[s.id]||[]).length>1).map(stName);return 'Metrótérkép stílusú grafika „'+(ed.title||'')+'” címmel. A színes vonalak témákat jelölnek, a megállók a hónap hírei. '+ls+'.'+(tr.length?' Átszállási pontok, ahol két téma találkozik: '+tr.join(', ')+'.':'')}
if(sl.type==='line'){const l=lm[sl.lineId];if(!l)return '';const ss=l.stops.map(id=>st[id]).filter(Boolean);const nums=slideNumbers(ed);const tr=s=>{const q=(memb[s.id]||[]).filter(id=>id!==l.id).map(id=>lm[id]).filter(Boolean);return q.length?' (átszállás: '+q.map(x=>x.name+(nums.line[x.id]?', '+nums.line[x.id]+'. dia':'')).join('; ')+(nums.transfer[s.id]?'; részletesen: '+nums.transfer[s.id]+'. dia':'')+')':''};return Art(l.name)+' '+l.name+' vonal megállói időrendben: '+ss.map(s=>(s.date?s.date+' ':'')+stName(s)+tr(s)+(s.summary.trim()?' – '+s.summary.trim():'')).join('; ')+'.'}
if(sl.type==='transfer'){const s=st[sl.stationId];const m=s?memb[s.id]||[]:[];if(!s||m.length<2)return '';let a=lm[m[0]],b=lm[m[1]];if(sl.swap){const x=a;a=b;b=x}return 'Átszállás: '+stName(s)+(s.date?' ('+s.date+')':'')+'. Itt találkozik '+art(a.name)+' '+a.name+' és '+art(b.name)+' '+b.name+' vonal.'+(sl.textA.trim()?' '+Art(a.name)+' '+a.name.toLowerCase()+' felől: '+sl.textA.trim():'')+(sl.textB.trim()?' '+Art(b.name)+' '+b.name.toLowerCase()+' felől: '+sl.textB.trim():'')}
if(sl.type==='photo'){const s=st[sl.stationId];const t=sl.title.trim()||(s?stName(s):'');return 'Fotó'+(t?': '+t:'')+'.'+(sl.caption.trim()?' '+sl.caption.trim():'')}
if(sl.type==='year'){return 'Évtérkép: '+(ed.year||'')+' hónapjai egy metróvonalon. '+yearData(ed).map(d=>MONTHS[d.m]+': '+(d.s?stName(d.s):'nincs adat')).join('; ')+'.'}
return (sl.title||'')+'. '+(sl.subtitle||'')+' '+sl.items.filter(x=>x.title.trim()).map(x=>x.title+': '+x.text).join(' ');
}

const FSPECS=['400 30px "Barlow"','500 30px "Barlow"','600 30px "Barlow"','700 30px "Barlow"','700 30px "Barlow Condensed"','800 30px "Barlow Condensed"'];
function fontsReady(){if(!document.fonts||!document.fonts.load)return Promise.resolve();return Promise.all(FSPECS.map(s=>document.fonts.load(s,'AaÁáŐőŰű0123·→').catch(()=>null))).then(()=>document.fonts.ready).catch(()=>null)}
const GF='/fonts.css';
async function cacheFonts(){
if(HOSTED||!window.FontFace)return;
try{
const have=await idbGet('fonts:v1');
if(Array.isArray(have)&&have.length){have.forEach(f=>{try{const ff=new FontFace(f.family,f.buf,{weight:String(f.weight),unicodeRange:f.range||'U+0000-FFFF'});document.fonts.add(ff);ff.load().catch(()=>{})}catch(e){}});setTimeout(()=>scheduleDraw(true),300);return}
if(navigator.onLine===false)return;
const css=await (await fetch(GF)).text();
const out=[];const re=/@font-face\s*{([^}]*)}/g;let m;
while((m=re.exec(css))){const b=m[1];const fam=(b.match(/font-family:\s*'([^']+)'/)||[])[1];const wt=(b.match(/font-weight:\s*(\d+)/)||[])[1];const url=(b.match(/url\(([^)]+)\)/)||[])[1];const rg=((b.match(/unicode-range:\s*([^;]+);/)||[])[1]||'').trim();if(!fam||!url)continue;if(rg&&!/U\+0000-00FF|U\+0100-02/i.test(rg))continue;const buf=await (await fetch(url)).arrayBuffer();out.push({family:fam,weight:wt||'400',range:rg,buf})}
if(out.length)await idbPut('fonts:v1',out);
}catch(e){}
}

const VIEWS={};
function canZoom(){return S.mode==='ready'&&(S.tab==='carousel'||S.tab==='breaking')}
function curView(){const k=S.tab;if(!VIEWS[k])VIEWS[k]={z:1,x:0,y:0};return VIEWS[k]}
function stageDims(){return (S.tab==='breaking'||S.tab==='publish')?[SW,SH]:[W,H]}
function clampView(v){const d=stageDims();v.z=clamp(v.z,1,4);v.x=clamp(v.x,0,d[0]-d[0]/v.z);v.y=clamp(v.y,0,d[1]-d[1]/v.z);return v}
function zoomAt(nz,fx,fy){const v=curView();const d=stageDims();const ox=(fx-v.x)*v.z/d[0],oy=(fy-v.y)*v.z/d[1];v.z=clamp(nz,1,4);v.x=fx-ox*d[0]/v.z;v.y=fy-oy*d[1]/v.z;clampView(v);updZoomUI();applyTouch();scheduleDraw()}
function zoomCenter(nz){const v=curView();const d=stageDims();zoomAt(nz,v.x+d[0]/v.z/2,v.y+d[1]/v.z/2)}
function stepZoom(dir){const v=curView();const cur=Math.round(v.z*10)/10;const nz=dir>0?(cur>v.z+.001?cur:cur+.1):(cur<v.z-.001?cur:cur-.1);zoomCenter(clamp(nz,1,4))}
function updZoomUI(){const v=curView();const l=$('#zoomLbl');if(l)l.textContent=Math.round(v.z*100)+'%';const zr=$('#zoomRange');if(zr&&document.activeElement!==zr)zr.value=Math.round(v.z*100);const a=$('#zoomOut'),b=$('#zoomIn'),c=$('#zoomReset');if(a)a.disabled=v.z<=1.001;if(b)b.disabled=v.z>=3.999;if(c)c.disabled=v.z<=1.001}

let rafId=0,thumbTimer=0;
function scheduleDraw(thumbsNow){if(!rafId)rafId=requestAnimationFrame(()=>{rafId=0;drawMain()});clearTimeout(thumbTimer);thumbTimer=setTimeout(drawThumbs,thumbsNow?0:260)}
function drawMain(){
const cv=$('#cv');if(!S.ed||!cv||S.mode!=='ready'||S.tab==='inbox')return;
if(S.tab==='publish'&&S.pubView!=='promo'){if(S.recording||reelRaf)return;cv.width=SW;cv.height=SH;const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);drawReel(c,S.ed,buildReel(S.ed),7.3);return}
const story=S.tab==='breaking'||S.tab==='publish';const w=story?SW:W,h=story?SH:H;
const cw=cv.clientWidth||320;const sc=cw/w*(window.devicePixelRatio||1);
cv.width=Math.max(1,Math.round(w*sc));cv.height=Math.max(1,Math.round(h*sc));
const ctx=cv.getContext('2d');const v=clampView(curView());const k=sc*v.z;ctx.setTransform(k,0,0,k,-v.x*k,-v.y*k);
let r={};
if(S.tab==='publish'){r=drawPromo(ctx,S.ed,{})||{}}else if(story){const b=curBreaking();if(b)r=drawBreaking(ctx,S.ed,b,{editor:true});else{applyTheme(S.ed);ctx.fillStyle=K.ground;ctx.fillRect(0,0,w,h);hazard(ctx,0,0,SW,64);drawNote(ctx,'Még nincs rendkívüli hír ebben a hónapban. Hozz létre egyet a + gombbal.',880)}}
else{const sl=curSlide();const i=S.ed.slides.indexOf(sl);r=drawSlide(ctx,S.ed,sl,i,S.ed.slides.length,{editor:true,grid:S.grid&&sl.type==='cover',collide:S.collide,sel:S.stationId,wsel:S.wpSel?S.wpSel.id:null})}
const we=$('#slideWarn');if(we){we.textContent=(r&&r.warn)||'';we.hidden=!(r&&r.warn)}
const inf=$('#slideInfo');if(inf){inf.textContent=(r&&r.info)||'';inf.hidden=!(r&&r.info)}
}
function drawThumbs(){
if(!S.ed||S.mode!=='ready')return;const dpr=window.devicePixelRatio||1;
document.querySelectorAll('canvas[data-thumb]').forEach(cv=>{const i=+cv.dataset.thumb;const sl=S.ed.slides[i];if(!sl)return;const sc=72/W*dpr;cv.width=Math.round(W*sc);cv.height=Math.round(H*sc);const ctx=cv.getContext('2d');ctx.setTransform(sc,0,0,sc,0,0);drawSlide(ctx,S.ed,sl,i,S.ed.slides.length,{})});
document.querySelectorAll('canvas[data-bthumb]').forEach(cv=>{const b=S.ed.breaking.find(x=>x.id===cv.dataset.bthumb);if(!b)return;const sc=51/SW*dpr;cv.width=Math.round(SW*sc);cv.height=Math.round(SH*sc);const ctx=cv.getContext('2d');ctx.setTransform(sc,0,0,sc,0,0);drawBreaking(ctx,S.ed,b,{})});
if(S.dirtyAt>(S.checkedAt||0))updateCheckUI();
}

let reelRaf=0;
function playReel(){stopReel();if(S.tab!=='publish'||S.pubView==='promo'||!S.ed||S.recording)return;const R=buildReel(S.ed);const t0=performance.now();const cv=$('#cv');
const step=now=>{if(S.tab!=='publish'||S.pubView==='promo'||S.recording){reelRaf=0;return}const t=((now-t0)/1000)%(REEL_T+1.2);if(cv.width!==SW||cv.height!==SH){cv.width=SW;cv.height=SH}const c=cv.getContext('2d');c.setTransform(1,0,0,1,0,0);drawReel(c,S.ed,R,Math.min(t,REEL_T));reelRaf=requestAnimationFrame(step)};
reelRaf=requestAnimationFrame(step)}
function stopReel(){if(reelRaf)cancelAnimationFrame(reelRaf);reelRaf=0}
function pickMime(){if(!window.MediaRecorder)return '';const c=['video/mp4;codecs=avc1.42E01E','video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];for(const m of c){try{if(MediaRecorder.isTypeSupported(m))return m}catch(e){}}return ''}
const FPS=60,REEL_TAIL=.5;
function u8(n){return new Uint8Array([n&255])}
function u16(n){const b=new Uint8Array(2);new DataView(b.buffer).setUint16(0,n&65535);return b}
function u32(n){const b=new Uint8Array(4);new DataView(b.buffer).setUint32(0,n>>>0);return b}
function zeros(n){return new Uint8Array(n)}
function fourcc(s){return new Uint8Array([...s].map(c=>c.charCodeAt(0)))}
function cat(...a){let n=0;a.forEach(x=>n+=x.length);const o=new Uint8Array(n);let p=0;a.forEach(x=>{o.set(x,p);p+=x.length});return o}
function mp4Box(type,...parts){return cat(u32(8+parts.reduce((a,p)=>a+p.length,0)),fourcc(type),...parts)}
function fullBox(type,ver,flags,...parts){return mp4Box(type,u8(ver),u8(flags>>16),u8(flags>>8),u8(flags),...parts)}
const MATRIX=cat(u32(0x00010000),u32(0),u32(0),u32(0),u32(0x00010000),u32(0),u32(0),u32(0),u32(0x40000000));
function muxMp4(samples,avcC,w,h,fps){
const TS=fps*1000,DELTA=1000,N=samples.length,durMedia=N*DELTA,durMovie=Math.round(N*1000/fps);
const p0=Math.min(...samples.map(s=>s.pts));const pts=samples.map(s=>s.pts-p0);
let E=0;pts.forEach((p,i)=>{E=Math.max(E,i*DELTA-p)});
const offs=pts.map((p,i)=>p+E-i*DELTA);const needCtts=offs.some(x=>x!==0);
const ftyp=mp4Box('ftyp',fourcc('isom'),u32(512),fourcc('isom'),fourcc('iso2'),fourcc('avc1'),fourcc('mp41'));
const mvhd=fullBox('mvhd',0,0,u32(0),u32(0),u32(1000),u32(durMovie),u32(0x00010000),u16(0x0100),zeros(10),MATRIX,zeros(24),u32(2));
const tkhd=fullBox('tkhd',0,3,u32(0),u32(0),u32(1),u32(0),u32(durMovie),zeros(8),u16(0),u16(0),u16(0),u16(0),MATRIX,u32(w*65536),u32(h*65536));
const edts=needCtts&&E>0?mp4Box('edts',fullBox('elst',0,0,u32(1),u32(durMovie),u32(E),u16(1),u16(0))):null;
const mdhd=fullBox('mdhd',0,0,u32(0),u32(0),u32(TS),u32(durMedia),u16(0x55C4),u16(0));
const hdlr=fullBox('hdlr',0,0,u32(0),fourcc('vide'),zeros(12),fourcc('VideoHandler'),u8(0));
const vmhd=fullBox('vmhd',0,1,zeros(8));
const dinf=mp4Box('dinf',fullBox('dref',0,0,u32(1),fullBox('url ',0,1)));
const avc1=mp4Box('avc1',zeros(6),u16(1),u16(0),u16(0),zeros(12),u16(w),u16(h),u32(0x00480000),u32(0x00480000),u32(0),u16(1),zeros(32),u16(0x0018),u16(0xFFFF),mp4Box('avcC',avcC));
const stsd=fullBox('stsd',0,0,u32(1),avc1);
const stts=fullBox('stts',0,0,u32(1),u32(N),u32(DELTA));
const keys=[];samples.forEach((s,i)=>{if(s.key)keys.push(i+1)});
const stss=fullBox('stss',0,0,u32(keys.length),...keys.map(u32));
const ctts=needCtts?fullBox('ctts',0,0,u32(N),...offs.flatMap(o=>[u32(1),u32(o)])):null;
const stsc=fullBox('stsc',0,0,u32(1),u32(1),u32(N),u32(1));
const stsz=fullBox('stsz',0,0,u32(0),u32(N),...samples.map(s=>u32(s.data.length)));
const build=off=>{const stco=fullBox('stco',0,0,u32(1),u32(off));const stbl=mp4Box('stbl',...[stsd,stts,stss,ctts,stsc,stsz,stco].filter(Boolean));const mdia=mp4Box('mdia',mdhd,hdlr,mp4Box('minf',vmhd,dinf,stbl));return mp4Box('moov',mvhd,mp4Box('trak',...[tkhd,edts,mdia].filter(Boolean)))};
const moov=build(ftyp.length+build(0).length+8);
const total=samples.reduce((a,s)=>a+s.data.length,0);
return new Blob([ftyp,moov,u32(total+8),fourcc('mdat'),...samples.map(s=>s.data)],{type:'video/mp4'});
}
async function encodeReelMp4(ed,onProg){
if(typeof VideoEncoder==='undefined'||typeof VideoFrame==='undefined')return null;
const codecs=['avc1.64002A','avc1.640033','avc1.4D002A','avc1.4D0033','avc1.42002A','avc1.420033'];
let cfg=null;
for(const c of codecs){const t={codec:c,width:SW,height:SH,bitrate:12000000,framerate:FPS,avc:{format:'avc'}};try{const r=await VideoEncoder.isConfigSupported(t);if(r&&r.supported){cfg=t;break}}catch(e){}}
if(!cfg)return null;
const samples=[];let desc=null,err=null;
const enc=new VideoEncoder({output:(chunk,meta)=>{const d=meta&&meta.decoderConfig&&meta.decoderConfig.description;if(d&&!desc)desc=d instanceof ArrayBuffer?new Uint8Array(d.slice(0)):new Uint8Array(d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength));const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);samples.push({data,key:chunk.type==='key',pts:Math.round(chunk.timestamp*FPS*1000/1e6)})},error:e=>{err=e}});
enc.configure(cfg);
const cv=document.createElement('canvas');cv.width=SW;cv.height=SH;const ctx=cv.getContext('2d');
const vis=$('#cv');let vctx=null;if(vis){vis.width=SW/2;vis.height=SH/2;vctx=vis.getContext('2d');vctx.setTransform(1,0,0,1,0,0)}
const R=buildReel(ed);const total=Math.round((REEL_T+REEL_TAIL)*FPS);
try{
for(let f=0;f<total;f++){
if(err)throw err;
drawReel(ctx,ed,R,Math.min(f/FPS,REEL_T));
const vf=new VideoFrame(cv,{timestamp:Math.round(f*1e6/FPS),duration:Math.round(1e6/FPS)});
enc.encode(vf,{keyFrame:f%(FPS*2)===0});vf.close();
if(vctx&&f%4===0)vctx.drawImage(cv,0,0,vctx.canvas.width,vctx.canvas.height);
if(f%6===0){onProg(f/total);await new Promise(r=>setTimeout(r,0))}
while(enc.encodeQueueSize>6){await new Promise(r=>setTimeout(r,4));if(err)throw err}
}
await enc.flush();
}finally{try{enc.close()}catch(e){}}
if(err)throw err;
if(!desc||!samples.length)return null;
return muxMp4(samples,desc,SW,SH,FPS);
}
async function recordReelRealtime(ed,prog){
const mime=pickMime();const cv=$('#cv');
if(!mime||!cv.captureStream){toast('Ez a böngésző nem tud videót készíteni. Próbáld friss Chrome-ban vagy Safariban.');return null}
cv.width=SW;cv.height=SH;const ctx=cv.getContext('2d');ctx.setTransform(1,0,0,1,0,0);
const R=buildReel(ed);drawReel(ctx,ed,R,0);
const stream=cv.captureStream(FPS);let rec;try{rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:12000000})}catch(e){rec=new MediaRecorder(stream)}
const chunks=[];rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
const done=new Promise(res=>{rec.onstop=res});
rec.start(250);const t0=performance.now();
await new Promise(res=>{const step=now=>{const t=(now-t0)/1000;drawReel(ctx,ed,R,Math.min(t,REEL_T));prog(Math.min(1,t/REEL_T));if(t<REEL_T+REEL_TAIL)requestAnimationFrame(step);else res()};requestAnimationFrame(step)});
rec.stop();await done;stream.getTracks().forEach(tr=>tr.stop());
const type=(rec.mimeType||mime).split(';')[0];return {blob:new Blob(chunks,{type}),ext:type==='video/mp4'?'mp4':'webm'};
}
async function recordReel(){
if(S.recording||!S.ed)return;const ed=S.ed;
await fontsReady();
S.recording=true;stopReel();renderExport();renderTools();
const prog=p=>{const pb=$('#recProg');if(pb)pb.style.width=Math.round(p*100)+'%'};
try{
let blob=null;
try{blob=await encodeReelMp4(ed,prog)}catch(e){blob=null}
if(blob){prog(1);S.recording=false;renderExport();renderTools();await offer('hirjarat-'+ed.id+'-reels.mp4',blob,'video');return}
const r=await recordReelRealtime(ed,prog);if(!r)return;
S.recording=false;renderExport();renderTools();
await offer('hirjarat-'+ed.id+'-reels.'+r.ext,r.blob,'video');
if(r.ext==='webm')setTimeout(()=>toast('WebM videó készült. Az Instagramhoz MP4 kell: próbáld Safariban vagy friss Chrome-ban.'),3400);
}catch(e){toast('Nem sikerült a videó. Próbáld újra.')}
finally{S.recording=false;renderExport();renderTools();if(S.autoReel&&!REDUCED)playReel();else scheduleDraw()}
}

function setStatus(s){S.status=s;const el=$('#status');if(el){el.dataset.s=s;el.textContent=STATUS[s]||''}}
let toastT=0;
function toast(msg){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true},3400)}
function pushUndo(force){if(!S.ed)return;const now=Date.now();if(!force&&now-S.lastPush<900){S.lastPush=now;return}S.undo.push(JSON.stringify(S.ed));if(S.undo.length>80)S.undo.shift();S.redo=[];S.lastPush=now;updUndo()}
function updUndo(){const u=$('#btnUndo'),r=$('#btnRedo');if(u)u.disabled=!S.undo.length;if(r)r.disabled=!S.redo.length}
function restoreState(json){const ed=normalize(JSON.parse(json),S.curId);S.editions[S.curId]=ed;S.ed=ed;S.lastPush=0;S.dirtyAt=Date.now();scheduleSave();renderAll()}
function undo(){if(!S.undo.length)return;S.redo.push(JSON.stringify(S.ed));restoreState(S.undo.pop())}
function redo(){if(!S.redo.length)return;S.undo.push(JSON.stringify(S.ed));restoreState(S.redo.pop())}

let saveTimer=0,flushing=false;
let websiteFlush=null, websitePublishing=false;
const saveGenerations=new Map();
function stageWebsiteEdition(ed){
  saveGenerations.set(ed.id,(saveGenerations.get(ed.id)||0)+1);
  S.pending.add(ed.id);
}
async function websiteImageRefs(ed){
  const uploaded=new Map();
  for(const ref of allImgRefs(ed)){
    if(!ref.lid)continue;
    if(!uploaded.has(ref.lid)){
      const blob=await idbGet('img:'+ref.lid);
      if(!blob)throw new Error('Egy hozzáadott kép hiányzik. Töltsd fel újra, vagy távolítsd el a mentéshez.');
      const response=await fetch(EDITOR_API+'/images',{method:'POST',headers:{'content-type':'image/jpeg'},body:blob});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'A képet nem sikerült menteni.');
      uploaded.set(ref.lid,result.id);
    }
    ref.id=uploaded.get(ref.lid);
    ref.lid='';
  }
  return uploaded;
}
function syncWebsite(){
  if(websiteFlush)return websiteFlush;
  if(navigator.onLine===false){setStatus('offline');return Promise.resolve()}
  websiteFlush=(async()=>{
    const attempted=new Map();
    let lastError='';
    while(true){
      const id=[...S.pending].find(key=>!websiteConflicts.has(key)&&attempted.get(key)!==(saveGenerations.get(key)||0));
      if(!id)break;
      const generation=saveGenerations.get(id)||0;
      attempted.set(id,generation);
      const snapshot=clone(S.editions[id]);
      try{
        const images=await websiteImageRefs(snapshot);
        const result=await window.HJ.api(EDITOR_API+'/'+id,{method:'PUT',body:{revision:versions[id]||null,data:snapshot}});
        versions[id]=result.revision;
        allImgRefs(S.editions[id]).forEach(ref=>{
          if(!images.has(ref.lid))return;
          ref.id=images.get(ref.lid);
          const image=IMG.get(imgKey(ref));if(image)IMG.set('a:'+ref.id,image);
          ref.lid='';
        });
        if((saveGenerations.get(id)||0)===generation)S.pending.delete(id);
      }catch(error){
        if(error.status===409)websiteConflicts.add(id);
        lastError=error.message;
      }
      cacheSave();
    }
    if(!saveTimer)setStatus(S.pending.size?'error':'ok');
    if(lastError&&S.websiteError!==lastError)toast(lastError);
    S.websiteError=S.pending.size?lastError||S.websiteError:'';
    const actions=$('#website-actions');if(actions)actions.innerHTML=websiteActions();
  })().finally(()=>{websiteFlush=null});
  return websiteFlush;
}
async function initWebsite(){
  S.store='website';
  const cached=cacheLoad()||{};
  let remote;
  try{remote=await window.HJ.api(EDITOR_API)}
  catch(error){
    if(error.status===403||!cached.editions){
      $('#loading p').textContent=error.status===403?'A szerkesztő megnyitásához jelentkezz be újra.':'A kiadásokat nem sikerült betölteni. Az újrapróbáláshoz frissítsd az oldalt.';
      setStatus('error');return;
    }
    remote={editions:cached.editions,revisions:cached.versions,published:cached.published};
  }
  for(const [id,ed] of Object.entries(remote.editions||{}))S.editions[id]=normalize(ed,id);
  Object.assign(versions,remote.revisions);
  (remote.published||[]).forEach(id=>published.add(id));
  for(const id of cached.pending||[]){
    if(!cached.editions?.[id])continue;
    S.editions[id]=normalize(cached.editions[id],id);
    versions[id]=cached.versions?.[id]||null;
    S.pending.add(id);
  }
  S.curId=new URLSearchParams(location.search).get('ho');
  pickCurrent();S.mode=S.ed?'ready':'empty';S.status=S.pending.size?'saving':'ok';cacheSave();renderAll();
  if(S.pending.size)syncWebsite();
}
function reloadWebsiteEdition(){
  if(!S.ed||!websiteConflicts.has(S.ed.id))return;
  if(!confirm('Elveted a hónap helyi módosításait és betöltöd a szerveren lévő változatot?'))return;
  clearTimeout(saveTimer);saveTimer=0;
  S.pending.delete(S.ed.id);
  cacheSave();location.reload();
}
function touch(){S.dirtyAt=Date.now();scheduleSave();scheduleDraw()}
function scheduleSave(){clearTimeout(saveTimer);setStatus('saving');saveTimer=setTimeout(saveNow,700)}
async function saveNow(){
clearTimeout(saveTimer);saveTimer=0;const ed=S.ed;if(!ed)return;
ed.updatedAt=new Date().toISOString();ed.savedBy=CLIENT;
if(WEBSITE){stageWebsiteEdition(ed);cacheSave();return syncWebsite()}
if(S.store!=='db'||!S.db){cacheSave()?setStatus('local'):setStatus('error');return}
S.pending.add(ed.id);cacheSave();
if(navigator.onLine===false){setStatus('offline');return}
S.saving=true;
try{await uploadPendingImages(ed);await S.db.doc('editions/'+ed.id).set(JSON.parse(JSON.stringify(ed)));S.pending.delete(ed.id);cacheSave();if(!saveTimer)setStatus(S.pending.size?'offline':'ok')}
catch(e){setStatus('offline')}
finally{S.saving=false;S.dirtyAt=Date.now()}
}
async function flushPending(){
if(flushing||S.store!=='db'||!S.db||navigator.onLine===false||!S.pending.size)return;flushing=true;
try{
for(const id of [...S.pending]){const ed=S.editions[id];if(!ed){S.pending.delete(id);continue}
try{await uploadPendingImages(ed);ed.savedBy=CLIENT;await S.db.doc('editions/'+id).set(JSON.parse(JSON.stringify(ed)));S.pending.delete(id)}catch(e){}}
cacheSave();if(!saveTimer&&!S.saving)setStatus(S.pending.size?'offline':'ok');
}finally{flushing=false}
}
function pickCurrent(){if(!S.curId||!S.editions[S.curId]){const p=prefLoad().cur;S.curId=p&&S.editions[p]?p:(editionIds()[0]||null)}S.ed=S.curId?S.editions[S.curId]:null}
function startLocal(msg){
S.store='local';S.pending.clear();
if(!Object.keys(S.editions).length){const c=cacheLoad();if(c&&c.editions)Object.keys(c.editions).forEach(id=>{try{S.editions[id]=normalize(c.editions[id],id)}catch(e){}})}
if(!Object.keys(S.editions).length)S.editions[SAMPLE.id]=normalize(SAMPLE,SAMPLE.id);
pickCurrent();S.mode='ready';S.status='local';cacheSave();renderAll();if(msg)toast(msg);
}
function onEditions(snap){
const remote={};snap.docs.forEach(d=>{if(d.exists){try{remote[d.id]=normalize(d.data(),d.id)}catch(e){}}});
const first=!S.gotRemote;S.gotRemote=true;
const recent=Date.now()-S.dirtyAt<2500||S.saving||!!saveTimer||!!S.dragging||S.recording;
const next={};let other=false;
new Set([...Object.keys(remote),...Object.keys(S.editions)]).forEach(id=>{
const r=remote[id],l=S.editions[id];
if(r&&l){
if(JSON.stringify(r)===JSON.stringify(l)){next[id]=l;return}
if(S.pending.has(id)&&(l.updatedAt||'')>=(r.updatedAt||'')){next[id]=l;return}
if(id===S.curId&&recent){next[id]=l;if(r.savedBy&&r.savedBy!==CLIENT)other=true;return}
next[id]=r;if(!first&&id===S.curId&&r.savedBy&&r.savedBy!==CLIENT)other=true;return}
if(r){next[id]=r;return}
if(l&&(S.pending.has(id)||(id===S.curId&&recent)))next[id]=l;
});
S.editions=next;cacheSave();
const ids=editionIds();
if(!ids.length){S.mode='empty';S.ed=null;S.curId=null;setStatus(S.pending.size?'offline':'ok');renderAll();return}
if(!S.curId||!S.editions[S.curId]){S.curId=null;S.undo=[];S.redo=[];S.slideId=null;S.stationId=null;S.breakingId=null}
const prevEd=S.ed;pickCurrent();
const wasReady=S.mode==='ready';S.mode='ready';
if(!wasReady||prevEd!==S.ed)renderAll();else renderTop();
if(other)toast('Ezt a hónapot közben máshonnan is módosították.');
if(S.pending.size)flushPending();else if(!recent)setStatus('ok');
}
async function initStore(){
if(WEBSITE){await initWebsite();return}
const c=cacheLoad();
if(c&&c.editions){Object.keys(c.editions).forEach(id=>{try{S.editions[id]=normalize(c.editions[id],id)}catch(e){}});(c.pending||[]).forEach(id=>{if(S.editions[id])S.pending.add(id)})}
const db=HOSTED?await useCap('db'):null;
if(!db){startLocal();return}
S.db=db;S.store='db';
if(Object.keys(S.editions).length){pickCurrent();S.mode='ready';S.status=navigator.onLine===false?'offline':'loading';renderAll()}
let got=false;
const fb=setTimeout(()=>{if(!got){if(S.mode==='loading'){S.mode=Object.keys(S.editions).length?'ready':'empty';pickCurrent()}S.status='offline';renderAll()}},8000);
try{
db.collection('editions').onSnapshot(snap=>{got=true;clearTimeout(fb);if(S.store!=='db')return;onEditions(snap)},err=>{clearTimeout(fb);if(!got){S.db=null;startLocal('A tárhely most nem érhető el, ezért ezen a készüléken mentek.')}else setStatus('offline')});
}catch(e){clearTimeout(fb);S.db=null;startLocal()}
}
function switchEdition(id){
if(saveTimer)saveNow();
if(!S.editions[id])return;
S.curId=id;S.ed=S.editions[id];S.siteLink='';S.slideId=null;S.stationId=null;S.breakingId=null;S.undo=[];S.redo=[];S.addOpen=false;S.resetOpen=false;prefSave();renderAll();
}
function createEdition(id,mode){const ed=makeEdition(id,mode,S.ed);S.editions[id]=ed;S.mode='ready';S.newOpen=false;switchEdition(id);S.dirtyAt=Date.now();saveNow();toast('Elkészült: '+edLabel(id))}
async function deleteEdition(){
const id=S.curId;if(!id||S.deleting)return;clearTimeout(saveTimer);saveTimer=0;S.deleting=true;
try{
if(WEBSITE){
  await websiteFlush;
  try{
    if(versions[id])await window.HJ.api(EDITOR_API+'/'+id,{method:'DELETE',body:{revision:versions[id]}});
  }catch(e){toast(e.message);return}
  S.pending.delete(id);cacheSave();location.reload();return;
}
if(S.store==='db'&&S.db){
try{await Promise.race([S.db.doc('editions/'+id).delete(),new Promise((_,rej)=>setTimeout(()=>rej(new Error('időtúllépés')),8000))])}
catch(e){toast('Nem sikerült a felhőből törölni: '+((e&&(e.message||e.code))||'ismeretlen hiba'));return}
}
delete S.editions[id];S.pending.delete(id);cacheSave();const ids=editionIds();
if(ids.length)switchEdition(ids[0]);else{S.curId=null;S.ed=null;S.mode='empty';renderAll()}
toast('Kiadás törölve.');
}finally{S.deleting=false}
}
function resetEdition(mode){
const id=S.curId;if(!id||!S.ed)return;pushUndo(true);
const ne=mode==='session'&&S.base[id]?normalize(JSON.parse(S.base[id]),id):makeEdition(id,mode==='sample'?'sample':'lines',S.ed);
S.editions[id]=ne;S.ed=ne;S.stationId=null;S.slideId=null;S.breakingId=null;S.resetOpen=false;S.addOpen=false;
touch();renderAll();toast('Visszaállítva. A Visszavonás gombbal visszahozhatod.');
}

function curSlide(){if(!S.ed)return null;return S.ed.slides.find(x=>x.id===S.slideId)||S.ed.slides[0]||null}
function coverActive(){const sl=curSlide();return S.tab==='carousel'&&!!sl&&sl.type==='cover'}
function selStation(){return S.ed&&S.ed.stations.find(s=>s.id===S.stationId)||null}
function curBreaking(){if(!S.ed)return null;return S.ed.breaking.find(b=>b.id===S.breakingId)||S.ed.breaking[0]||null}
function ensureIds(){const ed=S.ed;if(!ed)return;if(S.wpSel&&!selWp())S.wpSel=null;if(!ed.slides.some(x=>x.id===S.slideId))S.slideId=ed.slides[0].id;if(S.stationId&&!ed.stations.some(s=>s.id===S.stationId))S.stationId=null;if(!ed.breaking.some(b=>b.id===S.breakingId))S.breakingId=ed.breaking[0]?ed.breaking[0].id:null}
function freeSpot(ed,near){
const base=near?{x:near.x,y:near.y}:{x:540,y:700};
const dirs=[[100,0],[0,100],[100,100],[100,-100],[-100,0],[0,-100],[-100,100],[-100,-100]];
for(let k=1;k<7;k++)for(const d of dirs){const p={x:snap(base.x+d[0]*k),y:snap(base.y+d[1]*k)};if(p.x<80||p.x>1000||p.y<330||p.y>1100)continue;if(ed.stations.every(s=>Math.hypot(s.x-p.x,s.y-p.y)>=90))return p}
return {x:540,y:700};
}
function coverSlideId(){const c=S.ed.slides.find(x=>x.type==='cover');return c?c.id:S.ed.slides[0].id}
function newStation(o){return Object.assign({id:uid('s'),date:'',name:'Új megálló',x:540,y:700,side:'e',bend:'auto',breaking:false,star:false,draft:false,draftNote:'',prev:null,summary:'',source:'',img:null},o)}
function selectStation(sid){S.stationId=sid;S.wpSel=null;S.tab='carousel';if(!coverActive())S.slideId=coverSlideId();renderAll();const p=$('#stPanel');if(p&&p.getBoundingClientRect().top<0)p.scrollIntoView({block:'start'})}
function addStation(lid){
pushUndo(true);const ed=S.ed;const l=lid?lnMap(ed)[lid]:null;const near=(l&&lastStop(ed,l))||selStation();
const p=freeSpot(ed,near);const s=newStation({x:p.x,y:p.y});
ed.stations.push(s);if(l)l.stops.push(s.id);
S.stationId=s.id;S.tab='carousel';if(!coverActive())S.slideId=coverSlideId();
touch();renderAll();
setTimeout(()=>{const n=$('#st-name');if(n){n.focus();n.select()}},30);
}
function delStation(sid){
const ed=S.ed;if(!sid)return;pushUndo(true);
ed.stations=ed.stations.filter(s=>s.id!==sid);ed.lines.forEach(l=>{l.stops=l.stops.filter(x=>x!==sid)});
ed.slides.forEach(sl=>{if((sl.type==='transfer'||sl.type==='photo')&&sl.stationId===sid)sl.stationId=''});ed.breaking.forEach(b=>{if(b.stationId===sid)b.stationId=''});ed.inbox.forEach(it=>{if(it.stationId===sid)it.stationId=''});
S.stationId=null;touch();renderAll();
}
function nudge(dx,dy){const s=selStation();const w=s?null:selWp();const o=s||(w&&w.p);if(!o)return;pushUndo(false);o.x=clamp(o.x+dx,40,1040);o.y=clamp(o.y+dy,280,1240);touch();const c=$('#stCoords');if(c)c.textContent='x '+o.x+' · y '+o.y}
function lastStop(ed,l){const st=stMap(ed);for(let i=l.stops.length-1;i>=0;i--){if(st[l.stops[i]])return st[l.stops[i]]}return null}
function selWp(){const w=S.wpSel;if(!w||!S.ed)return null;const l=lnMap(S.ed)[w.lid];return l&&l.wps&&l.wps[w.id]?{l,p:l.wps[w.id]}:null}
function dSeg(p,a,b){const vx=b.x-a.x,vy=b.y-a.y,L=vx*vx+vy*vy;const t=L?clamp(((p.x-a.x)*vx+(p.y-a.y)*vy)/L,0,1):0;return Math.hypot(p.x-a.x-t*vx,p.y-a.y-t*vy)}
function nearLine(p){
const th=Math.max(12,24/curView().z);let best=null,bd=th;
S.ed.lines.forEach(l=>{const pts=linePoints(S.ed,l);for(let i=1;i<pts.length;i++){const d=dSeg(p,pts[i-1],pts[i]);if(d<bd){bd=d;best=l}}});
if(!best)return null;const st=stMap(S.ed);const P=id=>st[id]||best.wps[id];
let k=best.stops.length,kd=1e9;for(let i=1;i<best.stops.length;i++){const d=dSeg(p,P(best.stops[i-1]),P(best.stops[i]));if(d<kd){kd=d;k=i}}
return {lid:best.id,at:{k,x:p.x,y:p.y}};
}
function addWaypoint(lid,at){
const ed=S.ed;const l=lnMap(ed)[lid];if(!l)return;
if(!l.stops.length){toast('Előbb adj legalább egy megállót ehhez a vonalhoz.');return}
const st=stMap(ed);const P=id=>st[id]||l.wps[id];
pushUndo(true);let k,x,y;
if(at){k=at.k;x=at.x;y=at.y}
else if(l.stops.length===1){const a=P(l.stops[0]);k=1;x=a.x+(a.x>800?-120:120);y=a.y}
else{let bi=1,bl=-1;for(let i=1;i<l.stops.length;i++){const a=P(l.stops[i-1]),b=P(l.stops[i]);const len=Math.hypot(b.x-a.x,b.y-a.y);if(len>bl){bl=len;bi=i}}const a=P(l.stops[bi-1]),b=P(l.stops[bi]);k=bi;x=(a.x+b.x)/2;y=(a.y+b.y)/2}
const id=uid('w');l.wps[id]={x:clamp(snap(x),40,1040),y:clamp(snap(y),280,1240)};l.stops.splice(k,0,id);
S.wpSel={lid:l.id,id};S.stationId=null;S.tab='carousel';if(!coverActive())S.slideId=coverSlideId();
touch();renderAll();toast(S.drag?'Töréspont kész. Húzd oda, amerre a vonalnak haladnia kell.':'Töréspont kész. Kapcsold be a „Megállók húzása” gombot, és húzd a helyére.');
}
function delWaypoint(){const w=selWp();if(!w)return;pushUndo(true);const id=S.wpSel.id;w.l.stops=w.l.stops.filter(x=>x!==id);delete w.l.wps[id];S.wpSel=null;touch();renderAll()}
function dragObj(){const g=S.dragging;if(!g||!S.ed)return null;if(g.kind==='wp'){const l=lnMap(S.ed)[g.lid];return l&&l.wps[g.id]||null}return stMap(S.ed)[g.id]||null}
const LASTIDX={};
function rememberIdx(l,sid){const k=l.stops.indexOf(sid);if(k<0)return;LASTIDX[l.id+'|'+sid]={prev:k>0?l.stops[k-1]:null,next:k<l.stops.length-1?l.stops[k+1]:null}}
function bestInsert(ed,l,sid){
const st=stMap(ed);const s=st[sid];const n=l.stops.length;if(!s||!n)return n;
const P=id=>st[id]||(l.wps&&l.wps[id]);
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let best=n,bc=d(P(l.stops[n-1]),s);
const c0=d(s,P(l.stops[0]));if(c0<bc){bc=c0;best=0}
for(let k=1;k<n;k++){const a=P(l.stops[k-1]),b=P(l.stops[k]);const c=d(a,s)+d(s,b)-d(a,b);if(c<bc-1e-6){bc=c;best=k}}
return best;
}
function restoreIdx(l,sid){
const m=LASTIDX[l.id+'|'+sid];if(!m)return -1;
if(!l.stops.length)return 0;
if(m.prev){const i=l.stops.indexOf(m.prev);if(i>=0&&(l.stops[i+1]||null)===m.next)return i+1;return -1}
if(m.next&&l.stops[0]===m.next)return 0;
return -1;
}
function toggleMembership(sid,lid,on){
const l=lnMap(S.ed)[lid];if(!l)return;pushUndo(true);
if(on){if(!l.stops.includes(sid)){let at=restoreIdx(l,sid);if(at<0)at=bestInsert(S.ed,l,sid);l.stops.splice(at,0,sid)}}
else{rememberIdx(l,sid);l.stops=l.stops.filter(x=>x!==sid)}
touch();renderAll();
}
function addLine(){pushUndo(true);const ed=S.ed;const used=new Set(ed.lines.map(l=>l.color.toLowerCase()));const p=PALETTE.find(c=>!used.has(c.v.toLowerCase()))||PALETTE[0];let n=ed.lines.length+1;while(ed.lines.some(l=>l.code==='H'+n))n++;ed.lines.push({id:uid('l'),code:'H'+n,name:'Új vonal',color:p.v,dashed:false,stops:[]});touch();renderAll()}
function delLine(lid){pushUndo(true);const ed=S.ed;ed.lines=ed.lines.filter(l=>l.id!==lid);ed.slides.forEach(sl=>{if(sl.type==='line'&&sl.lineId===lid)sl.lineId=ed.lines[0]?ed.lines[0].id:''});ed.breaking.forEach(b=>{if(b.lineId===lid)b.lineId=''});ed.inbox.forEach(it=>{if(it.lineId===lid)it.lineId=''});touch();renderAll()}
function addSlide(type){
pushUndo(true);const ed=S.ed;const memb=membership(ed);let sl={id:uid('sl'),type};
if(type==='line'){const used=new Set(ed.slides.filter(x=>x.type==='line').map(x=>x.lineId));const l=ed.lines.find(x=>!used.has(x.id))||ed.lines[0];sl.lineId=l?l.id:''}
if(type==='transfer'){const used=new Set(ed.slides.filter(x=>x.type==='transfer').map(x=>x.stationId));const tr=ed.stations.filter(x=>(memb[x.id]||[]).length>1);const s=tr.find(x=>!used.has(x.id))||tr[0];Object.assign(sl,{stationId:s?s.id:'',swap:false,textA:'',textB:'',sources:'',img:null})}
if(type==='photo')Object.assign(sl,{stationId:S.stationId||'',title:'',caption:'',img:null});
if(type==='year')sl.title='';
if(type==='next')sl=defaultNext(parseInt(ed.year,10)||new Date().getFullYear(),monthIndex(ed));
const i=ed.slides.indexOf(curSlide());ed.slides.splice(i+1,0,sl);S.slideId=sl.id;S.addOpen=false;touch();renderAll();
}
function moveSlide(dir){const ed=S.ed;const i=ed.slides.indexOf(curSlide());const j=i+dir;if(j<0||j>=ed.slides.length)return;pushUndo(true);const t=ed.slides[i];ed.slides[i]=ed.slides[j];ed.slides[j]=t;touch();renderAll()}
function delSlide(){const ed=S.ed;if(ed.slides.length<2)return;pushUndo(true);const i=ed.slides.indexOf(curSlide());ed.slides.splice(i,1);S.slideId=(ed.slides[Math.max(0,i-1)]||ed.slides[0]).id;touch();renderAll()}
function addBreaking(){
pushUndo(true);const b={id:uid('b'),lineId:'',date:todayLabel(),time:nowHM(),headline:'',what:'',unknown:'',updated:'',source:'',mapName:'',stationId:'',img:null};
S.ed.breaking.unshift(b);S.breakingId=b.id;S.tab='breaking';touch();renderAll();
setTimeout(()=>{const n=$('#br-headline');if(n)n.focus()},30);
}
function delBreaking(){const b=curBreaking();if(!b)return;pushUndo(true);S.ed.breaking=S.ed.breaking.filter(x=>x.id!==b.id);S.breakingId=null;touch();renderAll()}
function breakingToMap(){
const b=curBreaking();if(!b)return;const ed=S.ed;pushUndo(true);
const l=lnMap(ed)[b.lineId];const near=l?lastStop(ed,l):null;const p=freeSpot(ed,near);
const words=b.headline.replace(/\[|\]/g,'').trim().split(/\s+/).slice(0,3).join(' ');
const s=newStation({date:b.date,name:b.mapName.trim()||words||'Rendkívüli',x:p.x,y:p.y,breaking:true,summary:b.what,source:b.source,img:b.img?clone(b.img):null});
ed.stations.push(s);if(l)l.stops.push(s.id);b.stationId=s.id;touch();renderAll();toast('Felkerült a havi térképre: '+stName(s));
}
function promoteInbox(iid){
const ed=S.ed;const it=ed.inbox.find(x=>x.id===iid);if(!it)return;pushUndo(true);
const l=lnMap(ed)[it.lineId];const near=l?lastStop(ed,l):null;const p=freeSpot(ed,near);
const t=it.title.replace(/\[|\]/g,'').trim();const name=t.length<=24?t:t.split(/\s+/).slice(0,3).join(' ');
const s=newStation({date:it.date,name:name||'Új megálló',x:p.x,y:p.y,summary:it.note,source:domain(it.link),draft:true,draftNote:'Hírgyűjtőből jött: írd meg az összefoglalót, és ellenőrizd a forrást'});
ed.stations.push(s);if(l)l.stops.push(s.id);it.stationId=s.id;touch();renderInbox();renderTabs();
toast('Megálló lett: '+stName(s)+(l?'':'. Még nincs vonalon, a borítón add hozzá.'));
}

function renderTop(){
const ids=editionIds();let h='';
if(ids.length&&S.mode==='ready')h+='<label class="sr" for="edSel">Kiadás</label><select id="edSel">'+ids.map(id=>'<option value="'+id+'"'+(id===S.curId?' selected':'')+'>'+esc(edLabel(id))+'</option>').join('')+'</select><button data-act="new-open">'+ico('plus')+'Új hónap</button>';
if(WEBSITE&&S.mode==='ready')h+='<label class="btnlike"><input type="file" accept="application/json,.json" class="sr" data-import="1">Mentés betöltése</label>';
h+='<span class="status" id="status" data-s="'+S.status+'" role="status">'+esc(STATUS[S.status]||'')+'</span>';
$('#barRight').innerHTML=h;
$('#tagline').textContent=WEBSITE?'Havi térképek és Instagram-tartalmak':HOSTED?'Havi hírek metrótérképként, Instagramra':'Offline változat · az adatok ezen a készüléken vannak';
}
function renderTopPanel(){
const box=$('#topPanel');
if(S.importData){const ids=Object.keys(S.importData.editions||{}).filter(id=>/^\d{4}-(0[1-9]|1[0-2])$/.test(id)).sort();const over=ids.filter(id=>S.editions[id]);box.hidden=false;box.innerHTML='<section class="panel newed"><h2>Mentés betöltése</h2><p class="hint">'+ids.length+' hónap: '+esc(ids.map(edLabel).join(', '))+'.'+(over.length?' Ezeket felülírja: '+esc(over.map(edLabel).join(', '))+'.':'')+'</p><div class="row"><button class="primary" data-act="import-do">Betöltés</button><button data-act="import-cancel">Mégse</button></div></section>';return}
if(!S.newOpen||S.mode!=='ready'){box.hidden=true;box.innerHTML='';return}
const ids=editionIds();let def=thisMonthId();if(ids[0]){const y=parseInt(ids[0].slice(0,4),10),m=parseInt(ids[0].slice(5),10);def=m===12?(y+1)+'-01':y+'-'+pad(m+1)}
box.hidden=false;
box.innerHTML='<section class="panel newed"><h2>Új hónap</h2><div class="field" style="max-width:220px"><label for="ne-month">Hónap (ÉÉÉÉ-HH)</label><input type="month" id="ne-month" value="'+def+'" placeholder="2026-11"></div><fieldset class="field"><legend>Mivel induljon?</legend><label class="chk"><input type="radio" name="ne-mode" value="layout" checked> A mostani vonalak és elrendezés, üres megállókkal</label><label class="chk"><input type="radio" name="ne-mode" value="lines"> Csak a vonalak, megállók nélkül</label><label class="chk"><input type="radio" name="ne-mode" value="sample"> A mintatérkép</label></fieldset><p class="warn" id="ne-err" hidden></p><div class="row"><button class="primary" data-act="new-create">Létrehozás</button><button data-act="new-cancel">Mégse</button></div></section>';
}

async function importMonthlyNews(){
  if(!WEBSITE||!S.ed)return;
  const ed=S.ed,id=ed.id;
  try{
    const response=await HJ.api('/api/individual-news');
    if(S.ed!==ed)return;
    const pubMonth=n=>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Budapest',year:'numeric',month:'2-digit'}).formatToParts(new Date(n.publishedAt));return p.find(x=>x.type==='year').value+'-'+p.find(x=>x.type==='month').value};
    const news=response.news.filter(n=>pubMonth(n)===id);
    const dialog=document.createElement('dialog');dialog.className='panel hj-import-dialog';
    const node=(tag,t)=>{const e=document.createElement(tag);if(t)e.textContent=t;return e};
    const title=node('h2','A hónap egyedi hírei – '+edLabel(id));dialog.append(title);
    dialog.append(node('p','Válaszd ki, mely közzétett hírekből legyen megálló. Az átvétel szerkeszthető másolatot készít; a térképet külön kell közzétenni.'));
    const rows=[];
    for(const n of news){
      const label=node('label');label.className='chk';
      const check=node('input');check.type='checkbox';
      const existing=ed.stations.some(s=>s.individualId===n.id);check.disabled=existing;
      label.append(check,node('span',n.name+(n.category?' · '+n.category:'')+(existing?' · már átvéve':'')));
      const sel=node('select');sel.setAttribute('aria-label','Vonal: '+n.name);
      sel.add(new Option('Vonal nélkül',''));
      for(const l of ed.lines)sel.add(new Option(l.name||l.code,l.id));
      const match=ed.lines.find(l=>l.name.toLocaleLowerCase('hu')===n.category.toLocaleLowerCase('hu'));if(match)sel.value=match.id;
      sel.disabled=existing;
      const row=node('div');row.className='card';row.append(label,sel);dialog.append(row);rows.push({n,check,sel});
    }
    if(!news.length)dialog.append(node('p','Ebben a hónapban még nincs közzétett egyedi hír.'));
    const actions=node('div');actions.className='row';
    const all=node('button','Összes kijelölése');all.type='button';all.onclick=()=>rows.forEach(r=>{if(!r.check.disabled)r.check.checked=true});
    const add=node('button','Kijelöltek átvétele');add.type='button';add.className='primary';
    const cancel=node('button','Mégse');cancel.type='button';cancel.onclick=()=>dialog.close();
    add.onclick=()=>{
      if(S.ed!==ed){dialog.close();return}
      const picked=rows.filter(r=>r.check.checked&&!ed.stations.some(s=>s.individualId===r.n.id));
      if(!picked.length)return;
      if(ed.stations.length+picked.length>80){toast('Egy térképen legfeljebb 80 megálló lehet.');return}
      pushUndo(true);
      for(const {n,sel} of picked){
        const l=ed.lines.find(x=>x.id===sel.value),p=freeSpot(ed,l?lastStop(ed,l):ed.stations[ed.stations.length-1]);
        const parts=n.date.split('-');
        const station=newStation({individualId:n.id,date:MAB[Number(parts[1])-1]+' '+Number(parts[2])+'.',name:n.name,summary:n.summary,source:n.source,x:p.x,y:p.y,
          img:n.image?normImg({id:n.image,credit:n.imageCredit}):null});
        ed.stations.push(station);if(l)l.stops.push(station.id);
        S.stationId=station.id;
      }
      S.tab='carousel';S.slideId=coverSlideId();touch();renderAll();dialog.close();toast(picked.length+' hír átvéve. A térkép még munkapéldány.');
    };
    actions.append(all,add,cancel);dialog.append(actions);dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();
  }catch(e){toast(e.message||'A híreket nem sikerült betölteni.')}
}

function renderEditbar(){
const bar=$('#editbar'),box=$('#resetBox');
bar.innerHTML='<button id="btnUndo" data-act="undo"'+(S.undo.length?'':' disabled')+'>'+ico('undo')+'Visszavonás</button><button id="btnRedo" data-act="redo"'+(S.redo.length?'':' disabled')+'>'+ico('redo')+'Újra</button><button data-act="reset-open" aria-expanded="'+S.resetOpen+'" aria-controls="resetBox">Alaphelyzet</button>';
if(WEBSITE)bar.insertAdjacentHTML('beforeend','<button data-act="monthly-news">Havi hírek átvétele</button>');
if(!S.resetOpen){box.hidden=true;box.innerHTML='';return}
box.hidden=false;
box.innerHTML='<section class="panel"><h2>Alaphelyzet</h2><fieldset class="field"><legend>Mire állítsam vissza a(z) '+esc(edLabel(S.curId))+' kiadást?</legend><label class="chk"><input type="radio" name="rs-mode" value="session" checked> Ahogy az oldal megnyitásakor volt</label><label class="chk"><input type="radio" name="rs-mode" value="lines"> Üres térkép a mostani vonalakkal</label><label class="chk"><input type="radio" name="rs-mode" value="sample"> A mintatérkép</label></fieldset><p class="hint">A Visszavonás gombbal ezt is visszacsinálhatod, amíg nem töltöd újra az oldalt.</p><div class="row"><button class="danger" data-act="reset-do">Visszaállítás</button><button data-act="reset-cancel">Mégse</button></div></section>';
}
function renderTabs(){
const ed=S.ed;const mi=monthIndex(ed);const open=ed.inbox.filter(x=>!x.stationId).length;
const t=[['carousel','<span class="tcode">'+pad(mi+1)+'</span>Havi carousel'],['breaking','<span class="tcode hz" aria-hidden="true"></span>Rendkívüli sztori'+(ed.breaking.length?' <span class="count">'+ed.breaking.length+'</span>':'')],['inbox','<span class="tcode" aria-hidden="true">'+ico('plus')+'</span>Hírgyűjtő'+(open?' <span class="count">'+open+'</span>':'')],['publish','<span class="tcode" aria-hidden="true">'+ico('play')+'</span>Közzététel'+(errCount()?' <span class="count">'+errCount()+'</span>':'')]];
$('#tabs').innerHTML=t.map(x=>'<button class="tab" role="tab" data-act="tab" data-v="'+x[0]+'" aria-selected="'+(S.tab===x[0])+'">'+x[1]+'</button>').join('');
}
function shortTitle(sl){const ed=S.ed;if(sl.type==='cover')return 'Borító';if(sl.type==='line'){const l=lnMap(ed)[sl.lineId];return l?l.name:'Vonal'}if(sl.type==='transfer')return 'Átszállás';if(sl.type==='photo')return 'Fotó';if(sl.type==='year')return 'Évtérkép';return 'Következő'}
function slideTitle(sl){const ed=S.ed;if(sl.type==='cover')return 'Borító: a hónap térképe';if(sl.type==='line'){const l=lnMap(ed)[sl.lineId];return 'Vonal közelről'+(l?': '+l.name:'')}if(sl.type==='transfer'){const s=stMap(ed)[sl.stationId];return 'Átszállás'+(s?': '+stName(s):'')}if(sl.type==='photo'){const s=stMap(ed)[sl.stationId];const t=sl.title.trim()||(s?stName(s):'');return 'Fotó'+(t?': '+t:'')}if(sl.type==='year')return 'Évtérkép';return 'Következő járat'}
function renderStrip(){
const ed=S.ed;const strip=$('#strip');const menu=$('#addMenu');
strip.hidden=!(S.tab==='carousel'||S.tab==='breaking');
if(S.tab==='breaking'){
strip.innerHTML=ed.breaking.map(b=>'<button class="thumb story" data-act="br-select" data-id="'+b.id+'" aria-current="'+(b.id===S.breakingId)+'" aria-label="Rendkívüli hír '+esc(b.date+' '+b.time)+'"><canvas data-bthumb="'+b.id+'"></canvas><span class="tl">'+esc(b.time||b.date||'Hír')+'</span></button>').join('')+'<button class="thumb add story" data-act="br-add" aria-label="Új rendkívüli hír"><span class="plus">'+ico('plus')+'</span><span class="tl">Új hír</span></button>';
menu.hidden=true;menu.innerHTML='';return;
}
if(S.tab!=='carousel'){strip.innerHTML='';menu.hidden=true;menu.innerHTML='';return}
strip.innerHTML=ed.slides.map((sl,i)=>'<button class="thumb" data-act="slide-select" data-id="'+sl.id+'" aria-current="'+(sl.id===S.slideId)+'" aria-label="'+(i+1)+'. dia: '+esc(slideTitle(sl))+'"><canvas data-thumb="'+i+'"></canvas><span class="tl">'+(i+1)+' '+esc(shortTitle(sl))+'</span></button>').join('')+'<button class="thumb add" data-act="add-open" aria-expanded="'+S.addOpen+'" aria-label="Új dia"><span class="plus">'+ico('plus')+'</span><span class="tl">Új dia</span></button>';
menu.hidden=!S.addOpen;
menu.innerHTML=S.addOpen?'<button data-act="slide-add" data-type="line">Vonal közelről</button><button data-act="slide-add" data-type="transfer">Átszállás</button><button data-act="slide-add" data-type="photo">Fotó</button><button data-act="slide-add" data-type="next">Következő járat</button><button data-act="slide-add" data-type="year">Évtérkép</button><button data-act="slide-add" data-type="cover">Borító</button>':'';
}
function applyTouch(){const cv=$('#cv');if(cv)cv.style.touchAction=canZoom()&&(curView().z>1.001||(coverActive()&&S.drag))?'none':'pan-y'}
function renderTools(){
const t=$('#tools');let h='';
if(canZoom()){const v=curView();h+='<div class="row zoomrow" role="group" aria-label="Nagyítás"><button class="iconbtn" id="zoomOut" data-act="zoom" data-v="out" aria-label="Kicsinyítés"'+(v.z<=1.001?' disabled':'')+'>'+ico('minus')+'</button><input type="range" class="zoomrange" id="zoomRange" min="100" max="400" step="5" value="'+Math.round(v.z*100)+'" aria-label="Nagyítás mértéke"><button class="iconbtn" id="zoomIn" data-act="zoom" data-v="in" aria-label="Nagyítás"'+(v.z>=3.999?' disabled':'')+'>'+ico('plus')+'</button><span class="zoomlbl" id="zoomLbl">'+Math.round(v.z*100)+'%</span><button id="zoomReset" data-act="zoom" data-v="reset"'+(v.z<=1.001?' disabled':'')+'>Teljes nézet</button></div>'}
if(coverActive())h+='<div class="row"><button class="tog" data-act="grid" aria-pressed="'+S.grid+'">Rács</button><button class="tog" data-act="drag" aria-pressed="'+S.drag+'">Megállók húzása: '+(S.drag?'be':'ki')+'</button><button class="tog" data-act="collide" aria-pressed="'+S.collide+'">Ütközésjelzés</button><button data-act="arrange">Feliratok rendezése</button><button data-act="st-add">'+ico('plus')+'Új megálló</button>'+(S.ed.stations.some(x=>x.draft)?'<button data-act="draft-next"><span class="draftdot" aria-hidden="true"></span>Következő félkész ('+S.ed.stations.filter(x=>x.draft).length+')</button>':'')+'</div>';
if(S.tab==='publish')h+='<div class="row"><div class="seg" role="group" aria-label="Előnézet"><button data-act="pubview" data-v="reel" aria-pressed="'+(S.pubView!=='promo')+'">Reels-videó</button><button data-act="pubview" data-v="promo" aria-pressed="'+(S.pubView==='promo')+'">Beharangozó sztori</button></div>'+(S.pubView!=='promo'?'<button class="tog" data-act="reel-toggle" aria-pressed="'+!!reelRaf+'"'+(S.recording?' disabled':'')+'>'+ico('play')+(reelRaf?'Megállítás':'Lejátszás')+'</button>':'')+'</div>';
t.hidden=!h;t.innerHTML=h;applyTouch();
}
function capScale(w,h,s){const max=16e6;return w*h*s*s>max?Math.floor(Math.sqrt(max/(w*h))*100)/100:s}
const PH=/\[[^\[\]\n]{1,160}\]/;
function hasPH(t){return PH.test(String(t||''))}
const CK=document.createElement('canvas');CK.width=108;CK.height=192;const CKX=CK.getContext('2d');
function runChecks(ed){
if(!ed)return [];
const out=[];const add=(lvl,grp,txt,go)=>out.push({lvl,grp,txt,go});
const memb=membership(ed),lm=lnMap(ed),st=stMap(ed);
const detail=new Set();ed.slides.forEach(sl=>{if(sl.type==='line'){const l=lm[sl.lineId];if(l)l.stops.forEach(id=>{if(st[id])detail.add(id)})}});
const cov=ed.slides.find(x=>x.type==='cover');const covId=cov?cov.id:null;const hd=f=>({slide:covId,field:f,open:'head'});
if(!(ed.title||'').trim())add('err','c','A borítónak nincs címe.',hd('f-title'));
const minta=/minta/i.test(ed.badge||'');
if(minta)add('err','c','A borítón még rajta van a „Minta” címke.',hd('f-badge'));
[['eyebrow','f-eyebrow','a felső sorban'],['title','f-title','a címben'],['badge','f-badge','a címkében'],['subtitle','f-sub','az alcímben'],['footLeft','f-fl','a bal oldali láblécben'],['footRight','f-fr','a jobb oldali láblécben'],['handle','f-handle','a fióknévben']].forEach(f=>{if(f[0]==='badge'&&minta)return;if(hasPH(ed[f[0]]))add('err','c',f[0]==='handle'?'Még nincs beírva a fióknév.':'Kitöltetlen helyőrző '+f[2]+': '+ed[f[0]].match(PH)[0],hd(f[1]))});
ed.lines.forEach(l=>{if(!l.name.trim()||hasPH(l.name))add('err','c','Egy vonalnak nincs rendes neve ('+(l.code||'?')+').',{slide:covId,field:'ln-'+l.id+'-name'})});
ed.stations.forEach(s=>{
const nm=stName(s);const g=f=>({station:s.id,field:f});
if(s.draft)add('err','c','Félkész megálló: '+nm+(s.draftNote.trim()?' ('+s.draftNote.trim()+')':''),g('st-draftnote'));
if(!(s.name||'').trim())add('err','c','Névtelen megálló a térképen.',g('st-name'));
else if(hasPH(s.name))add('err','c','Kitöltetlen név: '+nm,g('st-name'));
if(hasPH(s.date))add('err','c','Kitöltetlen dátum: '+nm,g('st-date'));
if(!(memb[s.id]||[]).length)add('warn','c','Nincs egyik vonalon sem: '+nm,g(null));
if(detail.has(s.id)){
if(hasPH(s.summary))add('err','c','Kitöltetlen összefoglaló: '+nm,g('st-sum'));
if(hasPH(s.source))add('err','c','Kitöltetlen forrás: '+nm,g('st-src'));
else if(s.summary.trim()&&!s.source.trim())add('warn','c','Nincs forrás: '+nm,g('st-src'));
}
if(s.img&&hasPH(s.img.credit))add('err','c','Kitöltetlen fotóforrás: '+nm,g('ic-st-'+s.id+'-cr'));
else if(s.img&&!s.img.credit.trim())add('warn','c','A képnek nincs szerzője vagy forrása: '+nm,g('ic-st-'+s.id+'-cr'));
});
const n=ed.slides.length;
ed.slides.forEach((sl,i)=>{
const lab=(i+1)+'. dia ('+shortTitle(sl)+')';const g=f=>({slide:sl.id,field:f});
const chk=arr=>arr.forEach(p=>{if(hasPH(sl[p[0]]))add('err','c',lab+': kitöltetlen helyőrző ('+p[2]+')',g(p[1]))});
if(sl.type==='transfer'){chk([['textA','tr-a','első szöveg'],['textB','tr-b','második szöveg'],['sources','tr-src','források']]);if(!sl.sources.trim()&&(sl.textA.trim()||sl.textB.trim()))add('warn','c',lab+': nincs forrás',g('tr-src'))}
if(sl.type==='photo')chk([['title','ph-title','cím'],['caption','ph-cap','képaláírás']]);
if(sl.type==='next'){chk([['title','nx-title','cím'],['subtitle','nx-sub','alcím'],['terminus','nx-term','végállomás'],['footRight','nx-fr','lábléc']]);sl.items.forEach((it,k)=>{if(hasPH(it.title))add('err','c',lab+': kitöltetlen helyőrző ('+(k+1)+'. pont címe)',g('it-'+k+'-t'));if(hasPH(it.text))add('err','c',lab+': kitöltetlen helyőrző ('+(k+1)+'. pont szövege)',g('it-'+k+'-x'))})}
if(sl.type==='year')chk([['title','yr-title','cím']]);
if(sl.img&&hasPH(sl.img.credit))add('err','c',lab+': kitöltetlen fotóforrás',g('ic-sl-'+sl.id+'-cr'));
else if(sl.img&&!sl.img.credit.trim())add('warn','c',lab+': a képnek nincs szerzője vagy forrása',g('ic-sl-'+sl.id+'-cr'));
try{CKX.setTransform(.1,0,0,.1,0,0);const r=drawSlide(CKX,ed,sl,i,n,{});if(r&&r.warn)add('err','c',lab+': '+r.warn,g(null))}catch(e){}
});
const bad=collisions(ed).length;if(bad)add('warn','c','A borítón '+bad+' felirat ütközik vagy lelóg. A „Feliratok rendezése” gomb segít.',{slide:covId});
const cap=ed.caption||genCaption(ed);
if(cap.length>2200)add('err','p','Az Instagram-szöveg túl hosszú ('+cap.length+' / 2200 karakter).',{tab:'publish',field:'pub-cap'});
const tags=(cap.match(/#[^\s#]+/g)||[]).length;if(tags>30)add('err','p','Túl sok hashtag ('+tags+'). Az Instagram legfeljebb 30-at enged.',{tab:'publish',field:'pub-cap'});
if(ed.caption&&hasPH(ed.caption))add('err','p','Kitöltetlen helyőrző az Instagram-szövegben.',{tab:'publish',field:'pub-cap'});
if(hasPH(ed.promo.title))add('err','p','Kitöltetlen helyőrző a beharangozó sztori címében.',{tab:'publish',field:'pr-title'});
if(ed.ai.on&&(ed.ai.caption||ed.ai.where==='caption')&&ed.caption&&!ed.caption.includes(aiText(ed)))add('warn','p','Az átírt Instagram-szövegből hiányzik az AI-jelölés.',{tab:'publish',field:'pub-cap'});
if(hasPH(ed.promo.cta))add('err','p','Kitöltetlen helyőrző a beharangozó sztori felhívásában.',{tab:'publish',field:'pr-cta'});
ed.breaking.forEach(b=>{
const lab='Rendkívüli, '+([b.date,b.time].filter(x=>x.trim()).join(' ')||'dátum nélkül');const g=f=>({tab:'breaking',br:b.id,field:f});
[['headline','br-headline','címsor'],['what','br-what','mi történt'],['unknown','br-unknown','amit még nem tudunk'],['source','br-src','forrás'],['date','br-date','dátum'],['time','br-time','időpont']].forEach(p=>{if(hasPH(b[p[0]]))add('err','b',lab+': kitöltetlen helyőrző ('+p[2]+')',g(p[1]))});
if(!b.headline.trim())add('err','b',lab+': nincs címsor',g('br-headline'));
if(!b.source.trim())add('warn','b',lab+': nincs forrás',g('br-src'));
if(b.img&&!b.img.credit.trim())add('warn','b',lab+': a fotónak nincs szerzője vagy forrása',g('ic-br-'+b.id+'-cr'));
try{CKX.setTransform(.1,0,0,.1,0,0);const r=drawBreaking(CKX,ed,b,{});if(r&&r.warn)add('err','b',lab+': '+r.warn,g(null))}catch(e){}
});
return out;
}
function goIssue(g){
if(!g||!S.ed)return;S.addOpen=false;if(g.open)S.open[g.open]=true;
if(g.tab==='breaking'){S.tab='breaking';if(g.br)S.breakingId=g.br}
else if(g.tab==='publish')S.tab='publish';
else{S.tab='carousel';if(g.station){S.stationId=g.station;S.wpSel=null;S.slideId=coverSlideId()}else if(g.slide)S.slideId=g.slide}
renderAll();
setTimeout(()=>{const el=g.field&&document.getElementById(g.field);if(el){el.scrollIntoView({block:'center'});el.focus({preventScroll:true});try{if(el.select&&el.type!=='range')el.select()}catch(e){}}else{const c=$('#stage');if(c)c.scrollIntoView({block:'nearest'})}},60);
}
function errCount(){return (S.issues||[]).filter(x=>x.lvl==='err').length}
function checkHtml(){
const is=S.issues||[];const ne=errCount(),nw=is.length-ne;
if(!is.length)return '<p class="okline">Minden rendben, mehet a poszt.</p>';
const grp={c:'Carousel',p:'Instagram-szöveg és beharangozó',b:'Rendkívüli sztorik'};
let h='<p class="hint">'+(ne?ne+' hiba':'Nincs hiba')+(nw?', '+nw+' figyelmeztetés':'')+'. A hibákat javítsd a közzététel előtt, a figyelmeztetéseket érdemes átnézni.</p>';
['c','p','b'].forEach(k=>{const li=is.map((x,i)=>[x,i]).filter(p=>p[0].grp===k);if(!li.length)return;li.sort((a,b)=>(a[0].lvl==='err'?0:1)-(b[0].lvl==='err'?0:1));
h+='<h3 class="subh">'+grp[k]+'</h3><ul class="issues">'+li.map(p=>'<li class="issue"><span class="lvl '+p[0].lvl+'">'+(p[0].lvl==='err'?'Hiba':'Figyelem')+'</span><span class="itxt">'+esc(p[0].txt)+'</span><button data-act="check-go" data-i="'+p[1]+'">Javítom</button></li>').join('')+'</ul>'});
return h;
}
function checkLineHtml(){const g=S.tab==='breaking'?['b']:['c','p'];const ne=(S.issues||[]).filter(x=>x.lvl==='err'&&g.includes(x.grp)).length;return ne?'<div class="row" id="checkLine"><span class="warn">Közzététel előtt: '+ne+' javítandó hiba'+(S.tab==='breaking'?' a sztorikban':'')+'.</span><button data-act="goto-check">Ellenőrzés</button></div>':'<div id="checkLine" hidden></div>'}
function updateCheckUI(){if(!S.ed||S.mode!=='ready')return;S.issues=runChecks(S.ed);S.checkedAt=Date.now();const b=$('#checkBox');if(b)b.innerHTML=checkHtml();const l=$('#checkLine');if(l)l.outerHTML=checkLineHtml();renderTabs()}
function promoDefaultTitle(ed){const adj=MONTHS[monthIndex(ed)].toLowerCase()+'i';return 'Kint '+art(adj)+' '+adj+' térkép'}
const PROMO_CTA='Lapozd végig a posztban →';
function drawPromo(ctx,ed,o){
applyTheme(ed);ctx.save();ctx.textBaseline='top';ctx.textAlign='left';ctx.setLineDash([]);
ctx.fillStyle=K.ground;ctx.fillRect(0,0,SW,SH);
setFont(ctx,700,26,FB);ctx.fillStyle=K.muted;tracked(ctx,('Új poszt · '+(ed.year||'')+'. '+MONTHS[monthIndex(ed)]).toUpperCase(),72,250,3.5,'left');
const title=(ed.promo.title||'').trim()||promoDefaultTitle(ed);
let ts=104,tl=[];for(;ts>=60;ts-=4){setFont(ctx,800,ts,FC);tl=wrapText(ctx,title,936);if(tl.length<=2)break}
if(tl.length>2){tl=cutLast(ctx,tl.slice(0,2),936);ts=60}
setFont(ctx,800,ts,FC);ctx.fillStyle=K.ink;tl.forEach((t,j)=>ctx.fillText(t,72,296+j*ts));
const top=296+tl.length*ts+52,bottom=1400;
const sc=Math.min((bottom-top)/H,860/W),cw=W*sc,ch=H*sc,cx=(SW-cw)/2,cy=top;
const ls=ed.lines.slice(0,6),sp=34,mid=cy+ch/2;
ls.forEach((l,j)=>{const y=mid-(ls.length-1)*sp/2+j*sp;if(l.dashed)dashedStroke(ctx,l.color,0,y,SW,y,14,[30,22]);else{ctx.fillStyle=l.color;ctx.fillRect(0,y-7,SW,14)}});
ctx.save();ctx.shadowColor='rgba(0,0,0,.28)';ctx.shadowBlur=48;ctx.shadowOffsetY=18;rr(ctx,cx,cy,cw,ch,16);ctx.fillStyle=K.ground;ctx.fill();ctx.restore();
const cover=ed.slides.find(x=>x.type==='cover');
ctx.save();rr(ctx,cx,cy,cw,ch,16);ctx.clip();ctx.translate(cx,cy);ctx.scale(sc,sc);
if(cover)drawSlide(ctx,ed,cover,ed.slides.indexOf(cover),ed.slides.length,{});
ctx.restore();applyTheme(ed);
rr(ctx,cx,cy,cw,ch,16);ctx.lineWidth=2;ctx.strokeStyle='rgba(128,128,128,.35)';ctx.stroke();
const cta=(ed.promo.cta||'').trim()||PROMO_CTA;
let fs=34;setFont(ctx,700,fs,FB);while(fs>22&&ctx.measureText(cta).width>860){fs-=2;setFont(ctx,700,fs,FB)}
const tw=Math.min(ctx.measureText(cta).width,860),pw=tw+72,ph=fs+44,py=cy+ch+44;
rr(ctx,(SW-pw)/2,py,pw,ph,ph/2);ctx.fillStyle=K.ink;ctx.fill();ctx.fillStyle=K.ground;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(ellipsize(ctx,cta,860),SW/2,py+ph/2+1);
setFont(ctx,500,28,FB);ctx.fillStyle=K.muted;ctx.textBaseline='top';ctx.fillText(ellipsize(ctx,footId(ed),936),SW/2,py+ph+22);ctx.textAlign='left';
ctx.restore();
return {};
}
function exportPromo(){busyRun(async()=>{await fontsReady();const sc=capScale(SW,SH,S.scale);const cv=document.createElement('canvas');cv.width=Math.round(SW*sc);cv.height=Math.round(SH*sc);const ctx=cv.getContext('2d');ctx.setTransform(sc,0,0,sc,0,0);drawPromo(ctx,S.ed,{});await offer('beharangozo-'+S.ed.id+'.png',await toBlob(cv),'image')})}
function renderExport(){
const box=$('#exportbar');
if(S.tab==='inbox'){box.hidden=true;box.innerHTML='';return}
box.hidden=false;
if(S.tab==='publish'&&S.pubView!=='promo'){box.innerHTML='<div class="row"><button class="primary" data-act="reel-rec"'+(S.recording?' disabled':'')+'>'+ico('dl')+(S.recording?'Videó készítése…':'Reels-videó letöltése')+'</button></div>'+(S.recording?'<div class="progress" aria-hidden="true"><span id="recProg"></span></div>':'')+'<p class="hint">13 másodperces, 1080 × 1920-as, 60 fps-es MP4 a borító térképéből. Képkockánként készül, ezért nem szaggat. Néhány másodpercig tart, közben maradj ezen az oldalon.</p>';return}
const pub=S.tab==='publish',story=S.tab==='breaking'||pub;const w=story?SW:W,h=story?SH:H;const sc=capScale(w,h,S.scale);
const dims=Math.round(w*sc)+' × '+Math.round(h*sc)+' px PNG';
const dl=lab=>ico('dl')+(S.busy?'Készül…':lab);
const btns=pub?'<button class="primary" data-act="export-promo"'+(S.busy?' disabled':'')+'>'+dl('Sztori letöltése')+'</button>':story?'<button class="primary" data-act="export-story"'+(curBreaking()&&!S.busy?'':' disabled')+'>'+dl('Sztori letöltése')+'</button>':'<button class="primary" data-act="export-one"'+(S.busy?' disabled':'')+'>'+dl('Dia letöltése')+'</button><button data-act="export-all"'+(S.busy?' disabled':'')+'>Összes dia (ZIP)</button>';
box.innerHTML='<div class="exp"><span class="lbl">Felbontás</span><div class="seg" role="group" aria-label="Felbontás">'+[1,2,3].map(v=>'<button data-act="scale" data-v="'+v+'" aria-pressed="'+(S.scale===v)+'">'+(v*1080)+' px</button>').join('')+'</div></div><div class="row">'+btns+'</div><p class="hint">'+dims+(pub?' · 9:16 beharangozó sztori. Instagramon tegyél rá linkmatricát a posztra.':story?' · 9:16 Instagram-sztori':' · 4:5 Instagram-poszt')+'</p>'+(pub?'':checkLineHtml());
}

function renderInbox(){
const box=$('#inboxBox');if(S.tab!=='inbox'||!S.ed){box.innerHTML='';return}
const ed=S.ed;
const lineOpts=sel=>'<option value="">Később döntöm el</option>'+ed.lines.map(l=>'<option value="'+l.id+'"'+(l.id===sel?' selected':'')+'>'+esc(l.code+' · '+l.name)+'</option>').join('');
let h='<section class="panel"><h2>Hírgyűjtő</h2><p class="hint">Írd fel a híreket, amikor olvasod őket. A hónap végén egy gombbal megálló lesz belőlük. Internet nélkül is működik.</p>'+
'<div class="field"><label for="ib-title">Mi történt? (rövid cím)</label><input id="ib-title" placeholder="pl. Kamatdöntés a jegybanknál"></div>'+
'<div class="grid2"><div class="field"><label for="ib-line">Téma</label><select id="ib-line" style="width:100%">'+lineOpts(S.ibLine)+'</select></div><div class="field"><label for="ib-date">Dátum</label><input id="ib-date" value="'+esc(todayLabel())+'"></div></div>'+
'<div class="field"><label for="ib-link">Link (nem kötelező)</label><input id="ib-link" type="url" inputmode="url" placeholder="https://"></div>'+
'<div class="field"><label for="ib-note">Jegyzet (nem kötelező)</label><textarea id="ib-note" rows="2"></textarea></div>'+
'<p class="warn" id="ib-err" hidden></p><div class="row"><button class="primary" data-act="ib-add">'+ico('plus')+'Hozzáadás</button></div></section>';
const st=stMap(ed);
h+='<section class="panel"><h2>Összegyűjtve ('+ed.inbox.length+')</h2>'+(ed.inbox.length?'':'<p class="hint">Még üres. Az első hírt fent adhatod hozzá.</p>')+ed.inbox.map(it=>{const s=it.stationId&&st[it.stationId];return '<div class="card">'+
'<div class="field"><label for="in-'+it.id+'-t">Cím</label><input id="in-'+it.id+'-t" data-bind="in.title" data-iid="'+it.id+'" value="'+esc(it.title)+'"></div>'+
'<div class="grid2"><div class="field"><label for="in-'+it.id+'-l">Téma</label><select id="in-'+it.id+'-l" data-bind="in.lineId" data-iid="'+it.id+'" style="width:100%">'+lineOpts(it.lineId)+'</select></div><div class="field"><label for="in-'+it.id+'-d">Dátum</label><input id="in-'+it.id+'-d" data-bind="in.date" data-iid="'+it.id+'" value="'+esc(it.date)+'"></div></div>'+
'<div class="field"><label for="in-'+it.id+'-k">Link</label><input id="in-'+it.id+'-k" data-bind="in.link" data-iid="'+it.id+'" value="'+esc(it.link)+'"></div>'+
'<div class="field"><label for="in-'+it.id+'-n">Jegyzet</label><textarea id="in-'+it.id+'-n" rows="2" data-bind="in.note" data-iid="'+it.id+'">'+esc(it.note)+'</textarea></div>'+
'<div class="row">'+(s?'<span class="hint">A térképen: '+esc(stLabel(s))+'</span><button data-act="st-select" data-sid="'+s.id+'">Megnyitás</button>':'<button class="primary" data-act="ib-promote" data-iid="'+it.id+'">Megálló lesz belőle</button>')+'<button class="danger" data-act="ib-del" data-iid="'+it.id+'" data-confirm="Biztosan?">Törlés</button></div></div>'}).join('')+'</section>';
box.innerHTML=h;
}
function sideOpts(v){return SIDES.map(s=>'<option value="'+s[0]+'"'+(s[0]===v?' selected':'')+'>'+s[1]+'</option>').join('')}
function rangeField(t,tid,prop,label,val,min,max){const id='ic-'+tid+'-'+prop;return '<div class="field"><label for="'+id+'">'+label+'</label><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" value="'+val+'" data-imgprop="'+prop+'" data-t="'+t+'"></div>'}
function imgCtl(t,ref,label){
const tid=t.replace(/[^A-Za-z0-9]/g,'-');
let h='<div class="imgctl"><span class="lbl">'+esc(label)+'</span>';
if(!ref)return h+'<label class="btnlike"><input type="file" accept="image/*" class="sr" data-imgpick="'+t+'">'+ico('plus')+'Kép hozzáadása</label></div>';
const src=imgSrc(ref);
h+='<div class="row">'+(src?'<img class="imgthumb" src="'+esc(src)+'" alt="">':'<span class="imgthumb">Kép</span>')+'<label class="btnlike"><input type="file" accept="image/*" class="sr" data-imgpick="'+t+'">Csere</label><button class="danger" data-act="img-del" data-t="'+t+'" data-confirm="Biztosan?">Eltávolítás</button></div>';
h+='<div class="grid2">'+rangeField(t,tid,'fx','Vízszintes helyzet',Math.round(ref.fx*100),0,100)+rangeField(t,tid,'fy','Függőleges helyzet',Math.round(ref.fy*100),0,100)+'</div>'+rangeField(t,tid,'zoom','Nagyítás',Math.round(ref.zoom*100),100,300);
h+='<div class="field"><label for="ic-'+tid+'-cr">Fotó szerzője vagy forrása</label><input id="ic-'+tid+'-cr" data-imgprop="credit" data-t="'+t+'" value="'+esc(ref.credit)+'" placeholder="pl. saját fotó, Wikimedia Commons"></div>';
if(HOSTED&&ref.lid)h+='<p class="hint">Ez a kép még csak ezen a készüléken van, internettel automatikusan feltöltöm.</p>';
return h+'</div>';
}
function inspStation(){
const s=selStation();
if(!s)return '<section class="panel"><h2>Megálló</h2><p class="hint">Koppints egy megállóra a térképen a szerkesztéshez. Újat a vonal kártyáján vagy a térkép alatti gombbal adhatsz hozzá.</p></section>';
const m=membership(S.ed)[s.id]||[];
const others=editionIds();const pv=s.prev?s.prev.ed+'|'+s.prev.sid:'';let pvFound=false;
const prevOpts=others.map(id=>{const e=S.editions[id];if(!e||!e.stations.length)return '';return '<optgroup label="'+esc(edLabel(id))+'">'+e.stations.filter(x=>id!==S.ed.id||x.id!==s.id).map(x=>{const v=id+'|'+x.id;if(v===pv)pvFound=true;return '<option value="'+esc(v)+'"'+(v===pv?' selected':'')+'>'+esc(stLabel(x))+'</option>'}).join('')+'</optgroup>'}).join('');
return '<section class="panel" id="stPanel"><div class="phead"><h2>Megálló</h2><span class="coords" id="stCoords">x '+s.x+' · y '+s.y+'</span></div>'+
(WEBSITE?'<p class="hint" id="articleReads" role="status">Olvasottság betöltése…</p>':'')+
'<div class="draftbox'+(s.draft?' on':'')+'"><label class="chk"><input type="checkbox" id="st-draft" data-bind="st.draft" data-sid="'+s.id+'" data-rerender="1"'+(s.draft?' checked':'')+'> Félkész <span class="sub">(csak itt látszik, a képeken nem)</span></label>'+(s.draft?'<div class="field"><label for="st-draftnote">Mi hiányzik még?</label><input id="st-draftnote" data-bind="st.draftNote" data-sid="'+s.id+'" value="'+esc(s.draftNote)+'" placeholder="pl. forrást keresni, összefoglalót írni"></div>':'')+'</div>'+
'<div class="grid2"><div class="field"><label for="st-date">Dátum</label><input id="st-date" data-bind="st.date" data-sid="'+s.id+'" value="'+esc(s.date)+'" placeholder="Okt. 21."></div><div class="field"><label for="st-side">Felirat helye</label><select id="st-side" data-bind="st.side" data-sid="'+s.id+'" style="width:100%">'+sideOpts(s.side)+'</select></div></div>'+
'<div class="field"><label for="st-name">Név <span class="sub">(Enter: új sor a térképen)</span></label><textarea id="st-name" rows="2" data-bind="st.name" data-sid="'+s.id+'">'+esc(s.name)+'</textarea></div>'+
'<div class="field"><span class="lbl">Vonalak</span><div class="chips">'+S.ed.lines.map(l=>'<label class="chk"><input type="checkbox" id="st-ln-'+l.id+'" data-member="1" data-sid="'+s.id+'" data-lid="'+l.id+'"'+(m.includes(l.id)?' checked':'')+'><span class="mini" style="--c:'+l.color+';--t:'+textOn(l.color)+'" data-lcode-of="'+l.id+'">'+esc(l.code)+'</span><span data-lname-of="'+l.id+'">'+esc(l.name)+'</span></label>').join('')+'</div>'+(m.length?'':'<p class="hint">Pipálj be legalább egy vonalat, hogy a megálló a vonalra kerüljön.</p>')+'</div>'+
'<div class="field"><span class="lbl">Kanyar az előző megálló felől</span><div class="seg" role="group" aria-label="Kanyar">'+[['auto','Automatikus'],['straight','Előbb egyenes'],['diag','Előbb átlós']].map(o=>'<button data-act="bend" data-v="'+o[0]+'" aria-pressed="'+((s.bend||'auto')===o[0])+'">'+o[1]+'</button>').join('')+'</div></div>'+
'<div class="chips"><label class="chk"><input type="checkbox" id="st-br" data-bind="st.breaking" data-sid="'+s.id+'"'+(s.breaking?' checked':'')+'> Rendkívüli megálló</label><label class="chk"><input type="checkbox" id="st-star" data-bind="st.star" data-sid="'+s.id+'"'+(s.star?' checked':'')+'> Kiemelt hír (évtérképre)</label></div>'+
'<div class="field"><label for="st-prev">Az ügy előzménye</label><select id="st-prev" data-prev="1" data-sid="'+s.id+'" style="width:100%"><option value="">Nem folytatás</option>'+prevOpts+(s.prev&&!pvFound?'<option value="'+esc(pv)+'" selected>'+esc((s.prev.date?s.prev.date+' · ':'')+s.prev.name)+'</option>':'')+'</select></div>'+
'<div class="field"><label for="st-sum">Összefoglaló a vonal-diára</label><textarea id="st-sum" rows="3" data-bind="st.summary" data-sid="'+s.id+'">'+esc(s.summary)+'</textarea></div>'+
'<div class="field"><label for="st-src">Forrás</label><input id="st-src" data-bind="st.source" data-sid="'+s.id+'" value="'+esc(s.source)+'"></div>'+imgCtl('st:'+s.id,s.img,'Kép a vonal-diára')+
'<div class="field"><span class="lbl">Finom mozgatás</span><div class="row"><button class="iconbtn" data-act="nudge" data-dx="-10" data-dy="0" aria-label="Balra">'+ico('left')+'</button><button class="iconbtn" data-act="nudge" data-dx="0" data-dy="-10" aria-label="Fel">'+ico('up')+'</button><button class="iconbtn" data-act="nudge" data-dx="0" data-dy="10" aria-label="Le">'+ico('down')+'</button><button class="iconbtn" data-act="nudge" data-dx="10" data-dy="0" aria-label="Jobbra">'+ico('right')+'</button></div></div>'+
'<div class="row"><button data-act="st-desel">Kész</button><button class="danger" data-act="st-del" data-confirm="Biztosan törlöd?">Megálló törlése</button></div></section>';
}
function inspWp(){
const w=selWp();const l=w.l;
return '<section class="panel" id="stPanel"><div class="phead"><h2>Töréspont</h2><span class="coords" id="stCoords">x '+w.p.x+' · y '+w.p.y+'</span></div>'+
'<p class="hint">'+esc(l.code+' · '+l.name)+' vonal. A vonal megállás nélkül halad át ezen a ponton. Húzd oda, ahol a vonalnak keresztezni kell a többit. A képen csak a vonal látszik, a rombusz nem.</p>'+
'<div class="field"><span class="lbl">Finom mozgatás</span><div class="row"><button class="iconbtn" data-act="nudge" data-dx="-10" data-dy="0" aria-label="Balra">'+ico('left')+'</button><button class="iconbtn" data-act="nudge" data-dx="0" data-dy="-10" aria-label="Fel">'+ico('up')+'</button><button class="iconbtn" data-act="nudge" data-dx="0" data-dy="10" aria-label="Le">'+ico('down')+'</button><button class="iconbtn" data-act="nudge" data-dx="10" data-dy="0" aria-label="Jobbra">'+ico('right')+'</button></div></div>'+
'<div class="row"><button data-act="st-desel">Kész</button><button class="danger" data-act="wp-del" data-confirm="Biztosan?">Töréspont törlése</button></div></section>';
}
function lineCard(l){
const st=stMap(S.ed);
const stops=l.stops.map((sid,k)=>{const s=st[sid];const w=s?null:l.wps[sid];if(!s&&!w)return '';const head=s?'<button class="stopbtn" data-act="st-select" data-sid="'+sid+'" data-name-of="'+sid+'" aria-current="'+(S.stationId===sid)+'">'+esc(stLabel(s))+'</button>':'<button class="stopbtn wpbtn" data-act="wp-select" data-lid="'+l.id+'" data-wid="'+sid+'" aria-current="'+(!!S.wpSel&&S.wpSel.id===sid)+'">◇ Töréspont</button>';return '<li>'+(s&&s.draft?'<span class="draftdot" role="img" aria-label="Félkész" title="Félkész"></span>':'')+head+'<button class="iconbtn" data-act="stop-move" data-lid="'+l.id+'" data-k="'+k+'" data-dir="-1" aria-label="Előrébb a vonalon"'+(k===0?' disabled':'')+'>'+ico('up')+'</button><button class="iconbtn" data-act="stop-move" data-lid="'+l.id+'" data-k="'+k+'" data-dir="1" aria-label="Hátrébb a vonalon"'+(k===l.stops.length-1?' disabled':'')+'>'+ico('down')+'</button><button class="iconbtn" data-act="stop-remove" data-lid="'+l.id+'" data-k="'+k+'" aria-label="'+(s?'Levétel a vonalról':'Töréspont törlése')+'">'+ico('x')+'</button></li>'}).join('');
return '<div class="card"><div class="row"><span class="badge" data-lcode-of="'+l.id+'" style="--c:'+l.color+';--t:'+textOn(l.color)+'">'+esc(l.code)+'</span><div class="field grow"><label for="ln-'+l.id+'-name">Vonal neve</label><input id="ln-'+l.id+'-name" data-bind="ln.name" data-lid="'+l.id+'" value="'+esc(l.name)+'"></div><div class="field w-code"><label for="ln-'+l.id+'-code">Jel</label><input id="ln-'+l.id+'-code" data-bind="ln.code" data-lid="'+l.id+'" value="'+esc(l.code)+'" maxlength="3"></div></div>'+
'<div class="swatches" role="group" aria-label="Vonal színe">'+PALETTE.map(p=>'<button class="swatch" style="--c:'+p.v+'" data-act="line-color" data-lid="'+l.id+'" data-c="'+p.v+'" aria-label="'+p.n+'" aria-pressed="'+(p.v.toLowerCase()===l.color.toLowerCase())+'"></button>').join('')+'<label class="swatch custom" title="Saját szín"><input type="color" id="ln-'+l.id+'-color" data-bind="ln.color" data-lid="'+l.id+'" value="'+l.color+'" aria-label="Saját szín"></label></div>'+
'<label class="chk"><input type="checkbox" id="ln-'+l.id+'-dash" data-bind="ln.dashed" data-lid="'+l.id+'"'+(l.dashed?' checked':'')+'> Szaggatott vonal (pótlóbusz)</label>'+
(stops?'<ol class="stops" aria-label="Megállók sorrendben">'+stops+'</ol>':'<p class="hint">Még nincs megálló ezen a vonalon.</p>')+
'<div class="row"><button data-act="st-add" data-lid="'+l.id+'">'+ico('plus')+'Megálló a végére</button><button data-act="wp-add" data-lid="'+l.id+'">'+ico('plus')+'Töréspont</button><button class="danger" data-act="line-del" data-lid="'+l.id+'" data-confirm="Biztosan törlöd?">Vonal törlése</button></div></div>';
}
function fieldIn(id,bind,label,val,ph,extra){return '<div class="field"><label for="'+id+'">'+label+'</label><input id="'+id+'" data-bind="'+bind+'" value="'+esc(val)+'"'+(ph?' placeholder="'+esc(ph)+'"':'')+(extra||'')+'></div>'}
function fieldTa(id,bind,label,val,rows,extra){return '<div class="field"><label for="'+id+'">'+label+'</label><textarea id="'+id+'" rows="'+(rows||3)+'" data-bind="'+bind+'"'+(extra||'')+'>'+esc(val)+'</textarea></div>'}
function slideHead(sl){
const ed=S.ed;const i=ed.slides.indexOf(sl),n=ed.slides.length;
return '<section class="panel"><div class="phead"><div><p class="eyebrow">'+(i+1)+'. dia a '+n+'-ból</p><h2>'+esc(slideTitle(sl))+'</h2></div><div class="row"><button class="iconbtn" data-act="slide-move" data-dir="-1" aria-label="Dia előrébb"'+(i===0?' disabled':'')+'>'+ico('left')+'</button><button class="iconbtn" data-act="slide-move" data-dir="1" aria-label="Dia hátrébb"'+(i===n-1?' disabled':'')+'>'+ico('right')+'</button><button class="danger" data-act="slide-del" data-confirm="Biztosan törlöd?"'+(n<2?' disabled':'')+'>Dia törlése</button></div></div><p class="hint">Sorrend: húzd a bélyegképet a diák között, telefonon előbb tartsd lenyomva. Nagyítás: a térkép alatti gombokkal, két ujjal, vagy Ctrl + görgővel.</p><p class="hint" id="slideInfo" hidden></p><p class="warn" id="slideWarn" hidden></p></section>';
}
function inspCover(){
const ed=S.ed;const memb=membership(ed);const orph=ed.stations.filter(s=>!(memb[s.id]||[]).length);
let h=selWp()?inspWp():inspStation();
h+='<section class="panel"><div class="phead"><h2>Vonalak</h2><button data-act="line-add">'+ico('plus')+'Új vonal</button></div><p class="hint">Töréspont: a vonal megálló nélkül halad át rajta, így két megálló között is keresztezheti a többi vonalat, átszállás nélkül. Gépen a vonalra duplán kattintva is létrehozhatsz egyet.</p>'+ed.lines.map(lineCard).join('')+(ed.lines.length?'':'<p class="hint">Még nincs vonal. Adj hozzá egyet.</p>')+'</section>';
if(orph.length)h+='<section class="panel"><h2>Vonal nélküli megállók</h2><ul class="stops">'+orph.map(s=>'<li>'+(s.draft?'<span class="draftdot" role="img" aria-label="Félkész" title="Félkész"></span>':'')+'<button class="stopbtn" data-act="st-select" data-sid="'+s.id+'" data-name-of="'+s.id+'" aria-current="'+(S.stationId===s.id)+'">'+esc(stLabel(s))+'</button></li>').join('')+'</ul></section>';
h+='<details class="panel" data-key="head"'+(S.open.head?' open':'')+'><summary><h2>Fejléc, lábléc, megjelenés</h2></summary>'+
'<div class="field"><span class="lbl">Megjelenés</span><div class="seg" role="group" aria-label="Megjelenés"><button data-act="theme" data-v="day" aria-pressed="'+(ed.theme!=='night')+'">Nappali</button><button data-act="theme" data-v="night" aria-pressed="'+(ed.theme==='night')+'">Éjszakai járat</button></div></div>'+
fieldIn('f-eyebrow','ed.eyebrow','Felső sor',ed.eyebrow)+fieldIn('f-title','ed.title','Cím',ed.title)+fieldIn('f-badge','ed.badge','Címke jobbra fent (üresen eltűnik)',ed.badge)+fieldIn('f-sub','ed.subtitle','Alcím (üresen automatikus)',ed.subtitle,autoSubtitle(ed))+'<div class="grid2">'+fieldIn('f-fl','ed.footLeft','Lábléc balra',ed.footLeft)+fieldIn('f-fr','ed.footRight','Lábléc jobbra',ed.footRight)+'</div>'+fieldIn('f-handle','ed.handle','Fióknév a többi dia alján',ed.handle,'@fioknev')+fieldIn('f-web','ed.web','Weboldal a fióknév mellett (üresen eltűnik)',ed.web,'hirjarat.hu')+'</details>';
h+='<details class="panel" data-key="ai"'+(S.open.ai?' open':'')+'><summary><h2>AI-jelölés</h2></summary>'+
'<label class="chk"><input type="checkbox" id="ai-on" data-bind="ai.on" data-rerender="1"'+(ed.ai.on?' checked':'')+'> Jelzem, hogy a hírek gyűjtésében AI segített</label>'+
(ed.ai.on?fieldIn('ai-text','ai.text','Szöveg',ed.ai.text,AI_TEXT)+'<div class="field"><span class="lbl">Hol jelenjen meg?</span><div class="seg" role="group" aria-label="AI-jelölés helye">'+[['last','Az utolsó dián'],['all','Minden dián'],['caption','Csak a posztszövegben']].map(x=>'<button data-act="ai-where" data-v="'+x[0]+'" aria-pressed="'+(ed.ai.where===x[0])+'">'+x[1]+'</button>').join('')+'</div></div>'+(ed.ai.where!=='caption'?'<label class="chk"><input type="checkbox" id="ai-cap" data-bind="ai.caption"'+(ed.ai.caption?' checked':'')+'> Az Instagram-szöveg végére is</label>':'')+'<p class="hint">Apró, halvány sor a lábléc alatt. Az új hónapok is megöröklik ezt a beállítást.</p>':'<p class="hint">Egy apró, halvány sor a dia alján, ami nem tereli el a figyelmet a hírekről.</p>')+'</details>';
h+='<details class="panel" data-key="edition"'+(S.open.edition?' open':'')+'><summary><h2>Kiadás és mentések</h2></summary>'+
'<div class="row"><button class="primary" data-act="'+(WEBSITE?'site-open':'site-send')+'">'+(WEBSITE?'Közzététel az oldalon':'Küldés a weboldalra')+'</button><button data-act="backup">'+ico('dl')+'Biztonsági mentés</button>'+
(WEBSITE?'':'<label class="btnlike"><input type="file" accept="application/json,.json" class="sr" data-import="1">Mentés betöltése</label>')+'</div>'+
'<p class="hint">A mentésfájl tartalmazza a kiadásokat és a hozzájuk elérhető képeket.</p>'+
(WEBSITE?'<div class="row"><button class="danger" data-act="ed-del" data-confirm="Törlöd a munkapéldányt?">Munkapéldány törlése</button></div>':
'<p class="hint">'+(HOSTED?'A Claude Megosztás menüjében adhatsz szerkesztési jogot.':'Az adatok ezen a készüléken vannak.')+'</p>'+
'<p class="hint">'+esc(edLabel(ed.id))+' törlése nem vonható vissza.</p><div class="row"><button class="danger" data-act="ed-del" data-confirm="Végleg törlöd?">Kiadás törlése</button></div>')+'</details>';
return h;
}
function inspLine(sl){
const ed=S.ed;const l=lnMap(ed)[sl.lineId];const st=stMap(ed);
let h='<section class="panel"><div class="field"><label for="sl-line">Melyik vonal?</label><select id="sl-line" data-bind="sl.lineId" data-rerender="1" style="width:100%">'+(l?'':'<option value="" selected>Válassz vonalat</option>')+ed.lines.map(x=>'<option value="'+x.id+'"'+(x.id===sl.lineId?' selected':'')+'>'+esc(x.code+' · '+x.name)+'</option>').join('')+'</select></div>';
if(l)h+=l.stops.map(sid=>{const s=st[sid];if(!s)return '';return '<div class="card"><p class="cardtitle" data-name-of="'+sid+'">'+esc(stLabel(s))+'</p>'+(s.draft?'<p class="drafttag">Félkész'+(s.draftNote.trim()?': '+esc(s.draftNote.trim()):'')+'</p>':'')+fieldTa('ls-'+sid+'-sum','st.summary','Összefoglaló',s.summary,3,' data-sid="'+sid+'"')+fieldIn('ls-'+sid+'-src','st.source','Forrás',s.source,'',' data-sid="'+sid+'"')+imgCtl('st:'+sid,s.img,'Kép')+'</div>'}).join('');
return h+'<p class="hint">A megállók nevét, dátumát és sorrendjét a borítón szerkesztheted.</p></section>';
}
function inspTransfer(sl){
const ed=S.ed;const memb=membership(ed);const tr=ed.stations.filter(s=>(memb[s.id]||[]).length>1);
if(!tr.length)return '<section class="panel"><p class="hint">Még nincs átszálló megálló. Jelölj ki egy megállót a borítón, és pipálj be hozzá két vonalat.</p></section>';
const s=stMap(ed)[sl.stationId];const ok=s&&(memb[s.id]||[]).length>1;
let h='<section class="panel"><div class="field"><label for="sl-st">Melyik átszálló megálló?</label><select id="sl-st" data-bind="sl.stationId" data-rerender="1" style="width:100%">'+(ok?'':'<option value="" selected>Válassz megállót</option>')+tr.map(x=>'<option value="'+x.id+'"'+(x.id===sl.stationId?' selected':'')+'>'+esc(stLabel(x))+'</option>').join('')+'</select></div>';
if(ok){const lm=lnMap(ed);const m=memb[s.id];let a=lm[m[0]],b=lm[m[1]];if(sl.swap){const t=a;a=b;b=t}
h+='<div class="row"><button data-act="transfer-swap">Vonalak felcserélése</button></div>'+fieldTa('tr-a','sl.textA',Art(a.name)+' '+esc((a.name||'').toLowerCase())+' felől',sl.textA,3)+fieldTa('tr-b','sl.textB',Art(b.name)+' '+esc((b.name||'').toLowerCase())+' felől',sl.textB,3)+fieldIn('tr-src','sl.sources','Források',sl.sources)+imgCtl('sl:'+sl.id,sl.img,'Kép az átszálló körében')}
return h+'</section>';
}
function inspNext(sl){
let h='<section class="panel">'+fieldIn('nx-title','sl.title','Cím',sl.title)+fieldIn('nx-sub','sl.subtitle','Alcím',sl.subtitle)+'<div class="grid2">'+fieldIn('nx-term','sl.terminus','Végállomás felirata',sl.terminus,'Nov. 30.')+fieldIn('nx-fr','sl.footRight','Lábléc jobbra',sl.footRight)+'</div></section>';
h+='<section class="panel"><h2>Felhívások</h2><p class="hint">Az üresen hagyott pont nem jelenik meg.</p>'+sl.items.map((it,i)=>'<div class="card"><div class="field"><label for="it-'+i+'-t">'+(i+1)+'. pont címe</label><input id="it-'+i+'-t" data-bind="it.title" data-i="'+i+'" value="'+esc(it.title)+'"></div><div class="field"><label for="it-'+i+'-x">Szöveg</label><textarea id="it-'+i+'-x" rows="2" data-bind="it.text" data-i="'+i+'">'+esc(it.text)+'</textarea></div></div>').join('')+'</section>';
return h;
}
function inspPhoto(sl){
const ed=S.ed;const st=stMap(ed)[sl.stationId];
return '<section class="panel">'+imgCtl('sl:'+sl.id,sl.img,'Fotó')+
'<div class="field"><label for="ph-st">Melyik megállóhoz tartozik?</label><select id="ph-st" data-bind="sl.stationId" data-rerender="1" style="width:100%"><option value=""'+(st?'':' selected')+'>Egyikhez sem</option>'+ed.stations.map(s=>'<option value="'+s.id+'"'+(s.id===sl.stationId?' selected':'')+'>'+esc(stLabel(s))+'</option>').join('')+'</select></div>'+
fieldIn('ph-title','sl.title','Cím (üresen a megálló neve)',sl.title,st?stName(st):'')+fieldTa('ph-cap','sl.caption','Képaláírás',sl.caption,3)+'<p class="hint">A dátum és a vonal színe a kiválasztott megállóból jön.</p></section>';
}
function inspYear(sl){
const ed=S.ed;const d=yearData(ed);
return '<section class="panel">'+fieldIn('yr-title','sl.title','Cím',sl.title,(ed.year||'')+' vonalai')+
'<p class="hint">Minden hónapból a „Kiemelt hír” jelölésű megálló kerül ide; ha nincs ilyen, az első átszállás vagy az első megálló.</p>'+
'<ul class="stops">'+d.map(x=>'<li><span class="hint" style="min-width:96px">'+MONTHS[x.m]+'</span><span>'+(x.s?esc(stName(x.s)):'<span class="hint">nincs kiadás vagy megálló</span>')+'</span></li>').join('')+'</ul></section>';
}
function inspBreaking(){
const b=curBreaking();const ed=S.ed;
if(!b)return '<section class="panel"><h2>Rendkívüli sztori</h2><p class="hint">Gyors 9:16-os sztori a havi térkép stílusában. A hónap végén egy gombnyomással megállót csinálhatsz belőle a térképen.</p><div class="row"><button class="primary" data-act="br-add">'+ico('plus')+'Új rendkívüli hír</button></div></section>';
const linked=b.stationId&&stMap(ed)[b.stationId];
let h='<section class="panel"><div class="phead"><h2>Rendkívüli sztori</h2><button class="danger" data-act="br-del" data-confirm="Biztosan törlöd?">Törlés</button></div><p class="hint" id="slideInfo" hidden></p><p class="warn" id="slideWarn" hidden></p>'+
'<div class="field"><label for="br-line">Érintett vonal</label><select id="br-line" data-bind="br.lineId" style="width:100%"><option value=""'+(b.lineId?'':' selected')+'>Pótlóbusz (egyik vonal sem)</option>'+ed.lines.map(l=>'<option value="'+l.id+'"'+(l.id===b.lineId?' selected':'')+'>'+esc(l.code+' · '+l.name)+'</option>').join('')+'</select></div>'+
'<div class="grid2">'+fieldIn('br-date','br.date','Dátum',b.date,'Okt. 21.')+fieldIn('br-time','br.time','Időpont',b.time,'14:32')+'</div>'+
fieldTa('br-headline','br.headline','Címsor',b.headline,2)+fieldTa('br-what','br.what','Mi történt',b.what,3)+fieldTa('br-unknown','br.unknown','Amit még nem tudunk',b.unknown,2)+
'<div class="field"><label for="br-upd">Frissítve (időpont)</label><div class="row"><input id="br-upd" data-bind="br.updated" value="'+esc(b.updated)+'" placeholder="15:10" style="flex:1 1 120px;width:auto"><button data-act="br-now">Most</button></div></div>'+
fieldIn('br-src','br.source','Forrás',b.source)+imgCtl('br:'+b.id,b.img,'Fotó a sztorira')+
'<p class="hint">Ha változik a helyzet, írd át a frissítés idejét, töltsd le újra, és tedd be új diaként ugyanabba a sztoriba.</p></section>';
h+='<section class="panel"><h2>A havi térképre</h2>'+(linked?'<p class="hint">Már fent van a térképen: '+esc(stLabel(linked))+'</p><div class="row"><button data-act="st-select" data-sid="'+linked.id+'">Megnyitás a térképen</button></div>':fieldIn('br-map','br.mapName','Rövid név a térképre',b.mapName,'pl. Árvíz Győrben')+'<div class="row"><button class="primary" data-act="br-map">Felrakás a havi térképre</button></div><p class="hint">Rendkívüli megállóként kerül az érintett vonal végére, szaggatott gyűrűvel.</p>')+'</section>';
return h;
}
function inspInbox(){
const ed=S.ed;const done=ed.inbox.filter(x=>x.stationId).length;
return '<section class="panel"><h2>Így használd</h2><p class="hint">Hónap közben: amikor olvasol egy fontos hírt, írd fel ide egy rövid címmel. A téma és a link ráér később is.</p><p class="hint">A hónap végén: a „Megálló lesz belőle” gombbal felkerül a borítón a vonal végére. Onnan húzd a helyére.</p><p class="hint">'+ed.inbox.length+' felírt hír, ebből '+done+' már a térképen van.</p></section>';
}
function inspPublish(){
const ed=S.ed;const cap=ed.caption||genCaption(ed);
let h=siteHtml()+'<section class="panel" id="checkPanel"><div class="phead"><h2>Közzététel előtti ellenőrzés</h2><button data-act="check-run">Újraellenőrzés</button></div><div id="checkBox">'+checkHtml()+'</div></section>';
h+='<section class="panel"><h2>Beharangozó sztori</h2><p class="hint">9:16-os sztori a borítóval, ami a friss posztra hívja fel a figyelmet. Üresen hagyva automatikus szöveget kap.</p>'+fieldIn('pr-title','pr.title','Cím',ed.promo.title,promoDefaultTitle(ed))+fieldIn('pr-cta','pr.cta','Felhívás',ed.promo.cta,PROMO_CTA)+'<div class="row"><button data-act="pubview" data-v="promo">Előnézet</button></div></section>';
h+='<section class="panel"><div class="phead"><h2>Instagram-szöveg</h2><span class="hint" id="capCount">'+cap.length+' / 2200 karakter</span></div><textarea id="pub-cap" class="copyarea" rows="10" data-bind="ed.caption">'+esc(cap)+'</textarea><div class="row"><button class="primary" data-act="copy" data-src="pub-cap">'+ico('copy')+'Másolás</button><button data-act="cap-auto">Automatikus szöveg</button></div><p class="hint">A szöveg a térkép alapján készül, és magától frissül, amíg át nem írod. Az „Automatikus szöveg” gomb visszaállítja.</p></section>';
h+='<section class="panel"><h2>Képleírások (alt szöveg)</h2><p class="hint">A látássérült követőknek. Instagramon a poszt speciális beállításainál adhatod meg diánként.</p>'+ed.slides.map((sl,i)=>'<div class="field"><label for="alt-'+i+'">'+(i+1)+'. dia · '+esc(shortTitle(sl))+'</label><textarea id="alt-'+i+'" rows="3" readonly class="copyarea" style="min-height:0">'+esc(altFor(ed,sl,i))+'</textarea><div class="row"><button data-act="copy" data-src="alt-'+i+'">'+ico('copy')+'Másolás</button></div></div>').join('')+'</section>';
return h;
}
function inspHtml(){
if(!S.ed)return '';
if(S.tab==='breaking')return inspBreaking();
if(S.tab==='inbox')return inspInbox();
if(S.tab==='publish')return inspPublish();
const sl=curSlide();if(!sl)return '';
const head=slideHead(sl);
if(sl.type==='cover')return head+inspCover();
if(sl.type==='line')return head+inspLine(sl);
if(sl.type==='transfer')return head+inspTransfer(sl);
if(sl.type==='photo')return head+inspPhoto(sl);
if(sl.type==='year')return head+inspYear(sl);
return head+inspNext(sl);
}
function renderInspector(){
const box=$('#insp');const a=document.activeElement;const fid=a&&box.contains(a)?a.id:null;let ss=null,se=null;
if(fid&&a&&'selectionStart' in a){try{ss=a.selectionStart;se=a.selectionEnd}catch(e){}}
box.innerHTML=inspHtml();
const reads=box.querySelector('#articleReads');
if(reads)showArticleReads(S.ed.id,S.stationId,reads);
const predecessor=box.querySelector('#st-prev');
if(WEBSITE&&predecessor&&window.HJNewsEditor)window.HJNewsEditor.catalog().then(news=>{
  if(!predecessor.isConnected)return;
  const selected=predecessor.value;
  const group=document.createElement('optgroup');group.label='Önálló hírek';
  const fallback=Array.from(predecessor.options).find(option=>option.value===selected&&option.parentElement===predecessor&&option.value);
  for(const entry of news.filter(item=>item.individual).sort((a,b)=>b.edition.localeCompare(a.edition)||a.title.localeCompare(b.title,'hu'))){
    const value=entry.edition+'|'+entry.station;
    if(fallback?.value===value)fallback.remove();
    const option=new Option(entry.edition+' · '+entry.title,value);
    option.dataset.title=entry.title;option.dataset.date=entry.date;
    group.append(option);
  }
  if(group.childElementCount)predecessor.append(group);
  predecessor.value=selected;
}).catch(()=>{});
if(fid){const n=document.getElementById(fid);if(n){n.focus({preventScroll:true});if(ss!=null){try{n.setSelectionRange(ss,se)}catch(e){}}}}
}
function renderAll(){
const ready=S.mode==='ready'&&!!S.ed;
$('#loading').hidden=S.mode!=='loading';$('#empty').hidden=S.mode!=='empty';$('#workWrap').hidden=!ready;
renderTop();renderTopPanel();
if(!ready){stopReel();return}
ensureIds();S.issues=runChecks(S.ed);S.checkedAt=Date.now();if(!S.base[S.curId])S.base[S.curId]=JSON.stringify(S.ed);
renderEditbar();renderTabs();renderStrip();
const story=S.tab==='breaking'||S.tab==='publish';
$('#stage').classList.toggle('story',story);$('#stage').hidden=S.tab==='inbox';$('#inboxBox').hidden=S.tab!=='inbox';
$('#stagecol').classList.toggle('sticky',S.tab!=='inbox');
if(S.tab==='publish'&&S.pubView!=='promo'){if(!reelRaf&&!S.recording&&!REDUCED&&S.autoReel)playReel()}else stopReel();
renderTools();renderExport();renderInbox();renderInspector();
scheduleDraw(true);
}

function applyBind(el){
const ed=S.ed;if(!ed)return;const p=el.dataset.bind.split('.');const scope=p[0],key=p[1];
const v=el.type==='checkbox'?el.checked:el.value;
pushUndo(el.type==='checkbox'||el.tagName==='SELECT');
if(scope==='ed'){ed[key]=v;if(key==='caption'){const c=$('#capCount');if(c)c.textContent=(v||genCaption(ed)).length+' / 2200 karakter'}}
else if(scope==='st'){const s=stMap(ed)[el.dataset.sid];if(!s)return;s[key]=v;if(key==='name'||key==='date')document.querySelectorAll('[data-name-of="'+s.id+'"]').forEach(n=>{n.textContent=stLabel(s)})}
else if(scope==='ln'){const l=lnMap(ed)[el.dataset.lid];if(!l)return;l[key]=v;if(key==='name')document.querySelectorAll('[data-lname-of="'+l.id+'"]').forEach(n=>{n.textContent=l.name});if(key==='code')document.querySelectorAll('[data-lcode-of="'+l.id+'"]').forEach(n=>{n.textContent=l.code});if(key==='color')document.querySelectorAll('[data-lcode-of="'+l.id+'"]').forEach(n=>{n.style.setProperty('--c',l.color);n.style.setProperty('--t',textOn(l.color))})}
else if(scope==='sl'){const sl=curSlide();if(sl)sl[key]=v}
else if(scope==='it'){const sl=curSlide();const i=+el.dataset.i;if(sl&&sl.items&&sl.items[i])sl.items[i][key]=v}
else if(scope==='br'){const b=curBreaking();if(b)b[key]=v;if(b&&(key==='time'||key==='date')){const t=document.querySelector('[data-act="br-select"][data-id="'+b.id+'"] .tl');if(t)t.textContent=b.time||b.date||'Hír'}}
else if(scope==='ai'){ed.ai[key]=v}
else if(scope==='pr'){ed.promo[key]=v;if(S.pubView!=='promo'){S.pubView='promo';stopReel();renderTools();renderExport()}}
else if(scope==='in'){const it=ed.inbox.find(x=>x.id===el.dataset.iid);if(it)it[key]=v}
touch();
if(el.dataset.rerender)renderAll();
}

const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u8){let c=0xFFFFFFFF;for(let i=0;i<u8.length;i++)c=CRC[(c^u8[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
async function makeZip(files){
const enc=new TextEncoder();const parts=[],central=[];let off=0;
const d=new Date();const dt=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1))&0xFFFF;const dd=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xFFFF;
for(const f of files){
const data=new Uint8Array(await f.blob.arrayBuffer());const name=enc.encode(f.name);const crc=crc32(data);
const lh=new DataView(new ArrayBuffer(30));lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(8,0,true);lh.setUint16(10,dt,true);lh.setUint16(12,dd,true);lh.setUint32(14,crc,true);lh.setUint32(18,data.length,true);lh.setUint32(22,data.length,true);lh.setUint16(26,name.length,true);lh.setUint16(28,0,true);
parts.push(lh.buffer,name,data);
const ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(10,0,true);ch.setUint16(12,dt,true);ch.setUint16(14,dd,true);ch.setUint32(16,crc,true);ch.setUint32(20,data.length,true);ch.setUint32(24,data.length,true);ch.setUint16(28,name.length,true);ch.setUint16(30,0,true);ch.setUint16(32,0,true);ch.setUint16(34,0,true);ch.setUint16(36,0,true);ch.setUint32(38,0,true);ch.setUint32(42,off,true);
central.push(ch.buffer,name);off+=30+name.length+data.length;
}
let cs=0;central.forEach(c=>{cs+=c.byteLength});
const end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,cs,true);end.setUint32(16,off,true);
return new Blob([...parts,...central,end.buffer],{type:'application/zip'});
}
function toBlob(cv){return new Promise((res,rej)=>cv.toBlob(b=>b?res(b):rej(new Error('blob')),'image/png'))}
async function slidePNG(i){await fontsReady();const ed=S.ed;const sl=ed.slides[i];await imagesReady(slideImgRefs(ed,sl));const sc=capScale(W,H,S.scale);const cv=document.createElement('canvas');cv.width=Math.round(W*sc);cv.height=Math.round(H*sc);const ctx=cv.getContext('2d');ctx.setTransform(sc,0,0,sc,0,0);drawSlide(ctx,ed,sl,i,ed.slides.length,{});return toBlob(cv)}
function slideName(i){const ed=S.ed;const sl=ed.slides[i];let t='kovetkezo-jarat';if(sl.type==='cover')t='borito';if(sl.type==='line')t='vonal-'+slug((lnMap(ed)[sl.lineId]||{}).name);if(sl.type==='transfer')t='atszallas-'+slug(((stMap(ed)[sl.stationId]||{}).name||'').replace(/\n/g,' '));if(sl.type==='photo')t='foto-'+slug(sl.title||((stMap(ed)[sl.stationId]||{}).name||'').replace(/\n/g,' '));if(sl.type==='year')t='evterkep';return ('hirjarat-'+ed.id+'-'+pad(i+1)+'-'+t).replace(/-+$/,'')+'.png'}
let dlP=null;
function downloads(){if(!dlP)dlP=HOSTED?useCap('downloads'):Promise.resolve(null);return dlP}
function directDownload(name,blob){try{const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);return true}catch(e){return false}}
function showOverlay(items){
const box=$('#ovImgs');box.querySelectorAll('img,video').forEach(im=>{try{URL.revokeObjectURL(im.src)}catch(e){}});
$('#ovText').textContent='A letöltés ebben a nézetben nem érhető el. Mentsd innen: telefonon tartsd lenyomva, gépen jobb klikk, majd mentés.';
box.innerHTML='';items.forEach(it=>{const f=document.createElement('figure');const el=document.createElement(it.kind==='video'?'video':'img');if(it.kind==='video'){el.controls=true;el.playsInline=true}else el.alt=it.name;el.src=URL.createObjectURL(it.blob);const c=document.createElement('figcaption');c.textContent=it.name;f.appendChild(el);f.appendChild(c);box.appendChild(f)});
$('#overlay').hidden=false;
}
function closeOverlay(){const box=$('#ovImgs');box.querySelectorAll('img,video').forEach(im=>{try{URL.revokeObjectURL(im.src)}catch(e){}});box.innerHTML='';$('#overlay').hidden=true}
async function offer(name,blob,kind){
const dl=await downloads();
if(!dl){if(!HOSTED&&directDownload(name,blob)){toast('Letöltve: '+name);return 'saved'}if(kind==='image'||kind==='video'){showOverlay([{name,blob,kind}]);return 'overlay'}toast('A letöltés itt nem érhető el.');return 'nodl'}
try{await dl.save({filename:name,data:blob});toast('Mentve: '+name);return 'saved'}
catch(e){const c=e&&e.code;
if(c==='declined'){toast('A mentést megszakítottad.');return 'declined'}
if(c==='rate_limited'){toast('Már nyitva van egy mentési ablak. Zárd be, és próbáld újra.');return 'busy'}
if(c==='extension_not_enabled'||c==='rejected_extension')return 'ext';
if(c==='too_large'){toast('Túl nagy a fájl. Válassz kisebb felbontást.');return 'big'}
if(kind==='image'||kind==='video'){showOverlay([{name,blob,kind}]);return 'overlay'}toast('Nem sikerült menteni.');return 'nodl'}
}
async function busyRun(fn){if(S.busy)return;S.busy=true;renderExport();try{await fn()}catch(e){toast('Nem sikerült elkészíteni a fájlt. Próbáld újra.')}finally{S.busy=false;renderExport()}}
function exportOne(){busyRun(async()=>{const i=S.ed.slides.indexOf(curSlide());await offer(slideName(i),await slidePNG(i),'image')})}
function exportAll(){busyRun(async()=>{
const ed=S.ed;const items=[];for(let i=0;i<ed.slides.length;i++)items.push({name:slideName(i),blob:await slidePNG(i),kind:'image'});
const dl=await downloads();if(!dl&&HOSTED){showOverlay(items);return}
const r=await offer('hirjarat-'+ed.id+'.zip',await makeZip(items),'zip');
if(r==='ext'||r==='nodl'){for(const it of items){const r2=await offer(it.name,it.blob,'image');if(r2!=='saved')break}}
})}
function exportStory(){busyRun(async()=>{await fontsReady();const b=curBreaking();if(!b)return;await imagesReady([b.img]);const sc=capScale(SW,SH,S.scale);const cv=document.createElement('canvas');cv.width=Math.round(SW*sc);cv.height=Math.round(SH*sc);const ctx=cv.getContext('2d');ctx.setTransform(sc,0,0,sc,0,0);drawBreaking(ctx,S.ed,b,{});await offer('rendkivuli-'+S.ed.id+'-'+slug(b.date)+'-'+slug(b.time)+'.png',await toBlob(cv),'image')})}
function blobToDataURL(b){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(b)})}
function dataURLToBlob(u){const i=u.indexOf(',');const head=u.slice(5,i);const type=head.split(';')[0]||'application/octet-stream';const bin=atob(u.slice(i+1));const arr=new Uint8Array(bin.length);for(let k=0;k<bin.length;k++)arr[k]=bin.charCodeAt(k);return new Blob([arr],{type})}
function exportBackup(){busyRun(async()=>{
if(saveTimer)await saveNow();
const eds=clone(S.editions);const images={};
for(const e of Object.values(eds)){for(const r of allImgRefs(e)){const k=imgKey(r);if(images[k])continue;let blob=null;if(r.lid)blob=await idbGet('img:'+r.lid);else if(r.id){const path=remoteImage(r.id);if(path){try{const res=await fetch(path);if(res.ok)blob=await res.blob()}catch(e2){}}}if(blob)images[k]=await blobToDataURL(blob)}}
const data={app:'hirjarat',v:1,exportedAt:new Date().toISOString(),editions:eds,images};
await offer('hirjarat-mentes-'+new Date().toISOString().slice(0,10)+'.json',new Blob([JSON.stringify(data)],{type:'application/json'}),'file');
})}
async function readBackup(file){
if(!file)return;
try{const d=JSON.parse(await file.text());if(!d||!['hirjarat','hirterkep'].includes(d.app)||!d.editions||typeof d.editions!=='object')throw new Error('x');S.importData=d;renderTopPanel();window.scrollTo(0,0)}
catch(e){toast('Ez nem a Hírjárat-szerkesztő mentése.')}
}
async function applyImport(){
const d=S.importData;if(!d)return;S.importData=null;renderTopPanel();toast('Betöltés…');
if(WEBSITE&&saveTimer)await saveNow();
const map={};
let imageErrors=0;
for(const k of Object.keys(d.images||{})){
  try{
    const raw=dataURLToBlob(d.images[k]);
    const blob=WEBSITE&&(raw.type!=='image/jpeg'||raw.size>MAX_SITE_IMAGE)?(await prepImage(raw)).blob:raw;
    const lid=uid('img');if(await idbPut('img:'+lid,blob))map[k]=lid;else imageErrors++;
  }catch(e){imageErrors++}
}
let n=0;
const imported=[];
Object.keys(d.editions).forEach(id=>{if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(id))return;let e;try{e=normalize(d.editions[id],id)}catch(x){return}allImgRefs(e).forEach(r=>{const k=imgKey(r);if(map[k]){r.lid=map[k];r.id=''}else if(WEBSITE&&r.lid){r.lid='';imageErrors++}});e.updatedAt=new Date().toISOString();S.editions[id]=e;if(WEBSITE){stageWebsiteEdition(e);imported.push(id)}else if(S.store==='db')S.pending.add(id);n++});
if(imported.length){S.curId=imported.sort().at(-1);S.slideId=null;S.stationId=null;S.breakingId=null}
cacheSave();pickCurrent();S.mode=S.ed?'ready':S.mode;S.undo=[];S.redo=[];renderAll();
if(WEBSITE){setStatus('saving');syncWebsite()}else if(S.store==='db')flushPending();else setStatus('local');
toast(n+' hónap betöltve.'+(imageErrors?' '+imageErrors+' kép nem volt elérhető a mentésből.':''));
}

// Küldés a weboldalra: a hónap térképét (képek nélkül) tömörítve egy hirjarat.hu-linkbe teszi,
// a weboldal szerkesztője onnan veszi át, és ott egy gombbal közzéteheted.
const SITE_EDITOR='https://hirjarat.hu/atvetel.html';
async function siteLink(ed){
const e=clone(ed);
const out={id:e.id,year:e.year,month:e.month,eyebrow:e.eyebrow,title:e.title,badge:e.badge,subtitle:e.subtitle,handle:e.handle,theme:e.theme,
lines:e.lines.map(l=>({id:l.id,code:l.code,name:l.name,color:l.color,dashed:l.dashed,stops:l.stops,wps:l.wps})),
stations:e.stations.map(x=>({id:x.id,date:x.date,name:x.name,x:x.x,y:x.y,side:x.side,bend:x.bend,breaking:x.breaking,star:x.star,draft:x.draft,summary:x.summary,source:x.source}))};
const json=JSON.stringify({app:'hirjarat',v:1,editions:{[e.id]:out}});
const buf=new Uint8Array(await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
let bin='';for(let i=0;i<buf.length;i+=8192)bin+=String.fromCharCode.apply(null,buf.subarray(i,i+8192));
return SITE_EDITOR+'#kuldes=1.'+btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
async function sendToSite(){
if(!S.ed)return;
if(typeof CompressionStream==='undefined'){toast('Ez a böngésző túl régi ehhez. Próbáld friss Chrome-ban vagy Safariban.');return}
let w=null;try{w=window.open('about:blank','_blank')}catch(e){}
if(saveTimer)await saveNow();
let url;try{url=await siteLink(S.ed)}catch(e){if(w){try{w.close()}catch(_){}}toast('Nem sikerült elkészíteni a linket.');return}
S.siteLink=url;
if(w){try{w.opener=null;w.location.href=url}catch(e){try{w.close()}catch(_){}w=null}}
if(w)toast('Megnyitottam a weboldal szerkesztőjét. Ott egy gombbal közzéteheted.');
else toast('Nem tudtam új lapot nyitni. Használd a lenti Megnyitás vagy Link másolása gombot.');
renderInspector();
}
function websiteActions(){
const ed=S.ed;
return '<p class="hint">'+(published.has(ed.id)?'A hónap látható az oldalon. A közzététel frissíti az élő térképet.':'A kiadás munkapéldány. Közzététel után jelenik meg az oldalon.')+'</p>'+
(websiteConflicts.has(ed.id)?'<p class="warn">Ezt a hónapot máshol is módosították. A helyi változatot biztonsági mentésként letöltheted.</p><div class="row"><button data-act="backup">Biztonsági mentés</button><button data-act="site-reload">Szerverváltozat betöltése</button></div>':
'<div class="row"><button class="primary" data-act="site-publish" data-confirm="Közzéteszed a térképet?"'+(websitePublishing?' disabled':'')+'>'+(published.has(ed.id)?'Élő térkép frissítése':'Közzététel')+'</button>'+
(published.has(ed.id)?'<a class="btnlike" href="/?ho='+encodeURIComponent(ed.id)+'" target="_blank" rel="noopener">Élő térkép megnyitása</a>':'')+'</div>');
}
async function publishWebsite(){
if(!WEBSITE||!S.ed||websitePublishing)return;
const id=S.ed.id;
websitePublishing=true;renderInspector();
try{
  if(saveTimer||!versions[id])await saveNow();
  else await syncWebsite();
  if(S.ed?.id!==id||saveTimer||S.pending.has(id)||!versions[id])throw new Error(S.websiteError||'Várd meg a módosítások mentését, majd próbáld újra.');
  await window.HJ.api(EDITOR_API+'/'+id+'/publish',{method:'POST',body:{revision:versions[id]}});
  published.add(id);cacheSave();toast('A térkép megjelent a weboldalon.');
}catch(error){if(error.status===409)websiteConflicts.add(id);toast(error.message)}
finally{websitePublishing=false;renderInspector()}
}
function siteHtml(){
if(WEBSITE)return '<section class="panel"><h2>Weboldal</h2><div id="website-actions">'+websiteActions()+'</div></section>';
const ne=(S.issues||[]).filter(x=>x.lvl==='err'&&x.grp==='c').length;
return '<section class="panel"><h2>A weboldalra</h2><p class="hint">A '+esc(edLabel(S.ed.id))+' térképe a megállókkal, összefoglalókkal és forrásokkal átkerül a hirjarat.hu-ra. Ott még egy gombnyomás a közzététel. A félkész megállók az oldalon nem látszanak, a képek nem kerülnek át.</p>'+
(ne?'<p class="warn">Előtte érdemes kijavítani: '+ne+' hiba a carouselben.</p>':'')+
'<div class="row"><button class="primary" data-act="site-send">Küldés a weboldalra</button></div>'+
(S.siteLink?'<p class="hint">Ha nem nyílt meg új lap, nyisd meg innen, vagy másold ki a linket, és a weboldal szerkesztőjében a „Link beillesztése” gombbal add meg.</p><textarea id="site-link" class="copyarea" rows="2" readonly style="min-height:0">'+esc(S.siteLink)+'</textarea><div class="row"><a class="btnlike" href="'+esc(S.siteLink)+'" target="_blank" rel="noopener">Megnyitás</a><button data-act="copy" data-src="site-link">'+ico('copy')+'Link másolása</button></div>':'')+
'</section>';
}

function act(a,el){
const d=el.dataset;const ed=S.ed;
switch(a){
case 'tab':S.tab=d.v;S.addOpen=false;renderAll();break;
case 'slide-select':S.slideId=d.id;S.addOpen=false;renderAll();break;
case 'add-open':S.addOpen=!S.addOpen;renderStrip();break;
case 'slide-add':addSlide(d.type);break;
case 'slide-move':moveSlide(+d.dir);break;
case 'slide-del':delSlide();break;
case 'st-select':selectStation(d.sid);break;
case 'st-desel':S.stationId=null;S.wpSel=null;renderInspector();scheduleDraw();break;
case 'wp-add':addWaypoint(d.lid);break;
case 'wp-select':S.wpSel={lid:d.lid,id:d.wid};S.stationId=null;S.tab='carousel';if(!coverActive())S.slideId=coverSlideId();renderAll();break;
case 'wp-del':delWaypoint();break;
case 'st-add':addStation(d.lid||null);break;
case 'monthly-news':importMonthlyNews();break;
case 'st-del':delStation(S.stationId);break;
case 'nudge':nudge(+d.dx,+d.dy);break;
case 'bend':{const s=selStation();if(s){pushUndo(true);s.bend=d.v;touch();renderInspector()}break}
case 'stop-move':{const l=lnMap(ed)[d.lid];const k=+d.k,j=k+(+d.dir);if(l&&j>=0&&j<l.stops.length){pushUndo(true);const t=l.stops[k];l.stops[k]=l.stops[j];l.stops[j]=t;touch();renderInspector()}break}
case 'stop-remove':{const l=lnMap(ed)[d.lid];if(l){pushUndo(true);const id=l.stops[+d.k];rememberIdx(l,id);l.stops.splice(+d.k,1);if(l.wps[id]){delete l.wps[id];if(S.wpSel&&S.wpSel.id===id)S.wpSel=null}touch();renderAll()}break}
case 'line-add':addLine();break;
case 'line-del':delLine(d.lid);break;
case 'line-color':{const l=lnMap(ed)[d.lid];if(l){pushUndo(true);l.color=d.c;touch();renderInspector()}break}
case 'theme':pushUndo(true);ed.theme=d.v==='night'?'night':'day';touch();renderInspector();break;
case 'grid':S.grid=!S.grid;prefSave();renderTools();scheduleDraw();break;
case 'drag':S.drag=!S.drag;prefSave();renderTools();break;
case 'collide':S.collide=!S.collide;prefSave();renderTools();scheduleDraw();break;
case 'arrange':{pushUndo(true);const n=autoArrange(ed);if(n){touch();renderInspector();toast(n+' felirat új helyre került.')}else{S.undo.pop();updUndo();toast('Nem találtam jobb elrendezést. Húzd arrébb a zsúfolt megállókat.')}break}
case 'zoom':{const v=curView();if(d.v==='reset'){v.z=1;v.x=0;v.y=0;updZoomUI();applyTouch();scheduleDraw()}else stepZoom(d.v==='in'?1:-1);break}
case 'scale':S.scale=+d.v;prefSave();renderExport();break;
case 'export-one':exportOne();break;
case 'export-all':exportAll();break;
case 'export-story':exportStory();break;
case 'reel-rec':recordReel();break;
case 'reel-toggle':if(reelRaf){stopReel();S.autoReel=false;renderTools();scheduleDraw()}else{S.autoReel=true;playReel();renderTools()}break;
case 'copy':{const t=document.getElementById(d.src);if(!t)break;const fb=()=>{t.focus();t.select();toast('Jelöld ki és másold ki kézzel.')};try{navigator.clipboard.writeText(t.value).then(()=>toast('Kimásolva.'),fb)}catch(e){fb()}break}
case 'cap-auto':pushUndo(true);ed.caption='';touch();renderInspector();break;
case 'check-run':S.issues=runChecks(S.ed);S.checkedAt=Date.now();{const cb=$('#checkBox');if(cb)cb.innerHTML=checkHtml()}renderTabs();toast(S.issues.length?'Ellenőrizve: '+errCount()+' hiba, '+(S.issues.length-errCount())+' figyelmeztetés.':'Minden rendben, mehet a poszt.');break;
case 'check-go':goIssue((S.issues[+d.i]||{}).go);break;
case 'goto-check':S.tab='publish';S.addOpen=false;renderAll();setTimeout(()=>{const p=$('#checkPanel');if(p)p.scrollIntoView({block:'start'})},40);break;
case 'pubview':S.pubView=d.v==='promo'?'promo':'reel';if(S.pubView==='promo')stopReel();else if(S.autoReel&&!REDUCED&&!S.recording)playReel();renderTools();renderExport();scheduleDraw();break;
case 'export-promo':exportPromo();break;
case 'draft-next':{const ds=ed.stations.filter(x=>x.draft);if(ds.length){const i=ds.findIndex(x=>x.id===S.stationId);selectStation(ds[(i+1)%ds.length].id)}break}
case 'ai-where':pushUndo(true);ed.ai.where=d.v;touch();renderInspector();break;
case 'undo':undo();break;
case 'redo':redo();break;
case 'img-del':{const h=imgHolder(d.t);if(h&&h.img){pushUndo(true);h.img=null;touch();renderAll()}break}
case 'reset-open':S.resetOpen=!S.resetOpen;renderEditbar();break;
case 'reset-cancel':S.resetOpen=false;renderEditbar();break;
case 'reset-do':resetEdition((document.querySelector('input[name="rs-mode"]:checked')||{}).value||'session');break;
case 'new-open':S.newOpen=!S.newOpen;renderTopPanel();if(S.newOpen)setTimeout(()=>{const n=$('#ne-month');if(n)n.focus()},20);break;
case 'new-cancel':S.newOpen=false;renderTopPanel();break;
case 'new-create':{const v=($('#ne-month').value||'').trim();const err=$('#ne-err');const mode=(document.querySelector('input[name="ne-mode"]:checked')||{}).value||'layout';
if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(v)){err.textContent='Add meg a hónapot ÉÉÉÉ-HH formában, például 2026-11.';err.hidden=false;break}
if(S.editions[v]){err.textContent='Ehhez a hónaphoz már van kiadás. Válaszd ki a fenti listából.';err.hidden=false;break}
createEdition(v,mode);break}
case 'start':{const id=thisMonthId();S.ed=null;createEdition(id,d.mode==='sample'?'sample':'lines');break}
case 'ed-del':deleteEdition();break;
case 'backup':exportBackup();break;
case 'site-send':sendToSite();break;
case 'site-open':S.tab='publish';S.pubView='promo';renderAll();break;
case 'site-publish':publishWebsite();break;
case 'site-reload':reloadWebsiteEdition();break;
case 'import-do':applyImport();break;
case 'import-cancel':S.importData=null;renderTopPanel();break;
case 'br-add':addBreaking();break;
case 'br-select':S.breakingId=d.id;renderAll();break;
case 'br-del':delBreaking();break;
case 'br-now':{const b=curBreaking();if(b){pushUndo(true);b.updated=nowHM();touch();const n=$('#br-upd');if(n)n.value=b.updated}break}
case 'br-map':breakingToMap();break;
case 'ib-add':{const ti=$('#ib-title');const t=ti.value.trim();const err=$('#ib-err');if(!t){err.textContent='Írj be egy rövid címet.';err.hidden=false;ti.focus();break}pushUndo(true);const it={id:uid('i'),title:t,link:$('#ib-link').value.trim(),lineId:$('#ib-line').value,note:$('#ib-note').value.trim(),date:$('#ib-date').value.trim(),stationId:''};S.ibLine=it.lineId;ed.inbox.unshift(it);touch();renderInbox();renderTabs();toast('Felírva.');setTimeout(()=>{const n=$('#ib-title');if(n)n.focus()},20);break}
case 'ib-promote':promoteInbox(d.iid);break;
case 'ib-del':{pushUndo(true);ed.inbox=ed.inbox.filter(x=>x.id!==d.iid);touch();renderInbox();renderTabs();break}
case 'transfer-swap':{const sl=curSlide();if(sl){pushUndo(true);sl.swap=!sl.swap;touch();renderInspector()}break}
case 'overlay-close':closeOverlay();break;
}
}

document.addEventListener('click',e=>{
const el=e.target.closest('[data-act]');if(!el||el.disabled)return;
if(el.dataset.act==='slide-select'&&Date.now()<(S.suppressClick||0))return;
if(el.dataset.confirm&&el.dataset.armed!=='1'){el.dataset.armed='1';el.dataset.orig=el.textContent;el.textContent=el.dataset.confirm;el.classList.add('armed');setTimeout(()=>{if(el.isConnected&&el.dataset.armed==='1'){el.dataset.armed='';el.textContent=el.dataset.orig;el.classList.remove('armed')}},4000);return}
act(el.dataset.act,el);
});
document.addEventListener('input',e=>{const el=e.target;
if(el.id==='zoomRange'){zoomCenter(clamp(+el.value/100,1,4));return}
if(el.dataset&&el.dataset.imgprop){const h=imgHolder(el.dataset.t);if(!h||!h.img)return;pushUndo(false);const p=el.dataset.imgprop;if(p==='credit')h.img.credit=el.value;else if(p==='zoom')h.img.zoom=clamp(Number(el.value)/100,1,3);else h.img[p]=clamp(Number(el.value)/100,0,1);touch();return}
if(el.matches&&el.matches('[data-bind]')&&el.type!=='checkbox'&&el.tagName!=='SELECT')applyBind(el)});
document.addEventListener('change',e=>{
const el=e.target;
if(el.dataset&&el.dataset.imgpick){const f=el.files&&el.files[0];const t=el.dataset.imgpick;try{el.value=''}catch(_){}pickImage(f,t);return}
if(el.dataset&&el.dataset.import){const f=el.files&&el.files[0];try{el.value=''}catch(_){}readBackup(f);return}
if(el.id==='edSel'){switchEdition(el.value);return}
if(el.dataset&&el.dataset.member){toggleMembership(el.dataset.sid,el.dataset.lid,el.checked);return}
if(el.dataset&&el.dataset.prev){const s=stMap(S.ed)[el.dataset.sid];if(!s)return;pushUndo(true);if(!el.value)s.prev=null;else{const ed=el.value.slice(0,7),sid=el.value.slice(8);const option=el.selectedOptions[0];const x=S.editions[ed]?.stations.find(z=>z.id===sid);if(option?.dataset.title)s.prev={ed,sid,name:option.dataset.title,date:option.dataset.date};else if(x)s.prev={ed,sid,name:stName(x),date:x.date}}touch();return}
if(el.matches&&el.matches('[data-bind]')){if(el.type==='checkbox'||el.tagName==='SELECT')applyBind(el);else if(el.type==='color')renderInspector()}
});
$('#insp').addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.key)S.open[d.dataset.key]=d.open},true);
document.addEventListener('keydown',e=>{
const tag=e.target&&e.target.tagName||'';const typing=/INPUT|TEXTAREA|SELECT/.test(tag);
if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!typing&&S.ed){e.preventDefault();if(e.shiftKey)redo();else undo();return}
if(e.key==='Escape'&&!$('#overlay').hidden){closeOverlay();return}
if(e.target&&e.target.id==='cv'&&canZoom()){
if(e.key==='+'||e.key==='='){e.preventDefault();stepZoom(1);return}
if(e.key==='-'){e.preventDefault();stepZoom(-1);return}
if(e.key==='0'){e.preventDefault();const v=curView();v.z=1;v.x=0;v.y=0;updZoomUI();applyTouch();scheduleDraw();return}
const st=e.shiftKey?40:10;const m={ArrowLeft:[-st,0],ArrowRight:[st,0],ArrowUp:[0,-st],ArrowDown:[0,st]}[e.key];
if(m){e.preventDefault();if((S.stationId||S.wpSel)&&coverActive())nudge(m[0],m[1]);else{const v=curView();if(v.z>1.001){v.x+=m[0]*2/v.z;v.y+=m[1]*2/v.z;clampView(v);scheduleDraw()}}}
}
});
window.addEventListener('online',()=>{if(WEBSITE&&S.pending.size)syncWebsite();else if(S.store==='db')flushPending()});
window.addEventListener('offline',()=>{if(WEBSITE||S.store==='db')setStatus('offline')});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&saveTimer)saveNow()});
setInterval(()=>{if(S.pending.size&&navigator.onLine!==false){if(WEBSITE)syncWebsite();else if(S.store==='db')flushPending()}},30000);

const cv=$('#cv');
const PTR=new Map();let gest=null;
function toSlideXY(cx,cy){const r=cv.getBoundingClientRect();const v=curView();const d=stageDims();return {x:v.x+(cx-r.left)/r.width*d[0]/v.z,y:v.y+(cy-r.top)/r.height*d[1]/v.z}}
function hitAny(p){
let best=null,bd=1e9;
S.ed.stations.forEach(s=>{const d=Math.hypot(s.x-p.x,s.y-p.y);if(d<bd){bd=d;best={kind:'st',o:s,id:s.id}}});
S.ed.lines.forEach(l=>Object.keys(l.wps||{}).forEach(id=>{const w=l.wps[id];const d=Math.hypot(w.x-p.x,w.y-p.y)-4;if(d<bd){bd=d;best={kind:'wp',o:w,id,lid:l.id}}}));
return bd<=Math.max(18,46/curView().z)?best:null;
}
cv.addEventListener('pointerdown',e=>{
if(!S.ed||!canZoom())return;
PTR.set(e.pointerId,{x:e.clientX,y:e.clientY});
if(PTR.size===2){
if(S.dragging){const s=dragObj();if(s){s.x=S.dragging.x0;s.y=S.dragging.y0}S.dragging=null;S.undo.pop();updUndo()}
const pts=[...PTR.values()];const mx=(pts[0].x+pts[1].x)/2,my=(pts[0].y+pts[1].y)/2;const f=toSlideXY(mx,my);
gest={type:'pinch',d0:Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y)||1,z0:curView().z,fx:f.x,fy:f.y};
pts.length&&[...PTR.keys()].forEach(id=>{try{cv.setPointerCapture(id)}catch(_){}});e.preventDefault();return}
if(PTR.size>2)return;
const p=toSlideXY(e.clientX,e.clientY);
if(coverActive()&&S.drag){const h=hitAny(p);if(h){e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}pushUndo(true);S.dragging={kind:h.kind,id:h.id,lid:h.lid,ox:h.o.x-p.x,oy:h.o.y-p.y,moved:false,x0:h.o.x,y0:h.o.y};
if(h.kind==='st'){if(S.stationId!==h.id||S.wpSel){S.stationId=h.id;S.wpSel=null;renderInspector()}}else if(!S.wpSel||S.wpSel.id!==h.id){S.wpSel={lid:h.lid,id:h.id};S.stationId=null;renderInspector()}
scheduleDraw();return}}
if(curView().z>1.001){const v=curView();gest={type:'pan',sx:e.clientX,sy:e.clientY,vx:v.x,vy:v.y,moved:false};try{cv.setPointerCapture(e.pointerId)}catch(_){}cv.style.cursor='grabbing';e.preventDefault()}
});
cv.addEventListener('pointermove',e=>{
if(PTR.has(e.pointerId))PTR.set(e.pointerId,{x:e.clientX,y:e.clientY});
if(!S.ed||!canZoom())return;
if(gest&&gest.type==='pinch'){if(PTR.size<2)return;const pts=[...PTR.values()];const dd=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y)||1;const mx=(pts[0].x+pts[1].x)/2,my=(pts[0].y+pts[1].y)/2;const v=curView();const d=stageDims();const r=cv.getBoundingClientRect();v.z=clamp(gest.z0*dd/gest.d0,1,4);v.x=gest.fx-(mx-r.left)/r.width*d[0]/v.z;v.y=gest.fy-(my-r.top)/r.height*d[1]/v.z;clampView(v);updZoomUI();applyTouch();scheduleDraw();return}
if(gest&&gest.type==='pan'){const r=cv.getBoundingClientRect();const v=curView();const d=stageDims();const dx=e.clientX-gest.sx,dy=e.clientY-gest.sy;if(Math.hypot(dx,dy)>4)gest.moved=true;v.x=gest.vx-dx/r.width*d[0]/v.z;v.y=gest.vy-dy/r.height*d[1]/v.z;clampView(v);scheduleDraw();return}
if(S.dragging){const p=toSlideXY(e.clientX,e.clientY);const s=dragObj();if(!s)return;const nx=clamp(snap(p.x+S.dragging.ox),40,1040),ny=clamp(snap(p.y+S.dragging.oy),280,1240);if(nx!==s.x||ny!==s.y){s.x=nx;s.y=ny;S.dragging.moved=true;scheduleDraw();const c=$('#stCoords');if(c)c.textContent='x '+s.x+' · y '+s.y}return}
if(e.pointerType==='mouse'){const over=coverActive()&&hitAny(toSlideXY(e.clientX,e.clientY));cv.style.cursor=over?(S.drag?'grab':'pointer'):(curView().z>1.001?'grab':'default')}
});
function endDrag(){if(!S.dragging)return;const moved=S.dragging.moved;S.dragging=null;if(moved){S.suppressCanvas=Date.now()+300;touch()}else{S.undo.pop();updUndo()}}
function endPtr(e){
PTR.delete(e.pointerId);
if(gest&&gest.type==='pinch'&&PTR.size<2){S.suppressCanvas=Date.now()+350;gest=null}
else if(gest&&gest.type==='pan'&&PTR.size===0){if(gest.moved)S.suppressCanvas=Date.now()+350;gest=null;cv.style.cursor=curView().z>1.001?'grab':'default'}
if(PTR.size===0)endDrag();
}
cv.addEventListener('pointerup',endPtr);cv.addEventListener('pointercancel',endPtr);
cv.addEventListener('click',e=>{if(Date.now()<(S.suppressCanvas||0))return;if(!coverActive()||!S.ed)return;const h=hitAny(toSlideXY(e.clientX,e.clientY));const sid=h&&h.kind==='st'?h.id:null;const wsel=h&&h.kind==='wp'?{lid:h.lid,id:h.id}:null;if(sid!==S.stationId||(wsel?wsel.id:null)!==(S.wpSel?S.wpSel.id:null)){S.stationId=sid;S.wpSel=wsel;renderInspector();scheduleDraw()}});
cv.addEventListener('dblclick',e=>{if(!S.ed||!canZoom())return;const p=toSlideXY(e.clientX,e.clientY);if(coverActive()){if(hitAny(p))return;const nl=nearLine(p);if(nl){addWaypoint(nl.lid,nl.at);return}}zoomAt(curView().z>1.01?1:2.2,p.x,p.y)});
cv.addEventListener('wheel',e=>{if(!S.ed||!canZoom())return;const v=curView();if(e.ctrlKey||e.metaKey){e.preventDefault();const p=toSlideXY(e.clientX,e.clientY);const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?400:1);zoomAt(v.z*Math.exp(-dy*.0015),p.x,p.y)}else if(v.z>1.001){e.preventDefault();const r=cv.getBoundingClientRect();const d=stageDims();v.x+=e.deltaX/r.width*d[0]/v.z;v.y+=e.deltaY/r.height*d[1]/v.z;clampView(v);scheduleDraw()}},{passive:false});
if(window.ResizeObserver)new ResizeObserver(()=>scheduleDraw()).observe($('#stage'));
window.addEventListener('resize',()=>scheduleDraw());

const strip=$('#strip');
let sd=null;
function slideThumbs(){return [...strip.querySelectorAll('.thumb[data-act="slide-select"]')]}
function sdTarget(x){const th=slideThumbs();for(let i=0;i<th.length;i++){const r=th[i].getBoundingClientRect();if(x<r.left+r.width/2)return i}return th.length}
function sdMark(t){let m=strip.querySelector('.dropmark');if(!m){m=document.createElement('div');m.className='dropmark';m.setAttribute('aria-hidden','true');strip.appendChild(m)}const th=slideThumbs();if(!th.length)return;const sr=strip.getBoundingClientRect();const x=t<th.length?th[t].getBoundingClientRect().left:th[th.length-1].getBoundingClientRect().right;m.style.left=(x-sr.left+strip.scrollLeft-4)+'px'}
function sdStart(){if(!sd)return;sd.active=true;sd.el.classList.add('dragging');try{sd.el.setPointerCapture(sd.pid)}catch(e){}try{if(navigator.vibrate)navigator.vibrate(12)}catch(e){}sd.target=sd.from;sdMark(sd.from)}
function sdEnd(commit){
if(!sd)return;clearTimeout(sd.timer);const s=sd;sd=null;const m=strip.querySelector('.dropmark');if(m)m.remove();
if(!s.active)return;S.suppressClick=Date.now()+450;s.el.classList.remove('dragging');if(!commit||!S.ed)return;
let to=s.target;if(to>s.from)to--;if(to===s.from)return;
pushUndo(true);const arr=S.ed.slides;const it=arr.splice(s.from,1)[0];arr.splice(to,0,it);S.slideId=it.id;touch();renderAll();toast('Áthelyezve a(z) '+(to+1)+'. helyre');
}
strip.addEventListener('pointerdown',e=>{
if(S.tab!=='carousel'||e.button>0||sd)return;const el=e.target.closest('.thumb[data-act="slide-select"]');if(!el)return;const from=slideThumbs().indexOf(el);if(from<0)return;
sd={el,pid:e.pointerId,from,target:from,x0:e.clientX,y0:e.clientY,active:false,touch:e.pointerType!=='mouse',timer:0};
if(sd.touch)sd.timer=setTimeout(()=>{if(sd&&!sd.active)sdStart()},300);
});
strip.addEventListener('pointermove',e=>{
if(!sd||e.pointerId!==sd.pid)return;
if(!sd.active){if(Math.hypot(e.clientX-sd.x0,e.clientY-sd.y0)>8){if(sd.touch){clearTimeout(sd.timer);sd=null}else sdStart()}return}
e.preventDefault();const sr=strip.getBoundingClientRect();if(e.clientX<sr.left+40)strip.scrollLeft-=14;else if(e.clientX>sr.right-40)strip.scrollLeft+=14;
sd.target=sdTarget(e.clientX);sdMark(sd.target);
});
strip.addEventListener('pointerup',e=>{if(sd&&e.pointerId===sd.pid)sdEnd(true)});
strip.addEventListener('pointercancel',e=>{if(sd&&e.pointerId===sd.pid)sdEnd(false)});
strip.addEventListener('lostpointercapture',e=>{if(sd&&sd.active&&e.pointerId===sd.pid)sdEnd(true)});
strip.addEventListener('contextmenu',e=>{if(sd)e.preventDefault()});
document.addEventListener('touchmove',e=>{if((sd&&sd.active)||gest||S.dragging)e.preventDefault()},{passive:false});

const pref=prefLoad();
S.grid=pref.grid!==false;S.collide=pref.collide!==false;
S.drag=typeof pref.drag==='boolean'?pref.drag:!(window.matchMedia&&window.matchMedia('(pointer: coarse)').matches);
S.scale=[1,2,3].includes(pref.scale)?pref.scale:2;
renderAll();
fontsReady().then(()=>scheduleDraw(true));
if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',()=>scheduleDraw(true));
downloads();cacheFonts();initStore();
})();
