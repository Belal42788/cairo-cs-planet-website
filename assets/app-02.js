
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

  /* Bilal 2027-01-02: on desktop the playlists page shows the filtering
     itself, in one row above the playlists, with no filter button.
     The same panel element moves into <main> there (its selects keep
     their listeners and values) and returns to the search dock on the
     phone, in the other sections, on detail pages, and while searching,
     where the funnel button opens it as before. It sits in the page
     flow, not in the sticky search bar, so scrolling keeps the slim
     sticky search instead of a permanent filter block over the cards. */
  const panel=document.getElementById('filtersPanel');
  const main=document.getElementById('subjects');
  const desktop=matchMedia('(min-width:861px)');
  function placePanel(){
    const tab=document.body.dataset.tab;
    const host=tab==='playlists'?document.getElementById('playlists'):main;
    const inline=desktop.matches&&host&&panel
      &&(!tab||tab==='subjects'||tab==='playlists')
      &&!document.body.classList.contains('searching')
      &&!document.body.classList.contains('subject-open')
      &&!document.body.classList.contains('doctor-open')
      &&!document.body.classList.contains('video-open')
      &&!document.body.classList.contains('transcript-open');
    document.body.classList.toggle('filters-inline-on',!!inline);
    if(inline){
      setOpen(false);
      panel.classList.add('filters-inline');
      if(panel.parentElement!==host)
        host.insertBefore(panel,host.firstElementChild.nextSibling);
    }else if(panel&&panel.parentElement!==bar){
      panel.classList.remove('filters-inline');
      bar.appendChild(panel);
    }
  }
  new MutationObserver(placePanel)
    .observe(document.body,{attributes:true,attributeFilter:['data-tab','class']});
  if(desktop.addEventListener)desktop.addEventListener('change',placePanel);
  addEventListener('load',placePanel);
  placePanel();
})();
