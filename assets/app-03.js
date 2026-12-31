
/* Back-to-top (Bilal 2026-12-30): shows after scrolling down, smooth to top. */
(function(){
  const btn=document.getElementById('toTopBtn');
  function update(){btn.classList.toggle('show',scrollY>600);}
  btn.addEventListener('click',()=>{
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollTo({top:0,behavior:reduce?'auto':'smooth'});
  });
  addEventListener('scroll',update,{passive:true});
  const hero=document.getElementById('top');
  if(hero&&'IntersectionObserver' in window)new IntersectionObserver(es=>{btn.classList.toggle('show',!es[0].isIntersecting||scrollY>600);}).observe(hero);
  update();
})();
