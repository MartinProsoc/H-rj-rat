// Függőség nélküli böngészős ellenőrzés: node tests/olvasas.test.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const publicDir=path.resolve(__dirname,'../public');
const output=path.resolve(__dirname,'../../output/reader-check');
fs.mkdirSync(output,{recursive:true});
let mode='normal';
const station=(id,date,x,y)=>({id,name:'Hír '+id,date,summary:'Rövid összefoglaló ékezetekkel: ő, ű. Ez a hír a havi térképen is megtalálható.',source:'Tesztforrás https://example.com/hir',x,y});
function editions(){
 const first=station('elso','Nov. 2.',180,220),second=station('masodik','Nov. 12.',450,470),last=station('utolso','Nov. 24.',800,720);
 if(mode==='long'){first.name='Hosszú ékezetes cím '.repeat(40);first.summary='Hosszú összefoglaló '.repeat(100);first.source='https://example.com/'+ 'a'.repeat(2000)}
 const stations=mode==='empty'?[]:mode==='single'?[first]:[last,first,second,{...station('draft','Nov. 1.',100,100),draft:true}];
 const ed={year:2026,month:'November',title:'November vonalai',stations,lines:[{id:'g',name:'Gazdaság',code:'G',color:'#005CA5',stops:['elso','masodik','utolso']}]};
 return {editions:mode==='empty'?{}:{'2026-11':ed,'2026-10':{...ed,month:'Október',stations:[station('okt','Okt. 4.',500,400)],lines:[]}}};
}
const csp=fs.readFileSync(path.join(publicDir,'_headers'),'utf8').match(/Content-Security-Policy: (.+)/)[1].trim();
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');let data;
 if(url.pathname==='/api/terkep')data=editions();
 else if(url.pathname==='/api/me')data={user:null};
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
async function load(suffix=''){await cdp('Page.navigate',{url:base+suffix});await until("document.querySelectorAll(':is(#cards,#explorerStoryBody) > .card').length>0");await delay(150)}
async function screenshot(name){const r=await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});fs.writeFileSync(path.join(output,name),Buffer.from(r.data,'base64'))}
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
 await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'light'}]});
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await load();
 assert.equal(await evaluate("typeof HJReader.enhance==='function' && typeof HJJourney.setup==='function'"),true,'A meglévő olvasói funkciók megmaradnak');
 assert.equal(await evaluate("document.querySelectorAll('.report-button').length"),3,'A hibajelzés minden hírnél megmarad');
 assert.equal(await evaluate("document.querySelectorAll(':is(#cards,#explorerStoryBody) > .card').length"),3,'A piszkozat rejtve marad');
 await click('.reader-tools > button');
 await delay(250);
 assert.equal(await evaluate('HJJourney.isActive()'),true,'A vezetett olvasás bekapcsolva marad az indítás után');
 assert.equal(await evaluate("document.querySelector('#explorerStory').contains(document.activeElement)"),true,'Indítás után a fókusz a látható hírpanelen belül marad');
 assert.equal(await evaluate("document.querySelector(':is(#cards,#explorerStoryBody) > .card:not([hidden])').id"),'m-elso');
 assert.equal(await evaluate("document.querySelector('#explorerPrev').disabled"),true);
 assert.equal(await evaluate("document.querySelector('.reader-map .reader-current').dataset.station"),'elso');
 assert.equal(await evaluate("document.querySelector('.reader-tools > button').getAttribute('aria-expanded')"),'true');
 await screenshot('mobil-vezetes.png');
 await click('.topic-filter[data-line="g"]');
 assert.equal(await evaluate("document.querySelector('.reader-panel').hidden"),true,'A témaválasztás kilép a vezetett nézetből');
 await click('.reader-tools > button');
 assert.equal(await evaluate(`document.querySelector('.topic-filter[data-line=""]').getAttribute('aria-pressed')`),'true');
 await click('#explorerNext');
 assert.equal(await evaluate("document.querySelector(':is(#cards,#explorerStoryBody) > .card:not([hidden])').id"),'m-masodik');
 assert.equal(await evaluate('location.hash'),'#m-masodik');
 await click('#explorerNext');
 assert.equal(await evaluate("document.querySelector('#explorerNext').textContent"),'Befejezés');
 assert.equal(await evaluate("document.querySelector('#explorerNext').disabled"),false,'Az utolsó hírnél a látható Befejezés gomb használható');
 await click('#explorerNext');
 assert.equal(await evaluate('HJJourney.isActive()'),false,'A látható Befejezés gomb lezárja az utazást');
 assert.equal(await evaluate("document.querySelectorAll(':is(#cards,#explorerStoryBody) > .card:not([hidden])').length"),3);
 await load('/?ho=2026-11#m-masodik');await click('.reader-tools > button');
 assert.equal(await evaluate("document.querySelector(':is(#cards,#explorerStoryBody) > .card:not([hidden])').id"),'m-masodik','Mélylinkről folytat');
 await click('#zoomBtn');await click('#zoomBox a[href="#m-utolso"]');await until("document.querySelector(':is(#cards,#explorerStoryBody) > .card:not([hidden])').id==='m-utolso'");
 assert.equal(await evaluate("document.querySelector('#zoom').hidden"),true,'Nagyítóból is a kiválasztott hírre lép');
 await evaluate("location.hash='m-elso'");await until("document.querySelector(':is(#cards,#explorerStoryBody) > .card:not([hidden])').id==='m-elso'");
 await evaluate("document.querySelector('#months').value='2026-10';document.querySelector('#months').dispatchEvent(new Event('change'))");
 assert.equal(await evaluate("document.querySelector('#cards').classList.contains('reader-active')"),false,'Hónapváltás visszaállítja a listát');
 assert.equal(await evaluate("document.querySelectorAll('.reader-tools').length"),1);
 await load();
 await evaluate("document.querySelector('.share-card-btn').focus();document.querySelector('.share-card-btn').click()");
 await until("document.querySelector('#share-preview').naturalWidth===1080 && !document.querySelector('#share-preview').hidden");
 assert.equal(await evaluate("document.querySelector('#share-preview').naturalHeight"),1350);
 assert.equal(await evaluate("new URL(document.querySelector('#share-url').value).hash"),'#m-elso');
 assert.ok(await evaluate("document.querySelector('#share-download').download.endsWith('.png')"));
 await cdp('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:output});await click('#share-download');
 const downloaded=path.join(output,'hirjarat-2026-11-elso.png');for(let i=0;i<100&&!fs.existsSync(downloaded);i++)await delay(30);
 assert.ok(fs.existsSync(downloaded),'A PNG ténylegesen letölthető');assert.equal(fs.readFileSync(downloaded).readUInt32BE(16),1080);
 assert.equal(await evaluate("document.querySelector('.share-dialog').contains(document.activeElement)"),true);
 assert.equal(await evaluate("document.documentElement.scrollWidth<=innerWidth"),true,'Nincs mobilos vízszintes túlcsordulás');
 await screenshot('mobil-megosztas.png');
 const png=await evaluate("document.querySelector('#share-preview').src.split(',')[1]");fs.writeFileSync(path.join(output,'megosztokartya.png'),Buffer.from(png,'base64'));
 await evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.copied=value}}});Array.from(document.querySelectorAll('.share-dialog button')).find(b=>b.textContent==='Link másolása').click()");
 await until("document.querySelector('#share-message').textContent==='Link másolva.'");
 assert.equal(await evaluate('window.copied'),await evaluate("document.querySelector('#share-url').value"));
 await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 await until("!document.querySelector('.share-dialog').open");
 assert.equal(await evaluate("document.activeElement.classList.contains('share-card-btn')"),true,'Bezárás után visszatér a fókusz');
 await evaluate("navigator.share=async data=>{window.shared={title:data.title,text:data.text,file:data.files[0].name}};navigator.canShare=()=>true");
 await click('.share-card-btn');await until("!document.querySelector('#share-native').hidden");await click('#share-native');await until('!!window.shared');
 assert.ok(await evaluate("window.shared.file.endsWith('.png') && window.shared.text.includes('#m-elso')"));
 await evaluate("document.querySelector('.share-dialog').close()");
 mode='long';await load();await click('.share-card-btn');await until("!document.querySelector('#share-download').hidden");
 const longPng=await evaluate("document.querySelector('#share-preview').src.split(',')[1]");fs.writeFileSync(path.join(output,'hosszu-kartya.png'),Buffer.from(longPng,'base64'));
 await evaluate("document.querySelector('.share-dialog').close()");
 await cdp('Emulation.setDeviceMetricsOverride',{width:320,height:740,deviceScaleFactor:1,mobile:true});
 await click('.reader-tools > button');assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Hosszú cím 320px-en is kifér');
 await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'dark'},{name:'prefers-reduced-motion',value:'reduce'}]});
 await screenshot('mobil-sotet.png');
 await cdp('Emulation.setDeviceMetricsOverride',{width:1080,height:800,deviceScaleFactor:1,mobile:false});
 assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Asztali szélességen is kifér');
 mode='single';await load();await click('.reader-tools > button');assert.equal(await evaluate("document.querySelector('#explorerNext').textContent"),'Befejezés');await click('#explorerNext');assert.equal(await evaluate('HJJourney.isActive()'),false);
 mode='empty';await cdp('Page.navigate',{url:base});await until("document.querySelector('#title').textContent==='Hamarosan indul az első járat'");assert.equal(await evaluate("document.querySelector('.reader-tools')"),null);
 assert.deepEqual(errors,[],'Nincsen JavaScript-hiba');
 console.log('PASS: vezetés, időrend, mélylink, hónapváltás, egy/üres hónap, PNG, másolás, natív megosztás, fókusz, 320/390px, sötét mód.');
 console.log('Képek: '+output);
})().catch(async e=>{console.error(e);if(ws)try{console.error(await evaluate("({message:document.querySelector('#share-message')?.textContent,open:document.querySelector('.share-dialog')?.open,share:typeof navigator.share,canShare:typeof navigator.canShare})"))}catch{}process.exitCode=1}).finally(async()=>{if(ws){try{await cdp('Browser.close')}catch{}ws.close()}if(chrome)chrome.kill();server.close()});
