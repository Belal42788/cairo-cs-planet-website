
/* Bilal 2026-12-31: playlist videos + video details page */

let VIDEO_DESC={};
(function(){
  const byPid={},byVid={};let slotsReady=false,slotsPromise=null;
  function buildSlots(){if(slotsReady)return;slotsReady=true;
    (window.VIDEO_SLOTS||[]).forEach(s=>{const o={v:s[0],pid:s[1],doc:s[2],t:s[3],s:s[4],heads:s[5],sum:s[6]};
      if(o.pid)(byPid[o.pid]=byPid[o.pid]||[]).push(o);
      if(!byVid[o.v])byVid[o.v]=o;});}
  function ensureSlots(){if(slotsReady)return Promise.resolve();
    if(!slotsPromise)slotsPromise=new Promise(res=>{let left=2;const done=()=>{if(--left===0){buildSlots();res();}};
      const sc=document.createElement('script');
      sc.src='/assets/data/video-slots.js';sc.onload=done;sc.onerror=done;document.head.appendChild(sc);
      const sp=document.createElement('script');
      sp.src='/assets/data/video-pdfs.js';sp.onload=done;sp.onerror=done;document.head.appendChild(sp);});
    return slotsPromise;}

  const STOP=new Set(['lec','lecture','part','sec','section','chapter','ch','the','and','for','with','from','شرح','بالعربي']);
  function termsOf(heads){const seen=new Map();
    (heads||[]).forEach(h=>{(String(h).match(/[A-Za-z][A-Za-z0-9+#.-]*(?: [A-Za-z][A-Za-z0-9+#.-]*){0,2}/g)||[]).forEach(t=>{
      t=t.trim().replace(/[.-]+$/,'');const k=t.toLowerCase();
      if(t.length<3||STOP.has(k))return;
      if(!seen.has(k))seen.set(k,{t,n:0});seen.get(k).n++;});});
    return [...seen.values()].sort((a,b)=>b.n-a.n).map(x=>x.t);}
  function chips(terms,limit){return '<div class="terms">'+terms.slice(0,limit).map(t=>'<span class="term" dir="ltr">'+esc(t)+'</span>').join('')+'</div>';}
  function taughtBlock(heads,terms,btnLabel){
    const fewHeads=(heads||[]).slice(0,3),restHeads=(heads||[]).slice(3);
    const fewTerms=terms.slice(0,6),restTerms=terms.slice(6,24);
    let h='';
    if(fewTerms.length)h+=chips(fewTerms,6);
    if(fewHeads.length)h+='<ul class="vp-heads">'+fewHeads.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
    if(restHeads.length||restTerms.length){
      h+='<div class="taught-rest peek">'+(restTerms.length?chips(restTerms,18):'')+
        (restHeads.length?'<ul class="vp-heads">'+restHeads.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+'</div>'+
        '<button type="button" class="taught-toggle" aria-expanded="false">'+btnLabel+'</button>';}
    return h;}
  function wireToggles(root){root.querySelectorAll('.taught-toggle').forEach(b=>{b.onclick=function(){
    const rest=b.previousElementSibling;const open=rest.classList.contains('peek');rest.classList.toggle('peek',!open);
    b.textContent=open?'إخفاء الباقي':b.dataset.label;b.setAttribute('aria-expanded',String(open));};
    b.dataset.label=b.textContent;});}
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.taught-toggle');if(!b||b.dataset.wired)return;
    const rest=b.previousElementSibling;if(!rest)return;const open=rest.classList.contains('peek');rest.classList.toggle('peek',!open);
    if(!b.dataset.label)b.dataset.label=b.textContent;
    b.textContent=open?'إخفاء الباقي':b.dataset.label;b.setAttribute('aria-expanded',String(open));});
  window.__ensureSlots=ensureSlots;
  window.__playlistVideos=function(pid){
    if(pid==='walid-youssef-digital-logic'){
      const u='https://t.me/+uPZ2rU-1G9BmYjI0';
      return '<h3 class="sp-h">فيديوهات القائمة (24)</h3><p class="sub">الفيديوهات على Telegram بس، والقناة خاصة: انضم الأول عشان تظهر لك.</p><div class="sp-videos">'+
        Array.from({length:24},(_,i)=>'<a class="sp-vid" target="_blank" rel="noopener" href="'+u+'"><img loading="lazy" decoding="async" width="480" height="270" src="/walid-youssef/cover.jpg" alt=""><span>فيديو '+String(i+1).padStart(2,'0')+' — Digital Logic · محتاج انضمام للقناة أولًا</span></a>').join('')+'</div>';
    }
    if(!slotsReady){ensureSlots().then(()=>{if(typeof routeDoctor==='function')routeDoctor();});
      return '<h3 class="sp-h">فيديوهات القائمة</h3><p class="sub">بنحمل الفيديوهات…</p>';}
    const list=byPid[pid]||[];
    if(!list.length)return '';
    const allHeads=list.flatMap(o=>o.heads||[]);
    const plTerms=termsOf(allHeads);
    const taught=plTerms.length?('<h3 class="sp-h">اللي هتتعلمه في القائمة</h3><div class="taught">'+taughtBlock([],plTerms,'عرض كل اللي اتشرح في القائمة')+'</div>'):'';
    return taught+'<h3 class="sp-h">فيديوهات القائمة ('+list.length+')</h3><div class="sp-videos">'+
      list.map(o=>'<a class="sp-vid" href="#video='+o.v+'@'+encodeURIComponent(pid)+'"><img loading="lazy" decoding="async" width="480" height="360" src="https://i.ytimg.com/vi/'+o.v+'/hqdefault.jpg" alt=""><span>'+esc(o.t)+'</span></a>').join('')+'</div>';
  };
  window.__openVideo=function(vid,pid){
    if(!slotsReady){ensureSlots().then(()=>window.__openVideo(vid,pid));return;}
    const o=byVid[vid];const page=document.getElementById('videoPage');
    if(!o){page.hidden=true;document.body.classList.remove('video-open');return;}
    const pl=DATA.find(d=>d.pid===(pid||o.pid));
    const docName=o.doc||((pl&&pl.doctors&&pl.doctors[0])?docKey(pl.doctors[0]):'');
    const docCard=docName?('<section class="vp-sec vp-sec-doc"><h3 class="vp-sec-h">اللي بيشرح الفيديو</h3><div class="vp-doc"><a class="vp-doc-main" href="#doctor='+encodeURIComponent(docName)+'">'+docAva(docName)+'<span class="vp-doc-text"><span class="vp-doc-name">'+esc(titleName(docName))+'</span><span class="vp-doc-sub">'+(o.s?esc(o.s):'')+'</span></span></a>'+(contactLinks(docName)||'')+'</div></section>'):'';
    const descText=(typeof VIDEO_DESC!=='undefined'&&VIDEO_DESC[o.v])||'';
    const descHtml=descText?('<section class="vp-sec vp-sec-desc"><h3 class="vp-sec-h">وصف الفيديو</h3><div class="vp-desc"><p class="vp-desc-body clamped" id="vpDescBody">'+esc(descText).replace(/(https?:\/\/[^\s]+)/g,'<a target="_blank" rel="noopener" href="$1">$1</a>')+'</p><button type="button" class="vp-desc-toggle" id="vpDescToggle" aria-expanded="false">عرض الوصف كامل</button></div></section>'):'';
    const ytUrl='https://www.youtube.com/watch?v='+o.v+(pid?'&list='+encodeURIComponent(pid):'');
    page.innerHTML=backBtn+'<a class="vp-play" target="_blank" rel="noopener" href="'+ytUrl+'" aria-label="اضغط عشان تشوف الفيديو على يوتيوب"><img class="vp-thumb" src="https://i.ytimg.com/vi/'+o.v+'/hqdefault.jpg" alt=""></a>'+
      '<a class="vp-yt vp-yt-top" target="_blank" rel="noopener" href="'+ytUrl+'"><img class="vp-yt-logo" src="/icons/youtube.svg" alt="يوتيوب"><span>اضغط عشان تشوف الفيديو</span></a>'+
      '<div class="vp-head"><h2 class="vp-title">'+esc(o.t)+'</h2>'+
      '<p class="vp-meta">'+esc([o.s,pl?dispSubject(pl.subject):''].filter(Boolean).join(' · '))+'</p></div>'+
      '<div class="vp-sections">'+docCard+descHtml+
      (o.heads&&o.heads.length?'<section class="vp-sec vp-sec-taught"><h3 class="vp-sec-h">في الفيديو ده</h3><div class="taught">'+taughtBlock(o.heads,termsOf(o.heads),'عرض كل اللي اتشرح في الفيديو')+'</div></section>':'')+
      '<section class="vp-sec vp-sec-files"><h3 class="vp-sec-h">ملف ونص الفيديو</h3><div class="vp-files">'+
      ((window.VIDEO_PDFS&&window.VIDEO_PDFS[o.v])||[]).map(p=>'<a class="vp-pdf" target="_blank" rel="noopener" href="'+esc(p[1])+'">'+(/\.pdf$/i.test(p[0])?'PDF المحاضرة: ':'ملف المحاضرة: ')+esc(p[0])+'</a>').join('')+
      '<a class="vp-transcript" href="#transcript='+o.v+'">نص الفيديو</a></div></section></div>';
    document.getElementById('doctorPage').hidden=true;
    document.getElementById('subjectPage').hidden=true;
    document.body.classList.remove('doctor-open','subject-open');
    page.hidden=false;document.body.classList.add('video-open');
    const dt=document.getElementById('vpDescToggle');
    if(dt)dt.onclick=function(){const b=document.getElementById('vpDescBody');const open=b.classList.toggle('clamped');dt.textContent=open?'عرض الوصف كامل':'إخفاء الوصف';dt.setAttribute('aria-expanded',String(!open));};
    document.title=o.t+' — Cairo CS Planet';
    instantScroll(0);
  };
  window.__closeVideo=function(){const p=document.getElementById('videoPage');p.hidden=true;p.innerHTML='';document.body.classList.remove('video-open');};
  /* re-route after video data loads (direct hash open) */
  if(/^#(video|subject)=/.test(location.hash)&&typeof routeDoctor==='function')routeDoctor();
})();
