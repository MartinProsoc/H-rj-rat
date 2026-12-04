// Függőség nélküli böngészős Explorer-ellenőrzés: node tests/explorer.test.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const publicDir=path.resolve(__dirname,'../public');
const output=path.resolve(__dirname,'../../output/explorer-check');
fs.mkdirSync(output,{recursive:true});
let mode='normal';
let signedIn=false;const favoriteRequests=[];
const station=(id,date,x,y)=>({id,name:'Hír '+id,date,summary:'Rövid összefoglaló ékezetekkel: ő, ű. Ez a hír a havi térképen is megtalálható.',source:'Tesztforrás https://example.com/hir',x,y});
function editions(){
 if(process.env.HJ_MAP_DATA)return JSON.parse(fs.readFileSync(process.env.HJ_MAP_DATA,'utf8'));
 const first=station('elso','Nov. 2.',180,220),second=station('masodik','Nov. 12.',450,470),last=station('utolso','Nov. 24.',800,720);
 if(mode==='long'){first.name='Hosszú ékezetes cím '.repeat(40);first.summary='Hosszú összefoglaló '.repeat(100);first.source='https://example.com/'+ 'a'.repeat(2000)}
 const stations=mode==='empty'?[]:mode==='single'?[first]:[last,first,second,{...station('draft','Nov. 1.',100,100),draft:true}];
 const ed={year:2026,month:'November',title:'November vonalai',stations,lines:[{id:'g',name:'Gazdaság',code:'G',color:'#005CA5',stops:['elso','masodik']},{id:'t',name:'Tudomány',code:'T',color:'#3F9C2C',stops:['masodik','utolso']}]};
 return {editions:mode==='empty'?{}:{'2026-11':ed,'2026-10':{...ed,month:'Október',stations:[station('okt','Okt. 4.',500,400)],lines:[]}}};
}
const csp=fs.readFileSync(path.join(publicDir,'_headers'),'utf8').match(/Content-Security-Policy: (.+)/)[1].trim();
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');let data;
 if(url.pathname==='/api/favorites'&&['POST','DELETE'].includes(req.method)){
   let body='';req.on('data',chunk=>{body+=chunk});req.on('end',()=>{favoriteRequests.push({method:req.method,body:JSON.parse(body)});res.setHeader('Content-Type','application/json');res.end('{}')});return;
 }
 if(url.pathname==='/api/terkep')data=editions();
 else if(url.pathname==='/api/me')data={user:signedIn?{id:'reader',name:'Tesztolvasó'}:null};
 else if(url.pathname==='/api/comments')data={comments:[]};
 else if(url.pathname==='/api/favorites')data={favorites:[]};
 if(data){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));return}
 const file=path.resolve(publicDir,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
 if(!file.startsWith(publicDir+path.sep)||!fs.existsSync(file)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Security-Policy',csp);
 res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.woff2':'font/woff2','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');
 res.end(fs.readFileSync(file));
});
let chrome,ws;const pending=new Map();let seq=0;const errors=[];
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function cdp(method,params={}){const id=++seq;const result=new Promise((resolve,reject)=>pending.set(id,{resolve,reject}));ws.send(JSON.stringify({id,method,params}));return result}
async function evaluate(expression){const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails));return r.result.value}
async function until(expression){for(let i=0;i<150;i++){if(await evaluate(expression))return;await delay(30)}throw new Error('Várakozás lejárt: '+expression)}
async function click(selector){await evaluate(`{const target=document.querySelector(${JSON.stringify(selector)});if(target.click)target.click();else target.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))}`)}
let navigation=0;
async function load(suffix=''){const url=new URL(base+suffix);url.searchParams.set('_check',++navigation);await cdp('Page.navigate',{url:url.href});await until("document.querySelectorAll(':is(#cards,#explorerStoryBody) > .card').length>0");await delay(150)}
async function screenshot(name){const r=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join(output,name),Buffer.from(r.data,'base64'))}
async function swipe(selector,dx,dy,cancel=false,hold=0,steps=6){
 const p=await evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
 await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
 for(let i=1;i<=steps;i++){await cdp('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p.x+dx*i/steps,y:p.y+dy*i/steps}]});await delay(18)}
 if(hold)await delay(hold);
 await cdp('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});await delay(220);
}
let base;
(async()=>{
 server.listen(0,'127.0.0.1');await once(server,'listening');base='http://127.0.0.1:'+server.address().port;
 const profile=fs.mkdtempSync(path.join(output,'chrome-'));
 chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
 const portFile=path.join(profile,'DevToolsActivePort');for(let i=0;i<500&&!fs.existsSync(portFile);i++)await delay(40);
 assert.ok(fs.existsSync(portFile),'A Chrome debugger nem indult el');
 const port=fs.readFileSync(portFile,'utf8').split('\n')[0];
 const targets=await (await fetch('http://127.0.0.1:'+port+'/json')).json();
 ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await once(ws,'open');
 ws.addEventListener('message',e=>{const msg=JSON.parse(e.data);if(msg.id){const p=pending.get(msg.id);if(p){pending.delete(msg.id);msg.error?p.reject(new Error(JSON.stringify(msg.error))):p.resolve(msg.result)}}else if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails)});
 await cdp('Page.enable');await cdp('Runtime.enable');
 // Map interaction tests use a returning reader. The policy dialog is tested separately
 // by tests/policy-notice.cjs; don't race its asynchronous document downloads.
 const policySeen=Object.fromEntries(['adatvedelem','feltetelek'].map(name=>['/'+name+'.html',JSON.parse(fs.readFileSync(path.join(publicDir,'adatok',name+'-valtozas.json'),'utf8')).verzio]));
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:'if(location.origin==='+JSON.stringify(base)+')localStorage.setItem("hj-policy-seen-v2",'+JSON.stringify(JSON.stringify(policySeen))+');'});
 await cdp('Emulation.setFocusEmulationEnabled',{enabled:true});
 await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
 await load();await evaluate('document.fonts.ready');
 const data=editions(),editionId=Object.keys(data.editions).sort().reverse()[0],ed=data.editions[editionId];
 const ids=ed.stations.filter(s=>!s.draft&&s.name.trim()).map(s=>String(s.id));
 const second=ids[1]||ids[0];
 const transfer=ids.find(id=>ed.lines.filter(l=>l.stops.includes(id)).length>1)||second;
 const selectLink=id=>'#map a[href="#m-'+id+'"]';
 assert.equal(await evaluate('!!document.querySelector("#explorerStoryBody .social")'),true,'A saját social panel is a kiválasztott kártyával mozog');
 await evaluate(`window.originalCard=document.getElementById(${JSON.stringify('m-'+second)});window.originalPaths=[...document.querySelectorAll('#map path')].map(p=>p.getAttribute('d'));window.beforeScroll=scrollY`);
 await click(selectLink(second));
 assert.equal(await evaluate(`document.querySelector('#explorerStoryBody .card')===window.originalCard`),true,'Az eredeti kártya és eseménykezelői maradnak');
 assert.equal(await evaluate('scrollY===window.beforeScroll'),true,'Megállóválasztás nem ugratja el az oldalt');
 assert.equal(await evaluate(`document.querySelectorAll(${JSON.stringify('[id="m-'+second+'"]')}).length`),1,'A hír-azonosító egyedi marad');
 assert.equal(await evaluate(`document.activeElement===window.originalCard.querySelector('h3')`),true,'A kiválasztott hír címe kap fókuszt');
 await click('#mapZoomIn');assert.equal(await evaluate("document.querySelector('#mapZoomReset').textContent"),'150%');
 await click('#mapZoomReset');
 const line=ed.lines[0];await click('.topic-filter[data-line="'+line.id+'"]');
 assert.equal(await evaluate("document.querySelector('#mobileTopic').value"),String(line.id),'Az asztali és mobil szűrő ugyanazt az állapotot mutatja');
 assert.deepEqual(await evaluate("[...document.querySelectorAll('#map path')].map(p=>p.getAttribute('d'))"),await evaluate('window.originalPaths'),'Szűréskor egyetlen útvonal geometriája sem változik');
 assert.equal(await evaluate("document.querySelectorAll('#map a.stn').length"),ids.length,'Minden valódi megálló megmarad');
 assert.ok(await evaluate("document.querySelectorAll('#map .topic-dimmed').length>0"),'A többi témavonal halványul');
 await click('.topic-filter[data-line=""]');
 await evaluate(`document.querySelector(${JSON.stringify(selectLink(second))}).focus()`);
 await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
 await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
 assert.equal(await evaluate('location.hash'),'#m-'+second,'Billentyűzettel is választható megálló');
 await click('#zoomBtn');await click('#zoomBox a[href="#m-'+ids[0]+'"]');await until("document.querySelector('#zoom').hidden");await delay(80);
 assert.equal(await evaluate("document.querySelector('#explorerStoryBody .card').id"),'m-'+ids[0]);
 await click('#zoomBtn');
 await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9,modifiers:8});
 assert.equal(await evaluate("document.querySelector('#zoom').contains(document.activeElement)"),true,'A teljes képernyős nézet megtartja a billentyűzetfókuszt');
 await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 await until("document.querySelector('#zoom').hidden");await delay(80);
 await evaluate("{const u=new URL(location.href);u.hash='';history.replaceState(null,'',u)}");
 await click('.reader-tools > button');await click('#explorerNext');
 assert.equal(await evaluate("HJJourney.isActive()"),true,'A panel léptetése a meglévő vezetett utazással együtt működik');
 await click('.topic-filter[data-line=""]');
 assert.equal(await evaluate('HJJourney.isActive()'),false);
 await click('#explorerStoryBody .report-button');assert.equal(await evaluate("document.querySelector('#newsReportDialog').open"),true,'A mozgatott hibajelzés működik');
 await evaluate("document.querySelector('#newsReportDialog').close()");
 for(const theme of ['light','dark']){
   await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:theme},{name:'prefers-reduced-motion',value:'reduce'}]});
   for(const width of [1648,1440,1280,1024,768,412,390,360,320]){
     await cdp('Emulation.setDeviceMetricsOverride',{width,height:width>760?1000:844,deviceScaleFactor:1,mobile:width<761});await load();await evaluate('document.fonts.ready');
     assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Nincs túlcsordulás: '+theme+' '+width);
     if(width>1000){
       await click(selectLink(transfer));
       // A history.replaceState nem frissíti a :target állapotot; natív anchor-váltással is vizsgáljuk a már megnyitott kártyát.
       for(const hash of ['layout-check','m-'+transfer])await evaluate(`new Promise(resolve=>{window.addEventListener('hashchange',e=>{e.stopImmediatePropagation();resolve()},{capture:true,once:true});location.hash=${JSON.stringify(hash)}})`);
       assert.equal(await evaluate("getComputedStyle(document.querySelector('#explorerStoryBody')).overflowY"),'visible','Asztali nézetben nincs belső görgetősáv a hírpanelben');
       assert.equal(await evaluate("(()=>{const map=document.querySelector('#map');return map.scrollWidth<=map.clientWidth+1&&map.scrollHeight<=map.clientHeight+1})()"),true,'100%-on az asztali térkép sem kap belső görgetősávot');
       assert.equal(await evaluate("getComputedStyle(document.querySelector('#explorerStoryBody .card')).outlineStyle"),'none','A megosztott hír anchorja nem rajzol keretet a panel köré');
       assert.equal(await evaluate("document.querySelector('#explorerStoryBody .card').matches(':target')"),true,'Valódi anchoros kiválasztásnál is ellenőrizzük a keretet');
       assert.ok(await evaluate("document.querySelector('#explorerStoryBody .reader-actions .share-card-btn') && document.querySelector('#explorerStoryBody .reader-actions .savebtn')"),'A megosztás és mentés ugyanabban az eszközsorban van');
       await evaluate("document.querySelector('.explorer-layout').scrollIntoView({block:'start'});document.activeElement.blur()");await screenshot(theme+'-'+width+'-selected.png');
     }
     if(width<=1000){
       assert.equal(await evaluate("document.querySelector('#explorerStory').hidden"),true,'Mobilon csak választásra nyílik panel');
       assert.equal(await evaluate("getComputedStyle(document.querySelector('#legend')).display"),'none','Mobilon a nagy témagombok helyett kompakt választó látható');
       assert.equal(await evaluate("document.querySelector('#mobileTopic').options.length"),ed.lines.length+1,'Minden valódi témavonal választható');
       assert.equal(await evaluate("(()=>{const map=document.querySelector('#map'),svg=map.querySelector('svg'),r=svg.getBoundingClientRect();return r.width<=map.clientWidth-15&&r.height<=map.clientHeight-79&&map.scrollWidth<=map.clientWidth+1&&map.scrollHeight<=map.clientHeight+1})()"),true,'A kezdőnézet teljes térképet mutat vágás és belső görgetés nélkül');
       assert.ok(await evaluate("document.querySelector('.explorer-topics').getBoundingClientRect().height<=84"),'A hónap- és témaválasztó legfeljebb egy kompakt sor');
       await evaluate(`document.querySelector('#mobileTopic').value=${JSON.stringify(String(line.id))};document.querySelector('#mobileTopic').dispatchEvent(new Event('change'))`);
       assert.equal(await evaluate("document.querySelector('#explorerStory').hidden"),true,'A témaválasztás nem takarja el a térképet egy kéretlen hírpanellel');
       assert.equal(await evaluate("document.querySelectorAll('#map a.stn').length"),ids.length,'Mobilos szűrésnél is megmarad minden megálló');
       assert.ok(await evaluate("document.querySelectorAll('#map .topic-dimmed').length>0"));
       await evaluate("document.querySelector('#mobileTopic').value='';document.querySelector('#mobileTopic').dispatchEvent(new Event('change'))");
       const overviewWidth=await evaluate("document.querySelector('#map svg').getBoundingClientRect().width");
       await click('#mapZoomIn');assert.ok(await evaluate("document.querySelector('#map svg').getBoundingClientRect().width")>overviewWidth,'A teljes térkép továbbra is nagyítható');
       await click('#mapZoomReset');
       assert.equal(await evaluate("document.querySelector('#map').scrollTop===0 && document.querySelector('#map').scrollLeft===0"),true,'Visszaállításkor a teljes térkép kerül elő');
       await evaluate('scrollTo(0,0)');await screenshot(theme+'-'+width+'-overview.png');
       if(width===412){await click('#mapZoomIn');await click('#mapZoomIn')}
       await cdp('Emulation.setTouchEmulationEnabled',{enabled:true});
       const touch=await evaluate(`(()=>{const map=document.querySelector('#map');map.scrollIntoView({block:'start'});const box=map.getBoundingClientRect();const circles=[...map.querySelectorAll('a.stn circle.m')];const c=circles.find(c=>{const r=c.getBoundingClientRect();return r.x>box.x&&r.right<box.right&&r.y>box.y&&r.bottom<Math.min(box.bottom,innerHeight)});const r=c.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,id:c.parentNode.getAttribute('href').slice(1)}})()`);
       await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:touch.x,y:touch.y}]});
       await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
       await until("!document.querySelector('#explorerStory').hidden");
       assert.equal(await evaluate("document.querySelector('#explorerStoryBody .card').id"),touch.id,'Valódi érintéses esemény nyitja a megfelelő hírt');
       assert.equal(await evaluate("getComputedStyle(document.querySelector('#explorerStory')).position"),'fixed');
       assert.ok(await evaluate("document.querySelector('#explorerStory').getBoundingClientRect().height<=innerHeight*.54"));
       assert.equal(await evaluate("document.querySelector('#explorerStoryBody').scrollWidth<=document.querySelector('#explorerStoryBody').clientWidth+1"),true,'A mobilos hírpanelen belül sincs vízszintes görgetés');
       if(width===390){
         const selected=await evaluate("document.querySelector('#explorerStoryBody .card').id");
         const partial=await evaluate("document.querySelector('#explorerStory').getBoundingClientRect().height*.48");
         await swipe('#explorerHandle',0,partial,false,180);
         assert.equal(await evaluate("!document.querySelector('#explorerStory').hidden && !document.querySelector('#explorerStory').classList.contains('sheet-expanded') && document.querySelector('#explorerStory').style.transform===''"),true,'A félúton elengedett lassú lehúzás visszapattan, nem tünteti el a panelt');
         await swipe('#explorerHandle',0,-10);
         assert.equal(await evaluate("document.querySelector('#explorerStory').classList.contains('sheet-expanded')"),false,'Kis ujjmozdulat nem nagyítja ki a panelt');
         await swipe('#explorerHandle',0,-100,true);
         assert.equal(await evaluate("document.querySelector('#explorerStory').classList.contains('sheet-expanded')"),false,'Megszakított gesztus nem változtat nézetet');
         await swipe('#explorerHandle',80,8);
         assert.equal(await evaluate("document.querySelector('#explorerStory').classList.contains('sheet-expanded')"),false,'Oldalirányú mozdulat nem vált nézetet');
         await swipe('#explorerHandle',0,-150);
         assert.equal(await evaluate("document.querySelector('#explorerHandle').getAttribute('aria-expanded')"),'true','A fogantyú felfelé pöccintése teljes képernyőt nyit');
         assert.equal(await evaluate("(()=>{const r=document.querySelector('#explorerStory').getBoundingClientRect();return r.top>=-1&&r.top<=1&&Math.abs(r.height-innerHeight)<=1})()"),true,'A nagyított panel kitölti a mobilos képernyőt');
         assert.equal(await evaluate("document.querySelector('#explorerStoryBody .card').id"),selected,'Nagyításkor ugyanaz a hír marad megnyitva');
         assert.equal(await evaluate("document.body.style.overflow==='hidden' && document.querySelector('.top').inert"),true,'A teljes panel mögötti oldal nem görgethető és nem fókuszálható');
         await swipe('#explorerHandle',0,350,false,180);
         assert.equal(await evaluate("document.querySelector('#explorerStory').classList.contains('sheet-expanded') && document.querySelector('#explorerStory').style.transform===''"),true,'Teljes méretnél is visszapattan a részleges, megállított lehúzás');
         await evaluate("document.querySelector('#explorerHandle').focus()");
         await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9,modifiers:8});
         assert.equal(await evaluate("document.querySelector('#explorerStory').contains(document.activeElement)"),true,'A teljes képernyős hírpanel megtartja a fókuszt');
         await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
         assert.equal(await evaluate("document.activeElement.id"),'explorerHandle');
         await click('#explorerStoryBody .report-button');await until("document.querySelector('#newsReportDialog').open");
         assert.equal(await evaluate("document.querySelector('#newsReportDialog').contains(document.activeElement)"),true,'A meglévő jelentésablak nagyított panelből is használható');
         await evaluate("document.querySelector('#newsReportDialog').close();document.activeElement.blur()");
         await delay(50);await evaluate("document.activeElement.blur()");
         assert.equal(await evaluate("document.querySelector('#explorerNext').getBoundingClientRect().bottom<=innerHeight+1"),true,'A léptetőgombok teljes képernyőn is a látható területen maradnak');
         await screenshot(theme+'-390-expanded.png');
         await evaluate("(document.querySelector('#explorerNext').disabled?document.querySelector('#explorerPrev'):document.querySelector('#explorerNext')).click()");
         assert.equal(await evaluate("document.querySelector('#explorerStory').classList.contains('sheet-expanded')"),true,'Hírléptetéskor megmarad a teljes méret');
         await swipe('#explorerHandle',0,180,false,0,2);
         assert.equal(await evaluate("document.querySelector('#explorerStory').hidden && !document.querySelector('.top').inert && document.body.style.overflow===''"),true,'A lefelé húzás bezár és feloldja a háttéroldalt');
         await click(selectLink(second));
         assert.equal(await evaluate("document.querySelector('#explorerHandle').getAttribute('aria-expanded')"),'false','Újranyitáskor normál méretből indul');
         const handleTap=await evaluate("(()=>{const r=document.querySelector('#explorerHandle').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
         await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[handleTap]});await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
         await until("document.querySelector('#explorerHandle').getAttribute('aria-expanded')==='true'");
         assert.equal(await evaluate("document.querySelector('#explorerHandle').getAttribute('aria-expanded')"),'true','A húzásnak van koppintásos alternatívája');
         await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
         await until("!document.querySelector('#explorerStory').classList.contains('sheet-expanded')");
         assert.equal(await evaluate("document.body.style.overflow==='' && !document.querySelector('.top').inert"),true,'Asztali nézetre váltáskor megszűnik a mobilos zárolás');
         await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
         await evaluate("document.querySelector('#explorerHandle').focus()");
         await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowUp',code:'ArrowUp',windowsVirtualKeyCode:38});
         assert.equal(await evaluate("document.querySelector('#explorerHandle').getAttribute('aria-expanded')"),'true','Billentyűzettel is nagyítható');
         await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowDown',code:'ArrowDown',windowsVirtualKeyCode:40});
         assert.equal(await evaluate("document.querySelector('#explorerStory').hidden"),true,'Billentyűzettel is bezárható');
         await click(selectLink(second));
         await swipe('.explorer-story-head',0,300,false,180);
         assert.equal(await evaluate("document.querySelector('#explorerStory').hidden"),true,'A normál méretű panel fejlécén lefelé húzva is bezárul');
         await click(selectLink(second));
         await evaluate("document.querySelector('#explorerStoryBody').scrollTop=0");
         await swipe('#explorerStoryBody',0,150,false,180);
         assert.equal(await evaluate("!document.querySelector('#explorerStory').hidden && document.querySelector('#explorerStory').style.transform===''"),true,'A tartalom tetejéről indított részleges lehúzás is visszapattan');
         await swipe('#explorerStoryBody',0,180,false,0,2);
         assert.equal(await evaluate("document.querySelector('#explorerStory').hidden"),true,'A hír tetejéről indított gyors lehúzás fogantyú nélkül is bezár');
         await evaluate("{const u=new URL(location.href);u.hash='';history.replaceState(null,'',u)}");
         const startTap=await evaluate("(()=>{const b=document.querySelector('.reader-tools > button');b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
         await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[startTap]});await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await delay(250);
         assert.equal(await evaluate("HJJourney.isActive() && !document.querySelector('#explorerStory').hidden && document.querySelector('#explorerStory').contains(document.activeElement)"),true,'A vezetett utazás valódi mobilos koppintással is elindul és a panelben tartja a fókuszt');
         for(let i=1;i<ids.length;i++)await click('#explorerNext');
         assert.equal(await evaluate("document.querySelector('#explorerNext').textContent==='Befejezés' && !document.querySelector('#explorerNext').disabled"),true,'A panelből az utolsó hír is elérhető és befejezhető');
         const lastStory=await evaluate("document.querySelector('#explorerStoryBody .card').id");
         await swipe('#explorerStoryBody .story-summary',-110,5);
         assert.equal(await evaluate('HJJourney.isActive()'),false,'Balra pöccintve az utolsó hírnél befejeződik a vezetett utazás');
         assert.equal(await evaluate("document.querySelector('#explorerStoryBody .card').id"),lastStory,'A befejezés után az utolsó hír nyitva marad');
         assert.equal(await evaluate("document.querySelector('#explorerNext').disabled"),true,'A befejezés után elérjük a hírsor végét');
       }
     }
     if(width>1000)await evaluate('scrollTo(0,0)');await screenshot(theme+'-'+width+'.png');
     await click('#explorerClose');
     assert.equal(await evaluate("document.querySelectorAll('#cards > .card').length"),ids.length,'Bezárás után minden kártya visszakerül');
     if(width>1000){await click(selectLink(transfer));assert.equal(await evaluate("(()=>{const map=document.querySelector('#map');return map.scrollWidth<=map.clientWidth+1&&map.scrollHeight<=map.clientHeight+1})()"),true,'Újranyitáskor is illeszkedik az asztali térkép');await click('#explorerClose')}
     if(width<=1000){await click(selectLink(second));await evaluate("document.querySelector('#navAccount').focus()");assert.equal(await evaluate("document.querySelector('#explorerStory').hidden && document.activeElement.id==='navAccount'"),true,'A háttérre lépő fókuszt nem takarja és nem lopja el a mobilpanel')}
   }
 }
 await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'light'},{name:'prefers-reduced-motion',value:'no-preference'}]});
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await load();await click(selectLink(second));await delay(220);
 await swipe('#explorerHandle',0,160,false,180);
 assert.equal(await evaluate("!document.querySelector('#explorerStory').hidden && document.querySelector('#explorerStory').style.transform===''"),true,'Normál animációval is visszapattan a megállított lehúzás');
 await swipe('#explorerStoryBody',0,180,false,0,2);
 assert.equal(await evaluate("document.querySelector('#explorerStory').hidden && document.querySelector('#explorerStory').style.transform===''"),true,'Az animált bezárás után nem marad félbehagyott panelállapot');
 if(!process.env.HJ_MAP_DATA){
   await load();await click(selectLink('elso'));
   const summary='#explorerStoryBody .story-summary';
   await swipe(summary,90,3);
   assert.equal(await evaluate("document.querySelector('#explorerStoryBody .card').id"),'m-elso','Az első hírnél nincs oldalirányú körbefordulás');
   await swipe(summary,-24,2);
   assert.equal(await evaluate("document.querySelector('#explorerStoryBody .card').id"),'m-elso','Egy rövid érintés nem lapoz');
   await swipe(summary,-90,3,true);
   assert.equal(await evaluate("document.querySelector('#explorerStoryBody .card').id"),'m-elso','Megszakított pöccintés nem lapoz');
   await swipe(summary,-110,6);
   const next=await evaluate("document.querySelector('#explorerStoryBody .card').id");
   assert.notEqual(next,'m-elso','Balra pöccintés a következő hírre visz');
   assert.equal(await evaluate("location.hash"),'#'+next,'A lapozott hír közvetlen hivatkozása is frissül');
   await click('#explorerHandle');await delay(220);
   await swipe(summary,110,5);
   assert.equal(await evaluate("document.querySelector('#explorerStoryBody .card').id"),'m-elso','Jobbra pöccintés az előző hírre visz');
   assert.equal(await evaluate("document.querySelector('#explorerStory').classList.contains('sheet-expanded')"),true,'Lapozáskor megmarad a teljes méret');
   mode='long';await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});await load();await click(selectLink('elso'));
   assert.ok(await evaluate("document.querySelector('#explorerStoryBody').clientHeight>innerHeight"),'A hosszú hír teljes magassága elérhető az oldalon');
   assert.equal(await evaluate("getComputedStyle(document.querySelector('#explorerStoryBody')).overflowY"),'visible','Hosszú cikk esetén sem lesz asztali belső görgető');
   assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Hosszú cím és URL esetén sincs oldalirányú túlcsordulás');
   await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
   await click('#explorerHandle');await delay(220);
   await swipe('#explorerStoryBody',0,-120);
   assert.equal(await evaluate("document.querySelector('#explorerStoryBody').scrollTop>0 && document.querySelector('#explorerStory').classList.contains('sheet-expanded')"),true,'A hír tartalmának görgetése nem mozgatja vagy zárja be a panelt');
   await swipe('#explorerStoryBody',0,50,false,180);
   assert.equal(await evaluate("!document.querySelector('#explorerStory').hidden && document.querySelector('#explorerStory').style.transform===''"),true,'A szöveg közepén indított lefelé görgetés nem húzza a panelt');
   await evaluate("document.querySelector('#explorerStoryBody').scrollTop=0");
   await swipe('#explorerStoryBody',0,180,false,0,2);
   assert.equal(await evaluate("document.querySelector('#explorerStory').hidden && document.body.style.overflow===''"),true,'A szöveg legtetejéről már fogantyúként működik a tartalom lehúzása');
   mode='normal';
 }
 const otherEdition=Object.keys(data.editions).find(id=>id!==editionId);
 if(otherEdition){
   await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await load();await click(selectLink(second));await click('#explorerHandle');
   await evaluate(`document.querySelector('#months').value=${JSON.stringify(otherEdition)};document.querySelector('#months').dispatchEvent(new Event('change'))`);
   assert.equal(await evaluate("!document.querySelector('#explorerStory').classList.contains('sheet-expanded') && !document.querySelector('.top').inert && document.body.style.overflow===''"),true,'Hónapváltáskor sem marad lezárt háttér vagy teljes képernyős állapot');
 }
 signedIn=true;await load();await click(selectLink(second));
 await click('#explorerStoryBody .savebtn');await until("document.querySelector('#explorerStoryBody .savebtn').getAttribute('aria-pressed')==='true'");await delay(60);
 assert.deepEqual(favoriteRequests[0],{method:'POST',body:{edition:editionId,station:second}},'A rendezett eszközsor az eredeti mentési kérést küldi');
 await click('#explorerStoryBody .savebtn');await until("document.querySelector('#explorerStoryBody .savebtn').getAttribute('aria-pressed')==='false'");await delay(60);
 assert.deepEqual(favoriteRequests[1],{method:'DELETE',body:{edition:editionId,station:second}},'A mentés visszavonása is működik');
 assert.ok(await evaluate("document.querySelector('#explorerStoryBody .comments .cform textarea')"),'Belépett olvasónak a saját hozzászólási űrlapja megmarad');
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await load('/?ho='+editionId+'#m-'+second);
 assert.equal(await evaluate("document.querySelector('#explorerStoryBody .card').id"),'m-'+second,'A közvetlen hírhivatkozás mobilon is panelt nyit');
 assert.equal(await evaluate("document.querySelector('#explorerStoryBody a.more').getAttribute('href')"),'/hirek/'+editionId+'/'+second,'A SEO cikkhivatkozás megmarad');
 await click('#hj-view-switch button:nth-child(2)');
 assert.equal(await evaluate("getComputedStyle(document.querySelector('#explorer')).display"),'none','Egyedi hírnézetben nincs térkép vagy alsó panel');
 assert.deepEqual(errors,[],'Nincs JavaScript-kivétel');
 console.log('PASS: aktív fókuszú vezetett utazás indítás/végigléptetés/befejezés; mobilpanel visszapattanása, tartalom tetejéről lehúzás, teljes képernyő, koppintás, billentyűzet, szöveggörgetés, háttér/fókusz; mentés/visszavonás, social/hibajelzés, szűrés, nagyítás, anchor/SEO link, 1648/1440/1280/1024/768/412/390/360/320px világos/sötét.');
 console.log('Képek: '+output+(process.env.HJ_MAP_DATA?' (valódi nyilvános adatok)':' (izolált tesztadatok)'));
})().catch(async e=>{console.error(e);if(ws)console.error(await evaluate("({url:location.href,focus:document.activeElement?.outerHTML?.slice(0,500),policyOpen:!!document.querySelector('.policy-notice[open]'),story:document.querySelector('#explorerStory')?.outerHTML})"));process.exitCode=1}).finally(async()=>{if(ws){try{await cdp('Browser.close')}catch{}ws.close()}if(chrome)chrome.kill();server.close()});
