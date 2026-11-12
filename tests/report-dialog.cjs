const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
// Small DOM double: exercise event handlers and requests without a browser dependency.
class Element{
  constructor(tag,cls='',text=''){Object.assign(this,{tag,className:cls,textContent:text,children:[],listeners:{},attributes:{},dataset:{},hidden:false,value:'',isConnected:true});this.classList={add:c=>this.className+=' '+c};}
  appendChild(e){this.children.push(e);e.parent=this;return e}
  append(...es){es.forEach(e=>this.appendChild(e))}
  prepend(e){this.children.unshift(e);e.parent=this}
  after(e){this.parent.appendChild(e)}
  remove(){this.parent.children=this.parent.children.filter(e=>e!==this)}
  setAttribute(k,v){this.attributes[k]=v}
  addEventListener(k,fn){this.listeners[k]=fn}
  fire(k){this.listeners[k]?.({preventDefault(){}})}
  focus(){document.activeElement=this}
  showModal(){this.open=true}
  close(){this.open=false;this.fire('close')}
  querySelectorAll(selector){const all=this.children.flatMap(e=>[e,...e.querySelectorAll('*')]);return all.filter(e=>selector==='*'||(selector[0]==='.'?(e.className||'').split(' ').includes(selector.slice(1)):e.tag===selector))}
  querySelector(s){return this.querySelectorAll(s)[0]}
}
const document={body:new Element('body'),getElementById(id){return this.body.querySelectorAll('*').find(e=>e.id===id)},createTextNode:t=>new Element('#text','',t)};
const h=(...args)=>new Element(...args),payloads=[];
let user={id:'u1'},failure=false,pending=null;
const HJ={me:()=>pending||Promise.resolve(user),loginUrl:hash=>'/belepes.html?next='+encodeURIComponent(hash),api:async(url,options)=>{if(failure)throw Error('Hálózati hiba');payloads.push({url,...options})}};
const context={window:{},document,HJ,HJMap:{h,drawMap(){}},localStorage:{getItem(){},setItem(){}},location:{origin:'https://hirjarat.hu'},URL};
for(const id of ['legend','map','m-a','m-b']){const e=h('div');e.id=id;e.appendChild(h('h3'));document.body.appendChild(e)}
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/olvaso.js'),'utf8'),context);
const enhance=()=>context.window.HJReader.enhance({lines:[],stations:[]},'2026-11',[{id:'a',name:'Első hír'},{id:'b',name:'Második hír'}],{mem:{}});
const tick=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 enhance();
 const dialog=document.getElementById('newsReportDialog'),form=dialog.querySelector('form'),text=dialog.querySelector('textarea'),send=form.querySelector('button'),login=dialog.querySelector('a');
 const result=dialog.querySelectorAll('p').find(e=>e.attributes.role==='status');
 const a=document.getElementById('m-a').querySelector('.report-button'),b=document.getElementById('m-b').querySelector('.report-button');
 assert.equal(a.attributes['aria-haspopup'],'dialog');assert(a.attributes['aria-label'].includes('Első hír'));
 a.fire('click');await tick();assert(dialog.open);assert.equal(document.activeElement,text);assert.equal(text.maxLength,1000);
 text.value='  Hibás forrás  ';form.fire('submit');await tick();
 assert.deepEqual(JSON.parse(JSON.stringify(payloads[0])),{url:'/api/news-reports',method:'POST',body:{edition:'2026-11',station:'a',body:'Hibás forrás'}});
 assert(result.textContent.includes('Köszönjük'));assert.equal(text.value,'');
 dialog.close();assert.equal(document.activeElement,a);
 b.fire('click');await tick();failure=true;text.value='Másik hiba';form.fire('submit');await tick();
 assert.equal(result.textContent,'Hálózati hiba');assert.equal(text.value,'Másik hiba');assert.equal(send.disabled,false);
 failure=false;form.fire('submit');await tick();assert.equal(payloads[1].body.station,'b');
 dialog.close();user=null;a.fire('click');await tick();assert.equal(form.hidden,true);assert.equal(login.hidden,false);assert(login.href.includes('%23m-a'));
 dialog.close();let resolve;pending=new Promise(r=>resolve=r);a.fire('click');dialog.close();pending=null;b.fire('click');await tick();resolve({id:'late'});await tick();
 assert.equal(form.hidden,true,'Stale auth response must not expose another report form');
 dialog.close();enhance();assert.equal(document.body.querySelectorAll('dialog').length,1,'Edition changes replace the shared dialog');
 console.log('Report dialog: modal lifecycle, focus, station payloads, errors/retry, signed-out and stale auth states passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
