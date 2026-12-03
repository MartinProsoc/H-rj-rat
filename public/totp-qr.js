// Local QR encoder: QR Model 2, version 5-L, byte mode, mask 0.
// Only short ASCII otpauth URIs are accepted. No network calls.
(function(){
'use strict';
function mul(a,b){let r=0;while(b){if(b&1)r^=a;b>>>=1;a=(a<<1)^((a&128)?0x11d:0)}return r}
function matrix(value){
 if(typeof value!=='string'||value.length>106||!/^[\x20-\x7e]+$/.test(value))throw Error('A QR-kódhoz túl hosszú vagy érvénytelen kulcs.');
 const bits=[];
 const append=(n,width)=>{for(let i=width-1;i>=0;i--)bits.push((n>>>i)&1)};
 append(4,4);append(value.length,8);for(let i=0;i<value.length;i++)append(value.charCodeAt(i),8);
 append(0,Math.min(4,864-bits.length));while(bits.length%8)bits.push(0);
 const data=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>(a<<1)|b,0));
 for(let i=0;data.length<108;i++)data.push(i%2?17:236);
 let gen=[1],root=1;
 for(let i=0;i<26;i++){const next=Array(gen.length+1).fill(0);for(let j=0;j<gen.length;j++){next[j]^=gen[j];next[j+1]^=mul(gen[j],root)}gen=next;root=mul(root,2)}
 const ecc=Array(26).fill(0);
 for(const d of data){const factor=d^ecc.shift();ecc.push(0);for(let j=0;j<26;j++)ecc[j]^=mul(gen[j+1],factor)}
 const words=data.concat(ecc),size=37;
 const m=Array.from({length:size},()=>Array(size).fill(false)),reserved=Array.from({length:size},()=>Array(size).fill(false));
 function set(x,y,v){if(x<0||y<0||x>=size||y>=size)return;m[y][x]=!!v;reserved[y][x]=true}
 for(let i=0;i<size;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
 for(const [cx,cy] of [[3,3],[size-4,3],[3,size-4]])for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){const d=Math.max(Math.abs(x),Math.abs(y));set(cx+x,cy+y,d!==2&&d!==4)}
 for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)set(30+x,30+y,Math.max(Math.abs(x),Math.abs(y))!==1);
 const format=0x77c4,bit=i=>(format>>>i)&1;
 for(let i=0;i<=5;i++)set(8,i,bit(i));
 set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));
 for(let i=9;i<15;i++)set(14-i,8,bit(i));
 for(let i=0;i<8;i++)set(size-1-i,8,bit(i));
 for(let i=8;i<15;i++)set(8,size-15+i,bit(i));
 set(8,size-8,true);
 let pos=0;
 for(let right=size-1;right>=1;right-=2){
  if(right===6)right=5;
  for(let vertical=0;vertical<size;vertical++){
   const y=((right+1)&2)===0?size-1-vertical:vertical;
   for(let j=0;j<2;j++){const x=right-j;if(reserved[y][x])continue;
    const raw=pos<words.length*8?((words[pos>>>3]>>>(7-(pos&7)))&1):0;pos++;
    m[y][x]=!!(raw^((x+y)%2===0?1:0));
   }
  }
 }
 if(pos!==1079)throw Error('QR-kód mérethiba.');
 return m;
}
function draw(canvas,value){
 const m=matrix(value),ctx=canvas.getContext('2d'),scale=5;
 canvas.width=canvas.height=(m.length+8)*scale;
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#000';
 for(let y=0;y<m.length;y++)for(let x=0;x<m.length;x++)if(m[y][x])ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale);
}
window.HJTotpQR={matrix,draw};
})();