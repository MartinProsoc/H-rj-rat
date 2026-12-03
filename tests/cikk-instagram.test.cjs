const test=require('node:test');
const assert=require('node:assert/strict');
const {wrap,fitted,render}=require('../public/cikk-instagram.js');
function mock(){
 const drawn=[];
 const ctx={font:'800 30px Arial',measureText(s){return {width:Array.from(s).length*Number(this.font.match(/(\d+)px/)[1])*.57}},fillText(s,x,y){drawn.push({s,x,y,size:Number(this.font.match(/(\d+)px/)[1])})}};
 for(const k of ['fillRect','beginPath','arc','stroke','fill','moveTo','lineTo','drawImage'])ctx[k]=()=>{};
 return {canvas:{getContext:()=>ctx},ctx,drawn};
}
test('long words fit and preserve all characters',()=>{
 const {ctx}=mock(),word='Á'.repeat(180);
 const lines=wrap(ctx,word,936);
 assert.equal(lines.join(''),word);
 assert.ok(lines.every(x=>ctx.measureText(x).width<=936));
 const heading=fitted(ctx,word,936,5,66,42,true,280);
 assert.ok(heading.lines.length*Math.ceil(heading.size*1.07)<=280);
});
test('photo and text-only cards have correct dimensions and headline stays above footer',()=>{
 for(const photo of [null,{naturalWidth:1600,naturalHeight:900}]){
  const {canvas,drawn}=mock();
  const title='Á'.repeat(180);
  render(canvas,{title,summary:'Összefoglaló '.repeat(60),author:'Teszt Szerző',credit:'Fotós',date:'2026. december 3.',source:'example.com'},photo);
  assert.equal(canvas.width,1080);assert.equal(canvas.height,1350);
  assert.ok(drawn.filter(x=>x.s.startsWith('Á')).every(x=>x.y+x.size<1110));
  assert.ok(drawn.some(x=>x.s==='Szerző: Teszt Szerző'));
  assert.ok(drawn.some(x=>x.s==='Forrás: example.com'));
  assert.ok(drawn.every(x=>x.y+x.size<=1350));
 }
});
