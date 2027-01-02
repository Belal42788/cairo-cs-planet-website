
/* Filter icon beside the search box (in the hero / bottom dock): the department /
   year / type dropdowns stay hidden until the funnel is pressed. */
(function(){
  const bar=document.getElementById('searchDock'), btn=document.getElementById('filterBtn');
  const selects=[...bar.querySelectorAll('.filters select')];
  function setOpen(open){
    bar.classList.toggle('filters-open',open);
    btn.setAttribute('aria-expanded',open?'true':'false');
    btn.setAttribute('aria-label',open?'إخفاء فلاتر القسم والسنة والنوع':'إظهار فلاتر القسم والسنة والنوع');
  }
  function markActive(){
    btn.classList.toggle('has-active',selects.some(s=>s.value!=='الكل'));
  }
  btn.addEventListener('click',()=>{const open=!bar.classList.contains('filters-open');setOpen(open);
    /* Bilal 2027-01-02: panel opened below the fold / under the bottom
       nav looked like filters do nothing; bring it fully into view. */
    if(open)requestAnimationFrame(()=>{const panel=document.getElementById('filtersPanel');
      const r=panel.getBoundingClientRect();
      if(r.bottom>innerHeight-8)scrollBy({top:r.bottom-innerHeight+16,behavior:'smooth'});});});
  document.addEventListener('click',e=>{
    if(bar.classList.contains('filters-open')&&!bar.contains(e.target))setOpen(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&bar.classList.contains('filters-open')){setOpen(false);btn.focus();}
  });
  selects.forEach(s=>s.addEventListener('change',markActive));
  markActive();
})();
