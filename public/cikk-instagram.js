(function(){
'use strict';
const W=1080,H=1350,X=72,TW=936;
const clean=v=>String(v||'').replace(/\s+/g,' ').trim();
function wrap(ctx,value,width){
 const lines=[];let line='';
 for(const word of clean(value).split(' ')){
   if(!word)continue;
   if(line&&ctx.measureText(line+' '+word).width>width){lines.push(line);line=''}
   if(ctx.measureText(word).width<=width){line=line?line+' '+word:word;continue}
   for(const c of Array.from(word)){if(line&&ctx.measureText(line+c).width>width){lines.push(line);line=''}line+=c}
 }
 if(line)lines.push(line);return lines;
}
function limit(ctx,lines,width,max){
 if(lines.length<=max)return lines;
 const result=lines.slice(0,max),last=Array.from(result[max-1]);while(last.length&&ctx.measureText(last.join('')+'…').width>width)last.pop();result[max-1]=last.join('')+'…';return result;
}
const font=(weight,size,display=false)=>weight+' '+size+'px '+(display?'"Barlow Condensed","Arial Narrow",sans-serif':'Barlow,Arial,sans-serif');
function fitted(ctx,value,width,max,start,min,display=true,maxHeight=Infinity){
 for(let size=start;size>=min;size-=2){ctx.font=font(800,size,display);const lines=wrap(ctx,value,width);if(lines.length<=max&&lines.length*Math.ceil(size*1.07)<=maxHeight)return {size,lines}}
 ctx.font=font(800,min,display);return {size:min,lines:limit(ctx,wrap(ctx,value,width),width,max)};
}
function print(ctx,lines,x,y,step){for(const line of lines){ctx.fillText(line,x,y);y+=step}return y}
function render(canvas,data,photo){
 canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('A böngésző nem tud képet készíteni.');
 ctx.textBaseline='top';ctx.fillStyle='#F4F1EA';ctx.fillRect(0,0,W,H);
 ctx.fillStyle='#16181D';ctx.fillRect(0,0,W,150);
 ctx.strokeStyle='#F4F1EA';ctx.lineWidth=7;ctx.beginPath();ctx.arc(103,75,31,0,Math.PI*2);ctx.stroke();
 ctx.fillStyle='#F4F1EA';ctx.font=font(800,31,true);ctx.textAlign='center';ctx.fillText('H',103,57);ctx.textAlign='left';
 ctx.font=font(800,62,true);ctx.fillText('HÍRJÁRAT',152,41);
 ctx.fillStyle='#EDB800';ctx.fillRect(0,150,W,10);
 ctx.fillStyle='#005CA5';ctx.font=font(800,28);const category=limit(ctx,wrap(ctx,clean(data.category||'Hírek').toLocaleUpperCase('hu'),TW),TW,1);
 print(ctx,category,X,191,34);
 let titleY=270,summaryBottom=1070;
 if(photo){
   const y=241,h=460;
   ctx.fillStyle='#16181D';ctx.fillRect(X,y,TW,h);
   const ratio=Math.min(TW/photo.naturalWidth,h/photo.naturalHeight),w=photo.naturalWidth*ratio,hh=photo.naturalHeight*ratio;
   ctx.drawImage(photo,X+(TW-w)/2,y+(h-hh)/2,w,hh);
   ctx.font=font(600,24);ctx.fillStyle='#5A5E66';
   print(ctx,limit(ctx,wrap(ctx,'Fotó: '+data.credit,TW),TW,3),X,713,27);
   titleY=813;
 }else{
   // Graphic transit motif, not a purported map of the event.
   ctx.strokeStyle='#005CA5';ctx.lineWidth=14;ctx.beginPath();ctx.moveTo(X,240);ctx.lineTo(760,240);ctx.lineTo(815,295);ctx.lineTo(1008,295);ctx.stroke();
   ctx.fillStyle='#F4F1EA';ctx.beginPath();ctx.arc(760,240,19,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#16181D';ctx.lineWidth=6;ctx.stroke();
   titleY=330;
 }
 const heading=fitted(ctx,data.title,TW,photo?5:6,photo?66:92,photo?42:50,true,photo?280:600);
 ctx.font=font(800,heading.size,true);ctx.fillStyle='#16181D';
 const end=print(ctx,heading.lines,X,titleY,Math.ceil(heading.size*1.07));
 if(!photo){
   const y=end+32;ctx.fillStyle='#EDB800';ctx.fillRect(X,y,94,8);
   ctx.font=font(500,36);ctx.fillStyle='#3A3E46';
   const room=Math.max(0,Math.floor((summaryBottom-y-36)/46));
   if(room)print(ctx,limit(ctx,wrap(ctx,data.summary,TW),TW,Math.min(room,5)),X,y+32,46);
 }
 ctx.fillStyle='#16181D';ctx.fillRect(0,1110,W,240);
 ctx.fillStyle='#F4F1EA';ctx.font=font(700,28);
 print(ctx,limit(ctx,wrap(ctx,'Szerző: '+(data.author||'Hírjárat'),TW),TW,2),X,1136,33);
 ctx.font=font(500,25);ctx.fillStyle='#D2CDC3';print(ctx,limit(ctx,wrap(ctx,data.date||'',TW),TW,1),X,1208,30);
 if(data.source){ctx.font=font(500,23);print(ctx,limit(ctx,wrap(ctx,'Forrás: '+data.source,TW),TW,1),X,1240,26)}
 ctx.fillStyle='#EDB800';ctx.font=font(800,34,true);ctx.fillText('A TELJES CIKK: HIRJARAT.HU',X,1282);
 ctx.textAlign='right';ctx.fillText('→',1008,1282);ctx.textAlign='left';
 return canvas;
}
if(typeof module!=='undefined'&&module.exports)module.exports={wrap,limit,fitted,render};
if(typeof document==='undefined')return;
const trigger=document.getElementById('hj-instagram-open'),dialog=document.getElementById('hj-instagram-dialog');
if(!trigger||!dialog)return;
const preview=document.getElementById('hj-instagram-preview'),download=document.getElementById('hj-instagram-download'),share=document.getElementById('hj-instagram-share'),status=document.getElementById('hj-instagram-status'),toggle=document.getElementById('hj-instagram-photo');
const data={...trigger.dataset,title:document.querySelector('.hj-article-header h1').textContent};
let version=0,file=null;
async function generate(){
 const current=++version;file=null;preview.hidden=download.hidden=share.hidden=true;status.textContent='Kártya készítése…';
 try{
   if(document.fonts?.load)await Promise.all([document.fonts.load(font(800,66,true)),document.fonts.load(font(700,28)),document.fonts.load(font(500,36)),document.fonts.load(font(800,28))]).catch(()=>{});
   let photo=null,warning='';
   if(toggle.checked&&/^\/api\/news-image\/[a-f0-9]{64}$/.test(data.photo||'')){
     try{photo=new Image();photo.src=data.photo;await photo.decode()}catch{photo=null;warning='A fotó nem tölthető be, szöveges kártya készült.'}
   }
   if(current!==version||!dialog.open)return;
   const canvas=render(document.createElement('canvas'),data,photo),url=canvas.toDataURL('image/png');
   preview.src=url;preview.hidden=false;download.href=url;download.download='hirjarat-instagram.png';download.hidden=false;
   status.textContent=warning||'1080 × 1350 px · PNG · Instagram-poszt';
   if(canvas.toBlob&&typeof File==='function')canvas.toBlob(blob=>{
     if(!blob||current!==version||!dialog.open)return;
     file=new File([blob],download.download,{type:'image/png'});
     try{share.hidden=!(navigator.share&&navigator.canShare?.({files:[file]}))}catch{share.hidden=true}
   },'image/png');
 }catch{if(current===version)status.textContent='A kép nem készíthető el ebben a böngészőben.'}
}
trigger.addEventListener('click',()=>{if(!dialog.open){dialog.showModal();generate()}});
document.getElementById('hj-instagram-close').addEventListener('click',()=>dialog.close());
toggle.addEventListener('change',generate);
dialog.addEventListener('close',()=>{version++;file=null;preview.removeAttribute('src');download.removeAttribute('href');trigger.focus()});
share.addEventListener('click',async()=>{if(!file)return;try{await navigator.share({files:[file],title:data.title})}catch(e){if(e.name!=='AbortError')status.textContent='A megosztás nem sikerült. Használd a PNG-letöltést.'}});
if(location.hash==='#instagram')trigger.click();
})();
