// Ordered blocks. All user-entered content is written with DOM text APIs.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const el=(tag,cls,t)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(t!=null)e.textContent=t;return e};
const btn=(t,fn,label)=>{const b=el('button',null,t);b.type='button';b.onclick=fn;if(label)b.setAttribute('aria-label',label);return b};
const types={text:'Szöveg',heading:'Alcím',quote:'Idézet',image:'Kép',gallery:'Képgaléria'};
const photo=()=>({image:'',alt:'',caption:'',credit:''});
const empty=t=>t==='gallery'?{type:t,images:[photo()]}:t==='image'?{type:t,...photo()}:{type:t,text:'',...(t==='quote'?{credit:''}:{})};
window.HJArticleBlocks=function({upload,change,status}){
 const list=$('hj-block-list'),count=$('hj-block-count'),toolbar=document.querySelector('.hj-block-toolbar');
 let blocks=[],drag=null,locked=false;
 const photos=()=>blocks.reduce((n,b)=>n+(b.type==='image'?1:b.type==='gallery'?b.images.length:0),0);
 const totalText=()=>blocks.filter(b=>['text','heading','quote'].includes(b.type)&&b.text.trim()).map(b=>b.text.trim()+(b.type==='quote'&&b.credit.trim()?' — '+b.credit.trim():'')).join('\n\n').length;
 function tally(){count.textContent=blocks.length+'/40 blokk · '+photos()+'/30 kép · '+totalText().toLocaleString('hu')+'/12 000 karakter'}
 function dirty(){change();tally()}
 function field(label,obj,key,max,multi=false,placeholder=''){
   const wrap=el('label',null,label),input=el(multi?'textarea':'input');
   input.maxLength=max;input.value=obj[key]||'';input.placeholder=placeholder;
   if(multi)input.rows=4;
   input.addEventListener('input',()=>{obj[key]=input.value;dirty()});wrap.append(input);return wrap;
 }
 function move(from,to){
   if(locked||from===to||to<0||to>=blocks.length)return;
   const [b]=blocks.splice(from,1);blocks.splice(to,0,b);dirty();render();list.children[to]?.querySelector('.hj-block-handle')?.focus();
 }
 function photoFields(p,index,remove){
   const wrap=el('div','hj-photo-fields');
   const head=el('div','hj-photo-head'),preview=el('div','hj-photo-preview');
   if(p.image){const img=el('img');img.src='/api/admin/editor/images/'+p.image;img.alt=p.alt||'Feltöltött kép';preview.append(img)}
   else preview.append(el('span','hint','Nincs kép'));
   const select=el('label',null,p.image?'Kép cseréje':'Kép feltöltése'),input=el('input');input.type='file';input.accept='image/*';select.append(input);
   input.addEventListener('change',async()=>{
     const file=input.files[0];if(!file||locked)return;
     try{const id=await upload(file);if(id!==p.image){p.rights={};p.credit='';p.caption='';p.alt=''}p.image=id;dirty();render()}catch(e){status(e.message);input.value=''}
   });
   head.append(preview,select);wrap.append(head);
   const fields=el('div','hj-news-fields');
   fields.append(field('Alternatív szöveg',p,'alt',200,false,'A kép rövid leírása'),field('Képaláírás',p,'caption',300,false,'A kép alatt jelenik meg'),field('Fotó / forrás',p,'credit',300,false,'Fotós vagy forrás'));
   wrap.append(fields);
   if(!p.rights)p.rights={};
   const rights=window.HJImageRights.panel(p.rights,()=>p.credit,dirty);
   fields.lastElementChild.querySelector('input').addEventListener('input',()=>rights.invalidate());
   wrap.append(rights);
   if(remove)wrap.append(remove);
   return wrap;
 }
 function render(){
   list.replaceChildren();
   blocks.forEach((b,i)=>{
     const card=el('section','hj-edit-block');card.dataset.index=i;
     const row=el('div','hj-block-head'),label=el('div','hj-block-label');
     const handle=btn('⠿',()=>{},'Blokk '+(i+1)+' húzása');handle.className='hj-block-handle';handle.draggable=!locked;
     handle.addEventListener('dragstart',e=>{if(locked){e.preventDefault();return}drag=i;e.dataTransfer.setData('text/plain',String(i));e.dataTransfer.effectAllowed='move';card.classList.add('hj-dragging')});
     handle.addEventListener('dragend',()=>{drag=null;list.querySelectorAll('.hj-drop,.hj-dragging').forEach(x=>x.classList.remove('hj-drop','hj-dragging'))});
     card.addEventListener('dragover',e=>{if(drag!==null&&!locked){e.preventDefault();card.classList.add('hj-drop');e.dataTransfer.dropEffect='move'}});
     card.addEventListener('dragleave',e=>{if(!card.contains(e.relatedTarget))card.classList.remove('hj-drop')});
     card.addEventListener('drop',e=>{if(drag===null||locked)return;e.preventDefault();const from=drag;drag=null;move(from,i);list.querySelectorAll('.hj-drop,.hj-dragging').forEach(x=>x.classList.remove('hj-drop','hj-dragging'))});
     label.append(handle,el('strong',null,(i+1)+'. '+types[b.type]));
     const actions=el('div','hj-block-actions'),up=btn('↑',()=>move(i,i-1),'Fel: '+types[b.type]),down=btn('↓',()=>move(i,i+1),'Le: '+types[b.type]);
     up.disabled=i===0;down.disabled=i===blocks.length-1;
     const remove=btn('Törlés',()=>{if(locked)return;if(!confirm('Törlöd ezt a blokkot?'))return;blocks.splice(i,1);dirty();render()},'Blokk törlése');remove.className='danger';
     actions.append(up,down,remove);row.append(label,actions);card.append(row);
     if(b.type==='text'||b.type==='heading'||b.type==='quote'){
       card.append(field(b.type==='heading'?'Alcím':b.type==='quote'?'Idézet szövege':'Bekezdés',b,'text',b.type==='heading'?180:12000,b.type!=='heading',b.type==='heading'?'Írj alcímet…':b.type==='quote'?'Idézet idézőjelek nélkül…':'Írj ide…'));
       if(b.type==='quote')card.append(el('p','hint','Az idézőjeleket a cikkoldal automatikusan hozzáadja.'),field('Kitől származik az idézet?',b,'credit',300));
     }else if(b.type==='image')card.append(photoFields(b,i));
     else if(b.type==='gallery'){
       b.images.forEach((p,j)=>{
         const item=el('div','hj-gallery-edit-item'),tools=el('div','hj-block-head'),buttons=el('div','hj-block-actions');
         function shift(d){if(locked)return;const [x]=b.images.splice(j,1);b.images.splice(j+d,0,x);dirty();render()}
         const u=btn('↑',()=>shift(-1),'Galériakép előrébb'),d=btn('↓',()=>shift(1),'Galériakép hátrébb');
         u.disabled=j===0;d.disabled=j===b.images.length-1;
         buttons.append(u,d,btn('Eltávolítás',()=>{if(locked)return;if(!confirm('Eltávolítod a képet a galériából?'))return;b.images.splice(j,1);dirty();render()},'Galériakép eltávolítása'));
         tools.append(el('strong',null,'Kép '+(j+1)),buttons);item.append(tools,photoFields(p,j));card.append(item);
       });
       const add=btn('＋ Kép a galériához',()=>{if(locked||b.images.length>=10||photos()>=30)return;b.images.push(photo());dirty();render()});
       add.disabled=b.images.length>=10||photos()>=30;card.append(add);
     }
     list.append(card);
   });
   toolbar.querySelectorAll('button').forEach(b=>b.disabled=locked||blocks.length>=40||(['image','gallery'].includes(b.dataset.addBlock)&&photos()>=30));
   if(locked)list.querySelectorAll('button,input,textarea,select').forEach(e=>e.disabled=true);
   tally();
 }
 toolbar.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
   if(locked||blocks.length>=40)return;
   const t=b.dataset.addBlock;if(['image','gallery'].includes(t)&&photos()>=30)return;
   blocks.push(empty(t));dirty();render();const item=list.lastElementChild;item?.scrollIntoView({block:'nearest'});item?.querySelector('textarea,input')?.focus();
 }));
 return {
   open(n){blocks=Array.isArray(n?.blocks)?JSON.parse(JSON.stringify(n.blocks)):[{type:'text',text:n?.summary||''}];render()},
   lock(v){locked=v;if(v){list.querySelectorAll('button,input,textarea,select').forEach(e=>e.disabled=true);toolbar.querySelectorAll('button').forEach(e=>e.disabled=true);list.querySelectorAll('.hj-block-handle').forEach(e=>e.draggable=false)}else render()},
   data(){
     if(totalText()>12000)throw Error('A cikk szövege legfeljebb 12 000 karakter lehet.');
     for(const b of blocks){if(b.type==='image'&&!b.image||b.type==='gallery'&&(!b.images.length||b.images.some(p=>!p.image)))throw Error('Tölts fel képet minden képblokkhoz, vagy távolítsd el az üres képhelyeket.')}
     return JSON.parse(JSON.stringify(blocks));
   }
 };
};
})();
