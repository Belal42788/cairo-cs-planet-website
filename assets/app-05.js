
/* Bilal 2026-12-31: videos section + bottom nav + global search */
let VIDEOS=[];
(function(){
  const norm=s=>(s||'').toLowerCase().replace(/[\u064B-\u0652]/g,'').replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const match=(q,text)=>{const n=norm(text);return norm(q).split(' ').filter(Boolean).every(w=>n.includes(w));};
  const esc2=esc; /* one escaping helper for the whole site */
  // videos section
  const vq=document.getElementById('vq'),vl=document.getElementById('vidList'),vc=document.getElementById('vidCount');
  function renderVideos(){
    const q=vq.value.trim();
    const res=q?VIDEOS.filter(v=>match(q,v.t+' '+v.s+' '+v.k)):VIDEOS.slice(0,20);
    vc.textContent=q?('لقينا '+res.length+' فيديو'):'أول 20 فيديو — اكتب عشان تدور في الكل';
    /* Bilal 2026-12-31: cover only, explainer under it; data on video page */
    const docOf=v=>{const m=v.t.match(/ - ((?:د\.|دكتور|دكتورة)\s*[^\-]+)$/);if(m)return m[1].trim();
      const pl=(typeof DATA!=='undefined')&&DATA.find(d=>v.s&&v.s.toLowerCase().startsWith(d.subject.toLowerCase()));
      return pl?((pl.doctors&&pl.doctors[0])||pl.doctor||''):'';};
    vl.innerHTML=res.slice(0,30).map(v=>{const dn=docOf(v);
      return '<a class="vid-row" href="#video='+v.v+'" aria-label="فيديو '+esc2(v.t)+'"><img loading="lazy" decoding="async" width="480" height="360" src="https://i.ytimg.com/vi/'+v.v+'/hqdefault.jpg" alt="">'+(dn?'<span class="vid-doc">'+esc2(typeof titleName==='function'?titleName(dn):dn)+'</span>':'')+'</a>';}).join('')||'<p class="sub">مش لاقيين فيديو بالكلمة دي، جرّب كلمة تانية من الموضوع.</p>';
  }
  if(vq){vq.addEventListener('input',renderVideos);renderVideos();}
  // bottom nav: real tabs. One section visible at a time, instant switch
  // (no smooth scroll through tens of thousands of pixels and other
  // sections), and every tab remembers its own scroll place.
  const btns=[...document.querySelectorAll('.bottom-nav button')];
  const tabScroll={};let currentTab='subjects';
  const detailOpen=()=>/doctor-open|subject-open|video-open|transcript-open/.test(document.body.className);
  const sectionTop=id=>{const t=document.getElementById(id);if(!t)return 0;
    return Math.max(0,Math.round(t.getBoundingClientRect().top+scrollY-154));};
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
    const y=restore!=null?restore:(tabScroll[tab]!=null?tabScroll[tab]:sectionTop(tab));
    instantScroll(y);requestAnimationFrame(()=>instantScroll(y));
  }
  window.__setTab=setTab;window.__currentTab=currentTab;
  let ticking=false;
  addEventListener('scroll',()=>{if(ticking)return;ticking=true;requestAnimationFrame(()=>{
    ticking=false;if(!detailOpen())tabScroll[currentTab]=scrollY;});},{passive:true});
  btns.forEach(b=>b.addEventListener('click',()=>{
    const gp=document.getElementById('globalResults');if(gp)gp.hidden=true;
    const tab=b.dataset.nav;
    if(tab===currentTab){tabScroll[tab]=sectionTop(tab);instantScroll(tabScroll[tab]);return;}
    history.pushState(null,'','#tab-'+tab);routeDoctor();
  }));
  const initTab=(location.hash.match(/^#tab-(subjects|videos|doctors|material)$/)||location.hash.match(/^#(videos|doctors|material)$/)||[])[1];
  if(initTab&&initTab!=='subjects'){requestAnimationFrame(()=>setTab(initTab,null));
    addEventListener('load',()=>setTab(initTab,sectionTop(initTab)),{once:true});}
  else{document.body.classList.add('tabbed');document.body.dataset.tab='subjects';markActive();}
  // global search panel on main search
  const q=document.getElementById('q'),dock=document.getElementById('searchDock');
  if(q&&dock){
    q.placeholder='دوّر في الكل: مادة أو دكتور أو فيديو أو موضوع…';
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
      docs.forEach(([k,e])=>{h+='<button type="button" class="gr-item" data-doc="'+esc2(k)+'"><span class="gr-badge doc">دكتور</span><span class="gr-t">'+esc2(typeof dispName==='function'?dispName(e.name):e.name)+'</span></button>';});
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
