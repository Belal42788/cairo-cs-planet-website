
/* Bilal 2026-12-31: videos section + bottom nav + global search */
let VIDEOS=[];
(function(){
  const norm=s=>(s||'').toLowerCase().replace(/[ً-ٰٟ]/g,'').replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/س(?=\d)/g,'cs').replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(' ').map(w=>w.replace(/^(?:وال|بال|ال)(?=[\u0621-\u064A]{3,})/,'')).join(' ');
  const match=(q,text)=>{const words=norm(q).split(' ').filter(Boolean);if(!words.length)return false;const n=norm(text);return words.every(w=>n.includes(w));};
  const esc2=esc; /* one escaping helper for the whole site */
  // videos section
  const vq=document.getElementById('vq'),vl=document.getElementById('vidList'),vc=document.getElementById('vidCount');
  const VIEWS={"qbqPbrIcKRw": 8447, "06_r81ohILY": 6847, "ifXzzGGgUOI": 6645, "Ibd9ITw0bDo": 5737, "hjrVQoO8P3M": 5217, "QCfiyE-12vI": 4987, "4GQ2TPzi59A": 4778, "89mjz94jKYY": 4513, "BTW3BrywiMc": 3847, "2rGOGGVH02w": 3662, "-JtbFiJLIJI": 3321, "SOEOoo3WvzM": 3211, "hEVbXscra3U": 3196, "SohmpIauzfI": 2995, "KIuuTlsLqMM": 2903, "_SUiUq2ndE4": 2794, "90eUHJxZ-Zo": 2680, "19QkUs6hdes": 2610, "QjnfafNJHQE": 2579, "dWZx_1DHzEo": 2568, "6IcjHrogISU": 2541, "P6HfOg5t7Gw": 2537, "K3iiR_pPMjo": 2341, "mOGr-qG7zQw": 2314, "1REFQLShfRA": 2310, "x765k2cZmSE": 2307, "vkEaXyY0mXY": 2302, "gS8ILVO47rc": 2274, "1wWYOGGfllY": 2229, "dScFuS9KysM": 2221, "kDvs0IoiKmE": 2143, "iOA8Y6VE4g4": 2117, "VdtSxaRsi8U": 2055, "s2qlRU6JstA": 2040, "HqOeIxV2-to": 2003, "MUmFzEFFY8g": 2001, "FTa4n7JyXUY": 1901, "7LxXnVQL8pM": 1835, "ic6ypurUfPU": 1800, "X4of82mbwAY": 1768, "VpFLx0Q6ico": 1712, "umO8fXlAi6I": 1694, "4loBYBsQhIM": 1641, "aKZKPRqKSzc": 1640, "ICyHyJXSnXw": 1630, "fvh8Ma0qeAk": 1627, "PFp__X9Vf5A": 1614, "mAe9nhyozLU": 1592, "BxSVg_gX1Qs": 1553, "OHinOTGgO3I": 1533};
  function renderVideos(){
    const q=vq.value.trim();
    /* Bilal 2027-01-02: skeleton rows until the lazy video data lands */
    if(!VIDEOS.length){vc.textContent='بنحمّل الفيديوهات…';
      vl.innerHTML='<div class="skl-card" aria-hidden="true"><span class="skl skl-cover"></span><span class="skl skl-line w85"></span><span class="skl skl-line w55"></span></div>'.repeat(6);return;}
    const byViews=(a,b)=>(VIEWS[b.v]||0)-(VIEWS[a.v]||0);
    const f=window.__filterState?window.__filterState():null;
    const fOn=!!(f&&window.__filtersActive(f));
    const passF=v=>!fOn||window.__videoMatchesFilter(v,f);
    const res=(q?VIDEOS.filter(v=>passF(v)&&match(q,v.t+' '+v.s+' '+v.k))
      :fOn?VIDEOS.filter(passF):VIDEOS.filter(v=>VIEWS[v.v])).sort(byViews);
    vc.textContent=q?('لقينا '+res.length+' فيديو، مرتبين بالأشهر')
      :fOn?('لقينا '+res.length+' فيديو بالفلاتر دي، مرتبين بالأشهر')
      :'أشهر الفيديوهات على يوتيوب — اكتب عشان تدور في الكل';
    const docOf=v=>{const m=v.t.match(/ - ((?:د\.|دكتورة|دكتور)\s*[^\-]+?)(?:\s+(?:Sec\.|Chapter|Ch\.|Part).*)?$/);if(m)return m[1].trim();
      const pl=(typeof DATA!=='undefined')&&DATA.find(d=>v.s&&v.s.toLowerCase().startsWith(d.subject.toLowerCase()));
      return pl?((pl.doctors&&pl.doctors[0])||pl.doctor||''):'';};
    const fmt=n=>n>=1000?((n/1000).toFixed(1).replace(/\.0$/,'')+' ألف مشاهدة'):(n+' مشاهدة');
    /* Bilal 2027-01-02: the doctor under a video gets his card (photo +
       name, opens his page) exactly like under a playlist. The card is
       a link of its own, so the video link wraps cover+title only. */
    const docChip=dn=>{if(!dn)return '';
      const label=esc2(typeof titleName==='function'?titleName(dn):dn);
      const inner=(typeof docAva==='function'?docAva(dn):'')+'<span>'+label+'</span>';
      const k=(typeof docKey==='function')?docKey(dn):'';
      return (k&&typeof DOCMAP!=='undefined'&&DOCMAP.has(k))
        ?'<a class="vid-doc-chip" href="#doctor='+encodeURIComponent(k)+'" aria-label="صفحة '+label+'">'+inner+'</a>'
        :'<span class="vid-doc-chip">'+inner+'</span>';};
    vl.innerHTML=res.slice(0,30).map(v=>{const dn=docOf(v);
      return '<article class="vid-row"><a class="vid-main" href="#video='+v.v+'" aria-label="فيديو '+esc2(v.t)+'"><img loading="lazy" decoding="async" width="480" height="270" src="https://i.ytimg.com/vi/'+v.v+'/hqdefault.jpg" alt="">'+
      '<span class="vid-title">'+esc2(v.t)+'</span></a>'+
      '<span class="vid-meta">'+docChip(dn)+(VIEWS[v.v]?'<span class="vid-views">'+fmt(VIEWS[v.v])+'</span>':'')+'</span></article>';}).join('')||'<p class="sub">مش لاقيين فيديو بالكلمة دي، جرّب كلمة تانية من الموضوع.</p>';
  }
  window.__renderVideos=renderVideos;
  if(vq){vq.addEventListener('input',renderVideos);renderVideos();}
  // bottom nav: real tabs. One section visible at a time, instant switch
  // (no smooth scroll through tens of thousands of pixels and other
  // sections), and every tab remembers its own scroll place.
  const btns=[...document.querySelectorAll('.bottom-nav button')];
  const tabScroll={};let currentTab='subjects';let suppressUntil=0;
  const detailOpen=()=>/doctor-open|subject-open|video-open|transcript-open/.test(document.body.className);
  const sectionTop=id=>{const sec=document.getElementById(id);if(!sec)return 0;const t=sec.querySelector('h2')||sec;
    const bar=document.getElementById('topbar'),dock=document.getElementById('searchBar')||document.getElementById('searchDock');
    /* same start for every section: heading just under bar + search */
    const off=(bar?bar.offsetHeight:60)+(dock?dock.offsetHeight:70)+12;
    return Math.max(0,Math.round(t.getBoundingClientRect().top+scrollY-off));};
  function markActive(){btns.forEach(x=>{const on=x.dataset.nav===currentTab;
    x.classList.toggle('active',on);
    if(on)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current');});}
  function setTab(tab,restore){
    if(!btns.some(b=>b.dataset.nav===tab))tab='subjects';
    if(!detailOpen())tabScroll[currentTab]=scrollY;
    const switching=tab!==currentTab;
    currentTab=tab;window.__currentTab=tab;
    document.body.classList.add('tabbed');document.body.dataset.tab=tab;markActive();
    if(!switching&&restore==null)return;
    /* Bilal: each tab keeps its own place; first visit starts at its heading.
       Layout settles after the switch, so first-visit target is recomputed. */
    const saved=restore==='start'?null:(restore!=null?restore:tabScroll[tab]);
    suppressUntil=Date.now()+400;
    if(saved!=null){instantScroll(saved);requestAnimationFrame(()=>instantScroll(saved));return;}
    /* first visit: section starts at the very top (hero is collapsed
       outside subjects, header+search+ticker sit above the heading) */
    instantScroll(0);
    requestAnimationFrame(()=>{if(currentTab===tab)instantScroll(0);
      setTimeout(()=>{if(currentTab===tab&&Date.now()<suppressUntil)instantScroll(0);},160);});
  }
  window.__setTab=setTab;window.__currentTab=currentTab;
  let ticking=false;
  addEventListener('scroll',()=>{if(ticking)return;ticking=true;requestAnimationFrame(()=>{
    ticking=false;if(!detailOpen()&&!document.body.classList.contains('searching')&&Date.now()>=suppressUntil)tabScroll[currentTab]=scrollY;});},{passive:true});
  btns.forEach(b=>b.addEventListener('click',()=>{
    const gp=document.getElementById('globalResults');if(gp)gp.hidden=true;
    const tab=b.dataset.nav;
    if(tab===currentTab)return; /* Bilal: stay where you are */
    history.pushState(null,'','#tab-'+tab);routeDoctor();
  }));
  const initTab=(location.hash.match(/^#tab-(subjects|videos|doctors|material|contact)$/)||location.hash.match(/^#(videos|doctors|material|contact)$/)||[])[1];
  if(initTab&&initTab!=='subjects'){requestAnimationFrame(()=>setTab(initTab,null));
    addEventListener('load',()=>setTab(initTab,'start'),{once:true});}
  else{document.body.classList.add('tabbed');document.body.dataset.tab='subjects';markActive();}
  // global search panel on main search
  const q=document.getElementById('q'),dock=document.getElementById('searchDock');
  if(q&&dock){
    q.placeholder='دوّر بالمادة أو الدكتور أو الكود…';
    const panel=document.createElement('div');panel.id='globalResults';panel.hidden=true;dock.appendChild(panel);
    let gt;
    function globalSearch(){
      const val=q.value.trim();
      if(val.length<2){panel.hidden=true;panel.innerHTML='';return;}
      const pls=DATA.filter(d=>match(val,d.playlist+' '+d.subject+' '+d.code+' '+(d.doctors||[]).join(' '))).slice(0,4);
      const docs=[...DOCMAP.entries()].filter(([k,e])=>match(val,k+' '+e.name)).slice(0,4);
      const vids=VIDEOS.filter(v=>match(val,v.t+' '+v.s+' '+v.k)).slice(0,6);
      let h='';
      pls.forEach(d=>{h+='<button type="button" class="gr-item" data-pid="'+esc2(d.pid)+'"><span class="gr-badge">قائمة فيديوهات</span><span class="gr-t">'+esc2(d.subject)+' — '+esc2(d.playlist)+'</span></button>';});
      docs.forEach(([k,e])=>{h+='<button type="button" class="gr-item" data-doc="'+esc2(k)+'"><span class="gr-badge doc">د.</span><span class="gr-t">'+esc2(typeof dispName==='function'?dispName(e.name):e.name)+'</span></button>';});
      vids.forEach(v=>{h+='<a class="gr-item" href="#video='+v.v+'"><span class="gr-badge vid">فيديو</span><span class="gr-t">'+esc2(v.t)+'</span></a>';});
      panel.innerHTML=h||'<div class="gr-item"><span class="gr-t">مش لاقيين حاجة بالكلمة دي في القوائم والدكاترة والفيديوهات.</span></div>';
      panel.classList.toggle('up',dock.getBoundingClientRect().bottom>innerHeight-320);panel.hidden=false;
      panel.querySelectorAll('[data-pid]').forEach(b=>b.addEventListener('click',()=>{panel.hidden=true;location.hash='#subject='+encodeURIComponent(b.dataset.pid);}));
      panel.querySelectorAll('[data-doc]').forEach(b=>b.addEventListener('click',()=>{panel.hidden=true;location.hash='#doctor='+encodeURIComponent(b.dataset.doc);}));
    }
    q.addEventListener('input',()=>{clearTimeout(gt);gt=setTimeout(globalSearch,150);});
    q.addEventListener('focus',()=>{if(q.value.trim().length>=2)globalSearch();});
    document.addEventListener('click',e=>{if(!dock.contains(e.target))panel.hidden=true;});
  }
})();
