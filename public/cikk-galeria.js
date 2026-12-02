// Progressive enhancement: swipe/scroll works even without JavaScript.
(function(){
'use strict';
document.querySelectorAll('.hj-gallery').forEach(g=>{
 const track=g.querySelector('.hj-gallery-track'),prev=g.querySelector('[data-gallery-prev]'),next=g.querySelector('[data-gallery-next]'),count=g.querySelector('[data-gallery-count]');
 const slides=[...track.children];if(slides.length<2)return;
 let index=0,frame=0;
 function update(){
   const left=track.getBoundingClientRect().left;
   index=slides.reduce((best,s,i)=>Math.abs(s.getBoundingClientRect().left-left)<Math.abs(slides[best].getBoundingClientRect().left-left)?i:best,0);
   prev.disabled=index===0;next.disabled=index===slides.length-1;count.textContent=(index+1)+' / '+slides.length;
 }
 function go(i){const slide=slides[Math.max(0,Math.min(slides.length-1,i))];track.scrollTo({left:track.scrollLeft+slide.getBoundingClientRect().left-track.getBoundingClientRect().left,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
 prev.addEventListener('click',()=>go(index-1));next.addEventListener('click',()=>go(index+1));
 track.addEventListener('scroll',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update)},{passive:true});
 track.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(index+(e.key==='ArrowRight'?1:-1))}});
 g.querySelector('.hj-gallery-controls').hidden=false;update();
});
})();
