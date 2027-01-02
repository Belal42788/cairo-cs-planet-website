
/* Bilal 2026-12-31: playlist videos + video details page */

let VIDEO_DESC={};
(function(){
  const byPid={},byVid={};let slotsReady=false,slotsPromise=null;
  function buildSlots(){if(slotsReady)return;slotsReady=true;
    (window.VIDEO_SLOTS||[]).forEach(s=>{const o={v:s[0],pid:s[1],doc:s[2],t:s[3],s:s[4],heads:s[5],sum:s[6]};
      if(o.pid)(byPid[o.pid]=byPid[o.pid]||[]).push(o);
      if(!byVid[o.v])byVid[o.v]=o;});
    /* Auto-sync (app-12): new videos append at the end of their playlist,
       removed/private videos disappear, a title changed on YouTube (differs
       from the frozen baseline) replaces the curated one. */
    const live=window.__liveYT;
    if(live&&Array.isArray(live.playlists))live.playlists.forEach(p=>{
      if(!p.videos||!p.videos.length)return;
      const pl=(typeof DATA!=='undefined')?DATA.find(d=>d.pid===p.pid):null;
      const liveIds=new Set(p.videos.map(v=>v[0]));
      byPid[p.pid]=(byPid[p.pid]||[]).filter(o=>liveIds.has(o.v));
      p.videos.forEach(([vid,t])=>{
        const o=byPid[p.pid].find(x=>x.v===vid);
        if(o){const base=live.baseline&&live.baseline.videos[vid];
          if(base&&base!==t)o.t=t;}
        else{const no={v:vid,pid:p.pid,doc:'',t,s:pl?pl.subject:'',heads:[],sum:''};
          byPid[p.pid].push(no);if(!byVid[vid])byVid[vid]=no;}
      });
    });}
  function ensureSlots(){if(slotsReady)return Promise.resolve();
    if(!slotsPromise)slotsPromise=new Promise(res=>{let left=3;const done=()=>{if(--left===0){buildSlots();res();}};
      /* wait briefly for the auto-sync data so new videos are included */
      /* app-12 (auto-sync) loads after this file, so __liveReady may not
         exist yet; wait for it or the list misses new videos and its
         count disagrees with the page meta (30 vs 26, Bilal 2027-01-02) */
      const waitLive=new Promise(res=>{const t0=Date.now();
        (function chk(){if(window.__liveReady)window.__liveReady.then(res,res);
          else if(Date.now()-t0>3500)res();else setTimeout(chk,80);})();});
      Promise.race([waitLive,new Promise(r=>setTimeout(r,4000))]).then(done,done);
      const sc=document.createElement('script');
      sc.src='/assets/data/video-slots.js?v=20270102b';sc.onload=done;sc.onerror=done;document.head.appendChild(sc);
      const sp=document.createElement('script');
      sp.src='/assets/data/video-pdfs.js';sp.onload=done;sp.onerror=done;document.head.appendChild(sp);});
    return slotsPromise;}

  const STOP=new Set(['lec','lecture','part','sec','section','chapter','ch','the','and','for','with','from','شرح','بالعربي']);
  function termsOf(heads){const seen=new Map();
    (heads||[]).forEach(h=>{(String(h).match(/[A-Za-z][A-Za-z0-9+#.'-]*(?: [A-Za-z][A-Za-z0-9+#.'-]*){0,2}/g)||[]).forEach(t=>{
      t=t.trim().replace(/^[.'-]+|[.'-]+$/g,'').replace(/\s+/g,' ');const k=t.toLowerCase();
      if(t.length<3||STOP.has(k))return;
      if(/^[a-z]/.test(t))return; /* fragments like «s Law» / «nRT», not terms */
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
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.taught-toggle');if(!b||b.dataset.wired)return;
    const rest=b.previousElementSibling;if(!rest)return;const open=rest.classList.contains('peek');rest.classList.toggle('peek',!open);
    if(!b.dataset.label)b.dataset.label=b.textContent;
    b.textContent=open?'إخفاء الباقي':b.dataset.label;b.setAttribute('aria-expanded',String(open));});
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.sp-more-videos');if(!b)return;
    const rest=b.previousElementSibling;if(rest)rest.hidden=false;b.remove();});
  document.addEventListener('click',e=>{
    const b=e.target.closest&&e.target.closest('.vp-play,.vp-yt-top');if(!b)return;
    const page=document.getElementById('videoPage');if(!page||page.hidden)return;
    const box=page.querySelector('.vp-player');if(!box||box.querySelector('iframe'))return;
    const vid=box.dataset.vid;if(!/^[A-Za-z0-9_-]{6,20}$/.test(vid||''))return;
    const f=document.createElement('iframe');
    f.className='vp-frame';f.title=box.dataset.title||'فيديو يوتيوب';
    f.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(vid)+'?autoplay=1&rel=0&playsinline=1';
    f.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';
    box.replaceChildren(f);
    const cta=page.querySelector('.vp-yt-top');
    if(cta){cta.disabled=true;cta.querySelector('span').textContent='الفيديو شغال فوق';}
    box.scrollIntoView({behavior:'smooth',block:'center'});
    f.focus({preventScroll:true});
  });
  window.__ensureSlots=ensureSlots;
  window.__playlistVideos=function(pid){
    if(pid==='walid-youssef-digital-logic'){
      const invite='https://t.me/+uPZ2rU-1G9BmYjI0';
      const walidVideos=[["01 Chapter01 Introduction to Digital Design: from mathematical logic to logic circuits", "45:52", "https://t.me/c/2256393831/2"], ["02 Chapter02-a Boolean Algebra and Logic Gates", "52:56", "https://t.me/c/2256393831/3"], ["03 Chapter02-b Boolean Algebra and Logic Gates", "49:18", "https://t.me/c/2256393831/4"], ["04 Chapter02-c Boolean Algebra and Logic Gates", "1:01:35", "https://t.me/c/2256393831/5"], ["05 Chapter03-a Gate-Level Minimization: K-Map", "1:25:19", "https://t.me/c/2256393831/6"], ["06 Chapter03-b Gate-Level Minimization: cont.", "1:04:03", "https://t.me/c/2256393831/7"], ["07 Chapter03-c Gate-Level Minimization: Verilog", "23:01", "https://t.me/c/2256393831/8"], ["08 Chapter04-a Combinational Logic: adders", "1:10:22", "https://t.me/c/2256393831/9"], ["09 Chapter04-b Combinational Logic: adders 2", "51:21", "https://t.me/c/2256393831/10"], ["10 Chapter04-c Combinational Logic: multipliers and comparators", "32:29", "https://t.me/c/2256393831/11"], ["11 Chapter04-d Combinational Logic: decoders & encoders", "46:44", "https://t.me/c/2256393831/12"], ["12 Chapter04-e Combinational Logic: multiplexers", "33:20", "https://t.me/c/2256393831/13"], ["13 Chapter05-a Synchronous Sequential Logic: latches & flip-flops", "58:44", "https://t.me/c/2256393831/14"], ["14 Chapter05-b Synchronous Sequential Logic: analysis", "1:08:52", "https://t.me/c/2256393831/15"], ["15 Chapter05-c Synchronous Sequential Logic: design 0", "41:14", "https://t.me/c/2256393831/16"], ["16 Chapter05-d Synchronous Sequential Logic: design 1", "1:05:47", "https://t.me/c/2256393831/17"], ["17 Chapter05-e Synchronous Sequential Logic: design 2", "48:44", "https://t.me/c/2256393831/18"], ["18 Chapter06-a Registers and Counters: load/up/down", "1:13:18", "https://t.me/c/2256393831/19"], ["19 Chapter06-b Serial Registers", "25:08", "https://t.me/c/2256393831/20"], ["20 Chapter06-c Serial Adders", "28:39", "https://t.me/c/2256393831/21"], ["21 Chapter06-d Universal Register and Ripple Counter", "31:33", "https://t.me/c/2256393831/22"]];
      return '<h3 class="sp-h">فيديوهات القائمة (21)</h3><p class="sub">الفيديوهات على Telegram بس، والقناة خاصة: <a target="_blank" rel="noopener" href="'+invite+'">انضم للقناة الأول</a> عشان تظهر لك. <span class="ext-badge">محتاج انضمام للقناة أولًا</span></p><div class="sp-videos">'+
        walidVideos.map(v=>'<a class="sp-vid" target="_blank" rel="noopener" href="'+v[2]+'"><img loading="lazy" decoding="async" width="480" height="270" src="/walid-youssef/cover.jpg" alt=""><span dir="ltr">'+esc(v[0])+' · '+esc(v[1])+'</span><span class="ext-badge">محتاج انضمام للقناة أولًا</span></a>').join('')+'</div>';
    }
    if(!slotsReady){ensureSlots().then(()=>{if(typeof routeDoctor==='function')routeDoctor();});
      return '<h3 class="sp-h">فيديوهات القائمة</h3><p class="sub">بنحمل الفيديوهات…</p>';}
    const list=byPid[pid]||[];
    if(!list.length)return '';
    const allHeads=list.flatMap(o=>o.heads||[]);
    const plTerms=termsOf(allHeads);
    const taught=plTerms.length?('<h3 class="sp-h">اللي هتتعلمه في القائمة</h3><div class="taught">'+taughtBlock([],plTerms,'عرض كل اللي اتشرح في القائمة')+'</div>'):'';
    const vidCard=o=>'<a class="sp-vid" href="#video='+o.v+'@'+encodeURIComponent(pid)+'"><img loading="lazy" decoding="async" width="480" height="270" src="https://i.ytimg.com/vi/'+o.v+'/hqdefault.jpg" alt=""><span>'+esc(o.t)+'</span></a>';
    const first=list.slice(0,12),rest=list.slice(12);
    return taught+'<h3 class="sp-h">فيديوهات القائمة ('+list.length+')</h3><div class="sp-videos">'+
      first.map(vidCard).join('')+'</div>'+
      (rest.length?'<div class="sp-videos sp-videos-rest" hidden>'+rest.map(vidCard).join('')+'</div>'+
        '<button type="button" class="sp-more-videos">عرض كل الفيديوهات ('+list.length+')</button>':'');
  };
  window.__openVideo=function(vid,pid){
    if(!slotsReady){ensureSlots().then(()=>window.__openVideo(vid,pid));return;}
    const o=byVid[vid];const page=document.getElementById('videoPage');
    if(!o){page.hidden=true;document.body.classList.remove('video-open');return;}
    const pl=DATA.find(d=>d.pid===(pid||o.pid));
    /* doc===null: explainer deliberately not shown (Bilal 2027-01-02, Khalbs) */
    const docName=o.doc===null?'':(o.doc||((pl&&pl.doctors&&pl.doctors[0])?docKey(pl.doctors[0]):''));
    /* same doctor card as the doctors section, via doctorCard (app-01) */
    const docCard=docName?('<section class="vp-sec vp-sec-doc"><h3 class="vp-sec-h">اللي بيشرح الفيديو</h3>'+(window.doctorCard?doctorCard(docName):'')+'</section>'):'';
    const descText=(typeof VIDEO_DESC!=='undefined'&&VIDEO_DESC[o.v])||'';
    const descHtml=descText?('<section class="vp-sec vp-sec-desc"><h3 class="vp-sec-h">وصف الفيديو</h3><div class="vp-desc"><p class="vp-desc-body clamped" id="vpDescBody">'+esc(descText).replace(/(https?:\/\/[^\s]+)/g,'<a target="_blank" rel="noopener" href="$1">$1</a>')+'</p><button type="button" class="vp-desc-toggle" id="vpDescToggle" aria-expanded="false">عرض الوصف كامل</button></div></section>'):'';
    const ytUrl='https://www.youtube.com/watch?v='+o.v+(pid?'&list='+encodeURIComponent(pid):'');
    /* Bilal 2027-01-02: «الملفات اللي تحت الفيديوهات المفروض تكون أقرب
       للفيديو» — the file/transcript section used to sit last, after the
       doctor card, description and topics, far below the video itself.
       It now comes first, directly under the video head. */
    const filesHtml='<section class="vp-sec vp-sec-files"><h3 class="vp-sec-h">ملف ونص الفيديو</h3><div class="vp-files">'+
      ((window.VIDEO_PDFS&&window.VIDEO_PDFS[o.v])||[]).map(p=>p[2]==='telegram'?'<a class="vp-pdf vp-tg" target="_blank" rel="noopener" href="'+esc(p[1])+'">ملف المحاضرة على Telegram: '+esc(p[0])+' <span class="tg-access-badge">'+esc(p[3]||'')+'</span></a>':'<a class="vp-pdf" target="_blank" rel="noopener" href="'+esc(p[1])+'">'+(/\.pdf$/i.test(p[0])?'PDF المحاضرة: ':'ملف المحاضرة: ')+esc(p[0])+'</a>').join('')+
      '<a class="vp-transcript" href="#transcript='+o.v+'">نص الفيديو</a></div></section>';
    /* Bilal 2027-01-02: video page like the playlist page — image on the
       right, video details on the left, everything else below. */
    /* Bilal 2027-01-02: play YouTube videos inside our page instead of
       sending the student to YouTube. The thumbnail is a light facade;
       the real player (youtube-nocookie) loads only on tap, so the page
       stays fast and nothing tracks the student before he presses play. */
    page.innerHTML=backBtn+'<div class="vp-top"><div class="vp-player" data-vid="'+esc(o.v)+'" data-title="'+esc(o.t)+'"><button type="button" class="vp-play" aria-label="شغّل الفيديو هنا في الصفحة"><img class="vp-thumb" src="https://i.ytimg.com/vi/'+o.v+'/hqdefault.jpg" alt=""><span class="vp-play-icon" aria-hidden="true"></span></button></div>'+
      '<div class="vp-head"><h2 class="vp-title">'+esc(o.t)+'</h2>'+
      '<p class="vp-meta">'+esc([o.s,pl?dispSubject(pl.subject):''].filter(Boolean).join(' · '))+'</p>'+
      '<button type="button" class="vp-yt vp-yt-top"><img class="vp-yt-logo" src="/icons/youtube.svg" alt=""><span>شغّل الفيديو هنا</span></button>'+
      '<a class="vp-yt-fallback" target="_blank" rel="noopener" href="'+ytUrl+'">لو المشغّل ما اشتغلش، افتح الفيديو على يوتيوب</a></div></div>'+
      '<div class="vp-sections">'+filesHtml+docCard+descHtml+
      (o.heads&&o.heads.length?'<section class="vp-sec vp-sec-taught"><h3 class="vp-sec-h">في الفيديو ده</h3><div class="taught">'+taughtBlock(o.heads,termsOf(o.heads),'عرض كل اللي اتشرح في الفيديو')+'</div></section>':'')+
      '</div>';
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
