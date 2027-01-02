/* UI review fixes 2026-12-31: one search outside hero, grouped results
   replacing content below, bottom-nav links, titles, image alts/thumbs. */
(function(){
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  const norm=s=>(s||'').toLowerCase().replace(/[ً-ٰٟ]/g,'').replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/س(?=\d)/g,'cs').replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(' ').map(w=>w.replace(/^(?:وال|بال|ال)(?=[\u0621-\u064A]{3,})/,'')).join(' ');
  const match=(q,t)=>{const words=norm(q).split(' ').filter(Boolean);if(!words.length)return false;const n=norm(t);return words.every(w=>n.includes(w));};

  /* Arabic subject aliases (2027-01-01): students search «شبكات» not
     "NETWORK". Keyed by course code; CS and س spellings both covered. */
  const ALIAS={'CS101':'جافا برمجة','س101':'جافا برمجة','CS201':'برمجة كائنية اوب جافا','س201':'برمجة كائنية اوب جافا',
  'CS202':'هياكل بيانات تراكيب بيانات','س202':'هياكل بيانات تراكيب بيانات','CS302':'منطق رقمي تصميم رقمي ديجيتال','س302':'منطق رقمي تصميم رقمي ديجيتال',
  'CS303':'هندسة برمجيات رياكت نيتف','CS304':'رسوميات جرافيك كمبيوتر جرافيكس','س304':'رسوميات جرافيك كمبيوتر جرافيكس',
  'CS305':'خوارزميات الجوريزم','س305':'خوارزميات الجوريزم','CS306':'معمارية حاسب تنظيم حاسب اركيتكشر',
  'CS307':'قواعد بيانات داتابيز اوراكل','س307':'قواعد بيانات داتابيز اوراكل','CS308':'قواعد بيانات داتابيز هايبرنيت','س308':'قواعد بيانات داتابيز هايبرنيت',
  'CS309':'تحليل نظم ميرن','س309':'تحليل نظم ميرن','CS316':'هياكل ملفات ملفات','CS317':'نظم موزعة انظمة موزعة',
  'CS401':'شبكات نتورك','س401':'شبكات نتورك','CS402':'تشفير كريبتوجرافي امن معلومات','CS403':'نظرية حساب اوتوماتا',
  'CS406':'محاكاة نمذجة','CS407':'مترجمات كومبايلر','CS408':'ذكاء اصطناعي برولوج','CS411':'نظرية اعداد',
  'CS415':'نظم معلومات ادارية','CS417':'شبكات عصبية','CS426':'اندرويد كوتلن','CS428':'امن شبكات حماية شبكات نتورك سيكيورتي',
  'ر110':'جبر','ر131':'تفاضل حساب','ر132':'تكامل حساب','ر170':'ميكانيكا','ر211':'جبر خطي هندسة','ر212':'جبر خطي جبر مجرد',
  'ر213':'رياضيات متقطعة ديسكريت نظرية رسوم توافقيات','Math213':'رياضيات متقطعة ديسكريت نظرية رسوم توافقيات',
  'ر231':'تفاضل متعدد تحليلية حساب متقدم','ر232':'مبادئ تحليل رياضي','ر241':'معادلات تفاضلية',
  'ر271':'ميكانيكا استاتيكا','ر272':'ميكانيكا ديناميكا','ر305':'جبر بولي منطق','ر306':'جبر بولي منطق',
  'ر331':'تحليل حقيقي','ر332':'تحليل حقيقي','ر351':'تحليل عددي','ر352':'تحليل عددي','ر355':'تحليل تقريبي','ر356':'تحليل تقريبي',
  'ر411':'نظرية اعداد','ر441':'معادلات تفاضلية جزئية','ر442':'معادلات تفاضلية جزئية',
  'ر451':'حلول عددية معادلات جزئية','ر481':'تحليل دالي','ر482':'تحليل دالي','ر493':'برمجة خطية','ر494':'برمجة غير خطية',
  'ص201':'احصاء','ص301':'عمليات عشوائية احتمالات','ف101':'فيزياء','ف102':'فيزياء','ك101':'كيمياء','ك102':'كيمياء',
  'ع101':'حاسب الي اكتشاف الحاسب','ع102':'انجليزي لغة انجليزية','ع108':'تاريخ فلسفة علوم'};
  const aliasOf=code=>String(code||'').split(/[&،,]/).map(c=>ALIAS[c.trim()]||'').join(' ');
  const escH=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  /* --- search out of hero: sticky bar above content --- */
  const hero=$('.hero'), slot=$('#searchSlot'), dock=$('#searchDock'), q=$('#q');
  const bar=document.createElement('div');bar.className='search-bar';bar.id='searchBar';
  hero.after(bar); bar.appendChild(slot);
  q.placeholder='دوّر بالمادة أو الدكتور أو الكود…';
  const results=document.createElement('section');
  results.id='searchResults';results.className='search-results';results.hidden=true;
  results.setAttribute('aria-live','polite');
  bar.after(results);
  const clearBtn=document.createElement('button');
  clearBtn.type='button';clearBtn.className='search-clear';clearBtn.textContent='×';clearBtn.setAttribute('aria-label','امسح البحث');clearBtn.title='امسح البحث';
  clearBtn.hidden=true;dock.appendChild(clearBtn);

  let seq=0,preSearch=null;
  async function runSearch(){
    const val=q.value.trim(), my=++seq;
    clearBtn.hidden=!val;
    if(val.length===1){results.innerHTML='<p class="sr-empty">اكتب حرف كمان عشان ندوّر…</p>';results.hidden=false;document.body.classList.add('searching');return;}
    if(val.length<2){const was=document.body.classList.contains('searching');
      results.hidden=true;results.innerHTML='';document.body.classList.remove('searching');
      if(was&&preSearch){const y=preSearch.y;preSearch=null;
        requestAnimationFrame(()=>{window.scrollTo(0,y);requestAnimationFrame(()=>window.scrollTo(0,y));});}
      return;}
    if(!document.body.classList.contains('searching'))preSearch={y:scrollY};
    /* Bilal 2027-01-02: skeleton results while the video data loads */
    if(window.ensureVideos&&!(window.VIDEOS&&VIDEOS.length)){
      results.innerHTML='<h2 class="sr-title">نتائج البحث عن \u00ab'+escH(val)+'\u00bb</h2><div class="skl-search" aria-hidden="true">'+
      '<div class="skl-srow"><span class="skl skl-cover"></span><span class="skl-lines"><span class="skl skl-line w70"></span><span class="skl skl-line w45"></span></span></div>'.repeat(4)+'</div>';
      results.hidden=false;document.body.classList.add('searching');}
    if(window.ensureVideos)await ensureVideos();
    if(my!==seq)return;
    const f=window.__filterState?window.__filterState():null;
    const passPl=d=>!f||window.__playlistMatchesFilter(d,f);
    const pls=(window.DATA||DATA).filter(d=>passPl(d)&&match(val,d.playlist+' '+d.subject+' '+d.code+' '+aliasOf(d.code)+' '+(d.doctors||[]).join(' ')));
    const docs=[...DOCMAP.entries()].filter(([k,e])=>(!f||!window.__filtersActive(f)||e.lists.some(d=>passPl(d)))&&match(val,k+' '+e.name));
    const docKeys=new Set(docs.map(([k])=>k));
    const docPls=(window.DATA||DATA).filter(d=>passPl(d)&&(d.doctors||[]).some(n=>docs.some(([k,e])=>norm(n).includes(norm(e.name).split(' ').slice(-2).join(' '))||norm(k)===norm(n))));
    const vids=(window.VIDEOS||[]).filter(v=>(!f||window.__videoMatchesFilter(v,f))&&match(val,v.t+' '+v.s+' '+v.k+' '+aliasOf((v.s.match(/\(([^)]+)\)/)||[])[1])));
    const mats=(typeof MATERIAL!=='undefined'?MATERIAL:[]).filter(s=>(!f||window.__materialMatchesFilter(s,f))&&match(val,s.name+' '+s.code+' '+s.department+' '+aliasOf(s.code)));
    let h='<h2 class="sr-title">نتائج البحث عن «'+escH(val)+'»</h2>';
    const group=(title,items)=>{if(items)h+='<div class="sr-group"><h3>'+title+'</h3>'+items+'</div>';};
    /* Bilal 2026-12-31: search results are images only — doctor photo,
       playlist cover, video thumbnail; names live in aria-labels only. */
    const srGrid=(cls,items)=>items?'<div class="sr-grid '+cls+'">'+items+'</div>':'';
    group('الدكاترة',docs.slice(0,8).map(([k,e])=>'<a class="sr-doc" href="#doctor='+encodeURIComponent(k)+'"><img src="'+escH(docPhoto(e.name))+'" alt="" loading="lazy" width="320" height="320"><span>'+escH(typeof titleName==='function'?titleName(e.name):e.name)+'</span></a>').join(''));
    const allPls=[...new Map([...pls,...docPls].map(d=>[d.pid,d])).values()];
    group('قوائم الفيديوهات',allPls.length?'<div class="sr-plist">'+allPls.slice(0,12).map(d=>'<a class="sr-prow" href="#subject='+encodeURIComponent(d.pid)+'"><img src="'+escH(coverSm(d.img))+'" srcset="'+escH(coverSrcset(d.img))+'" sizes="148px" alt="" loading="lazy" decoding="async" width="1280" height="720"><span class="sr-pt"><b>'+escH(d.playlist)+'</b><small>'+escH(d.subject)+(d.code?' · '+escH(d.code):'')+'</small></span></a>').join('')+'</div>':'');
    /* Bilal 2027-01-02: material shows in search as its own clear card
       (subject name, code, Drive/Telegram buttons), before the videos,
       not a small line buried under them. */
    group('الماتيريال',mats.length?'<div class="sr-mat-grid">'+mats.slice(0,8).map(s=>'<article class="sr-mat-card"><b>'+escH(s.name)+'</b><small>'+escH([s.code,s.year?'سنة '+['','أولى','تانية','تالتة','رابعة'][s.year]:'',s.department].filter(Boolean).join(' · '))+'</small><span class="sr-mat-links">'+(s.drive_subject_folder?'<a target="_blank" rel="noopener" href="'+escH(s.drive_subject_folder)+'">درايف المادة</a>':'')+((s.telegram||[]).map((u,i)=>'<a target="_blank" rel="noopener" href="'+escH(u.url||u)+'">تيليجرام المادة'+(s.telegram.length>1?' '+(i+1):'')+'</a>').join(''))+'</span></article>').join('')+'</div>':'');
    /* Bilal 2027-01-02: videos in search look exactly like playlists —
       one row each: thumbnail, title, subject under it. */
    const shownVids=vids.slice(0,12);
    group('الفيديوهات',shownVids.length?'<div class="sr-plist">'+shownVids.map(v=>'<a class="sr-prow" href="#video='+v.v+'"><img src="https://i.ytimg.com/vi/'+v.v+'/hqdefault.jpg" alt="" loading="lazy" width="480" height="360"><span class="sr-pt"><b>'+escH(v.t)+'</b><small>'+escH(v.s)+'</small></span></a>').join('')+'</div>':'');
    if(!docs.length&&!allPls.length&&!vids.length&&!mats.length)
      h+='<p class="sr-empty">مش لاقيين حاجة بالكلمة دي. جرّب اسم المادة بالعربي أو بالإنجليزي أو كودها أو اسم الدكتور، أو <a href="/contact">اقترح إضافتها</a>.</p><p class="sr-empty-actions"><button type="button" class="sr-show-all">اعرض كل المواد</button></p>';
    h+='<div class="sr-group" id="srTranscript" '+(val.length>=3&&window.__transcriptSearch?'':'hidden')+'><h3>اتقال في فيديو</h3><div class="skl-search" aria-hidden="true">'+
      '<div class="skl-srow"><span class="skl skl-cover"></span><span class="skl-lines"><span class="skl skl-line w70"></span><span class="skl skl-line w85"></span></span></div>'.repeat(2)+'</div></div>';
    const entering=!document.body.classList.contains('searching');
    results.innerHTML=h;results.hidden=false;document.body.classList.add('searching');
    if(entering)requestAnimationFrame(()=>window.scrollTo(0,Math.max(0,results.offsetTop-140)));
    if(val.length>=3&&window.__transcriptSearch){
      const res=await window.__transcriptSearch(val,4);
      if(my!==seq||q.value.trim()!==val)return; if(!res.length){const g0=$('#srTranscript');if(g0)g0.hidden=true;return;}
      const g=$('#srTranscript');if(!g)return;
      /* same row shape as playlists/videos, plus the spoken words as a
         quote under the title with the searched word highlighted;
         skip videos already shown in the videos group above */
      const seen=new Set(shownVids.map(v=>v.v));
      const hits=res.filter(r=>!seen.has(r.vid));
      if(!hits.length){g.hidden=true;return;}
      const hi=s=>{let out=escH(s);val.split(/\s+/).filter(w=>w.length>=2).forEach(w=>{
        out=out.replace(new RegExp('('+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','gi'),'<mark>$1</mark>');});return out;};
      g.innerHTML='<h3>اتقال في فيديو</h3><div class="sr-plist">'+hits.map(r=>{
        const meta=(window.VIDEOS||[]).find(v=>v.v===r.vid);
        return '<a class="sr-prow" href="#video='+r.vid+'"><img src="https://i.ytimg.com/vi/'+r.vid+'/hqdefault.jpg" alt="" loading="lazy" width="480" height="360"><span class="sr-pt"><b>'+escH(r.title)+'</b>'+(meta?'<small>'+escH(meta.s)+'</small>':'')+(r.snip?'<span class="sr-snip">«'+hi(r.snip.replace(/^…|…$/g,''))+'»</span>':'')+'</span></a>';}).join('')+'</div>';
      g.hidden=false;
      const em=results.querySelector('.sr-empty');if(em)em.remove();
    }
  }
  let deb;
  document.addEventListener('input',e=>{
    if(e.target!==q)return;
    e.stopPropagation();clearTimeout(deb);deb=setTimeout(runSearch,180);
  },true);
  q.addEventListener('focus',()=>{if(q.value.trim().length>=2)runSearch();});
  addEventListener('filters-changed',()=>{if(q.value.trim().length>=2)runSearch();});
  clearBtn.addEventListener('click',()=>{q.value='';runSearch();q.focus();});
  /* Enter: one handler only (capture stops the old grid-filter submit in
     app-01), keep text+results, close the phone keyboard. */
  document.addEventListener('submit',e=>{
    if(e.target.id!=='searchForm')return;
    e.preventDefault();e.stopPropagation();runSearch();q.blur();
  },true);
  /* Opening a result keeps the search: Back returns to the same results
     with the query intact (Bilal approved 2027-01-02). */
  let searchScroll=0;
  results.addEventListener('click',e=>{
    if(e.target.closest('.sr-show-all')){
      seq++;q.value='';clearBtn.hidden=true;results.hidden=true;results.innerHTML='';
      document.body.classList.remove('searching');preSearch=null;
      const rb=$('#resetBtn');if(rb)rb.click();
      if(window.__setTab)__setTab('subjects',null);
      requestAnimationFrame(()=>window.scrollTo(0,0));
      return;
    }
    if(e.target.closest('a[href^="#"]'))searchScroll=scrollY;
  });

  /* one search only: hide section searches, keep material year filter */
  const vq=$('#vq');if(vq)vq.closest('.vid-search').hidden=true;
  const matQ=$('#matQ');if(matQ)matQ.hidden=true;
  $$('.filters select').forEach(s=>{const l=s.closest('label');const t=l&&l.querySelector('.sr-only');if(t)s.setAttribute('aria-label','فلتر '+t.textContent);});

  /* --- bottom nav: equal links with icons, active tap keeps place --- */
  const TAB={subjects:['/subjects','المواد','المواد'],playlists:['/playlists','القوائم','قوائم الفيديوهات'],doctors:['/doctors','الدكاترة','الدكاترة والمعيدون'],videos:['/videos','الفيديوهات','الفيديوهات'],material:['/material','الماتيريال','الماتيريال'],contact:['/contact','تواصل','تواصل معانا وانضم إلينا']};
  const ICON={subjects:'M4 6h16M4 12h16M4 18h10',playlists:'M4 6h16M4 12h16M4 18h16M8 3v18',doctors:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8c1-4 4-6 7-6s6 2 7 6',videos:'M5 5h14v14H5zM10 9l5 3-5 3z',material:'M6 3h9l4 4v14H6zM9 12h7M9 16h7',contact:'M4 6h16v12H4zM4 7l8 6 8-6'};
  /* Bilal 2027-01-02: tapping a bottom tab while searching leaves the
     search behind — query cleared, results gone — and lands on that tab
     at the place it remembers. Same tab: back to where you were. */
  function exitSearch(){
    if(!document.body.classList.contains('searching')&&!q.value)return false;
    seq++;clearTimeout(deb);
    const y=preSearch?preSearch.y:null;preSearch=null;
    q.value='';clearBtn.hidden=true;results.hidden=true;results.innerHTML='';
    document.body.classList.remove('searching');
    if(y!=null)window.scrollTo({top:y,left:0,behavior:'instant'}); /* so the tab keeps its real place */
    return true;
  }
  const nav=$('.bottom-nav');
  if(nav){
    nav.innerHTML=Object.entries(TAB).map(([k,[href,label]])=>
      '<a href="'+href+'" data-nav="'+k+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+ICON[k]+'"/></svg><span>'+label+'</span></a>').join('');
    nav.addEventListener('click',e=>{
      const a=e.target.closest('a[data-nav]');if(!a)return;
      e.preventDefault();
      const tab=a.dataset.nav;
      const wasSearching=exitSearch();
      if(tab===window.__currentTab&&!document.body.className.match(/doctor-open|subject-open|video-open|transcript-open/)){syncNav();return;} /* same tab: stay in place (search exit already restored it) */
      /* leaving a detail page via the bottom nav must close it, otherwise
         it stays open over the tab (transcript/video/subject/doctor) */
      ['videoPage','subjectPage','doctorPage','transcriptPage'].forEach(id=>{const el=document.getElementById(id);if(el){el.hidden=true;el.innerHTML='';}});
      document.body.classList.remove('video-open','subject-open','doctor-open','transcript-open');
      try{history.pushState(null,'',TAB[tab][0]);}catch(_){location.hash='tab-'+tab;}
      if(window.__setTab)__setTab(tab,null);
      document.title=TAB[tab][2]+' — Cairo CS Planet';
      syncNav();
    });
  }
  /* Bilal 2027-01-02: «انضم إلى فريقنا» in the footer was dead — it
     pointed at #contact, which only scrolled to the hidden section.
     It now opens the contact tab and preselects the join request. */
  const joinBtn=document.querySelector('.foot-join');
  if(joinBtn)joinBtn.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    exitSearch();
    ['videoPage','subjectPage','doctorPage','transcriptPage'].forEach(id=>{const el=document.getElementById(id);if(el){el.hidden=true;el.innerHTML='';}});
    document.body.classList.remove('video-open','subject-open','doctor-open','transcript-open');
    try{history.pushState(null,'','/contact');}catch(_){}
    if(window.__setTab)__setTab('contact','start');
    const cf=document.getElementById('cfType');if(cf)cf.value='انضم إلى فريقنا';
    document.title='تواصل معانا وانضم إلينا — Cairo CS Planet';
    syncNav();
  });
  /* Bilal 2027-01-02: the logo goes home from anywhere. It used to be
     href="#top", which only scrolled up — inside a transcript the
     router re-opened the transcript and the page never left. */
  const siteLogo=document.getElementById('siteLogo');
  if(siteLogo)siteLogo.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return; /* new tab etc. */
    e.preventDefault();
    exitSearch();
    ['videoPage','subjectPage','doctorPage','transcriptPage'].forEach(id=>{const el=document.getElementById(id);if(el){el.hidden=true;el.innerHTML='';}});
    document.body.classList.remove('video-open','subject-open','doctor-open','transcript-open');
    try{history.pushState(null,'','/');}catch(_){}
    /* let the routers close the detail page and forget its hash, so
       Back returns to it and re-opening it later still works */
    dispatchEvent(new PopStateEvent('popstate'));
    if(window.__setTab)__setTab('subjects','start');
    document.title='Cairo CS Planet — علم يُنتفع به';
    syncNav();
  });
  function syncNav(){
    $$('.bottom-nav a').forEach(a=>{
      const on=a.dataset.nav===window.__currentTab;
      a.classList.toggle('active',on);
      if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
  }
  addEventListener('popstate',()=>{
    /* Back from a detail page into search results: keep query+results. */
    if(q.value.trim().length>=2&&results.innerHTML&&!/^\/(doctor|playlist|video)\//.test(location.pathname)){
      results.hidden=false;document.body.classList.add('searching');
      requestAnimationFrame(()=>window.scrollTo(0,searchScroll));
      syncNav();return;
    }
    exitSearch();
    const p=location.pathname;
    const tab=Object.keys(TAB).find(k=>TAB[k][0]===p);
    if(tab&&window.__setTab){__setTab(tab,null);document.title=TAB[tab][2]+' — Cairo CS Planet';}
    if(p==='/'){if(window.__setTab)__setTab('subjects',null);document.title='Cairo CS Planet — علم يُنتفع به';}
    syncNav();
  });
  new MutationObserver(syncNav).observe(document.body,{attributes:true,attributeFilter:['data-tab']});
  syncNav();
  const initTab=Object.keys(TAB).find(k=>TAB[k][0]===location.pathname);
  if(initTab)document.title=TAB[initTab][2]+' — Cairo CS Planet';


  /* ticker stays moving; no stop button (Bilal 2027-01-01) */
  const ticker=$('.ticker');
  if(ticker){
    const track=ticker.querySelector('.ticker-track');
    if(track)track.setAttribute('aria-hidden','true');
  }

  /* images: small covers, dimensions, alt text */
  function fixImgs(root){
    (root||document).querySelectorAll('img').forEach(img=>{
      const src=img.getAttribute('src')||'';
      if(src.includes('/covers/')&&!src.includes('covers-sm'))
        img.src=src.replace('/covers/','/covers-sm/').replace(/\.(jpg|jpeg|png)$/i,'.webp');
      if(!img.hasAttribute('width')){img.setAttribute('width','480');img.setAttribute('height','360');}
      if(!img.getAttribute('alt')){
        const card=img.closest('a,article,section,div');
        const t=card&&(card.querySelector('h3,.vt,.gr-t')||{}).textContent;
        img.alt=t?('صورة '+t.trim().slice(0,80)):'';
        if(!t)img.setAttribute('aria-hidden','true');
      }
      img.decoding='async';
    });
  }
  fixImgs();
  new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1)fixImgs(n.parentNode||document);}))).observe(document.body,{childList:true,subtree:true});

  /* playlist page: telegram absence explained (observer, detail pages render late) */
  new MutationObserver(()=>{
    const sp=$('#subjectPage');
    if(sp&&!sp.hidden&&!sp.querySelector('.no-telegram')&&!/تيليجرام/.test(sp.textContent)){
      const d=document.createElement('p');d.className='no-telegram';
      d.textContent='لسه مفيش جروب تيليجرام معروف للمادة دي، لو تعرفه اقترحه من قسم التواصل.';
      /* after the material actions, never inside a doctor card */
      const anchor=sp.querySelector('.sp-actions');
      if(anchor)anchor.after(d);else sp.appendChild(d);
    }
  }).observe(document.body,{childList:true,subtree:true});
})();
