
/* Search dock (Bilal 2026-12-31): the SAME hero search element sticks
   fixed under the top bar (14px gap) the moment scrolling brings its
   slot to that line, stays while scrolling past, and returns to the
   hero when scrolled back up. Slot keeps its height, so no jump. */
(function(){
  const slot=document.getElementById('searchSlot'), dock=document.getElementById('searchDock');
  if(!slot||!dock)return;
  function stickLine(){
    const barH=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h'))||60;
    const gap=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--search-gap'))||14;
    return barH+gap;
  }
  function update(){
    const on=!document.body.classList.contains('doctor-open')&&!document.body.classList.contains('subject-open')
      && ((document.body.dataset.tab&&document.body.dataset.tab!=='subjects')
          || slot.getBoundingClientRect().top<=stickLine());
    dock.classList.toggle('docked',on);
  }
  let ticking=false;
  addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(()=>{ticking=false;update();});}},{passive:true});
  addEventListener('resize',update);
  addEventListener('doctor-route',update);
  new MutationObserver(update).observe(document.body,{attributes:true,attributeFilter:['data-tab','class']});
  update();
})();
