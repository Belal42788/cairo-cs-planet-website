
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
  btn.addEventListener('click',()=>setOpen(!bar.classList.contains('filters-open')));
  document.addEventListener('click',e=>{
    if(bar.classList.contains('filters-open')&&!bar.contains(e.target))setOpen(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&bar.classList.contains('filters-open')){setOpen(false);btn.focus();}
  });
  selects.forEach(s=>s.addEventListener('change',markActive));
  markActive();
})();
