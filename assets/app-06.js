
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
  window.__ensureSlots=ensureSlots;
  window.__playlistVideos=function(pid){
    if(!slotsReady){ensureSlots().then(()=>{if(typeof routeDoctor==='function')routeDoctor();});
      return '<h3 class="sp-h">فيديوهات القائمة</h3><p class="sub">بنحمل الفيديوهات…</p>';}
    const list=byPid[pid]||[];
    if(!list.length)return '';
    return '<h3 class="sp-h">فيديوهات القائمة ('+list.length+')</h3><div class="sp-videos">'+
      list.map(o=>'<a class="sp-vid" href="#video='+o.v+'@'+encodeURIComponent(pid)+'"><img loading="lazy" decoding="async" width="480" height="360" src="https://i.ytimg.com/vi/'+o.v+'/hqdefault.jpg" alt=""><span>'+esc(o.t)+'</span></a>').join('')+'</div>';
  };
  window.__openVideo=function(vid,pid){
    if(!slotsReady){ensureSlots().then(()=>window.__openVideo(vid,pid));return;}
    const o=byVid[vid];const page=document.getElementById('videoPage');
    if(!o){page.hidden=true;document.body.classList.remove('video-open');return;}
    const pl=DATA.find(d=>d.pid===(pid||o.pid));
    const docName=o.doc||((pl&&pl.doctors&&pl.doctors[0])?docKey(pl.doctors[0]):'');
    const docCard=docName?('<div class="vp-doc"><a class="vp-doc-main" href="#doctor='+encodeURIComponent(docName)+'">'+docAva(docName)+'<span class="vp-doc-text"><span class="vp-doc-name">'+esc(titleName(docName))+'</span><span class="vp-doc-sub">اللي بيشرح الفيديو'+(o.s?' · '+esc(o.s):'')+'</span></span></a>'+(contactLinks(docName)||'')+'</div>'):'';
    const descText=(typeof VIDEO_DESC!=='undefined'&&VIDEO_DESC[o.v])||'';
    const descHtml=descText?('<div class="vp-desc"><h3 class="vp-desc-h">وصف الفيديو</h3><p class="vp-desc-body clamped" id="vpDescBody">'+esc(descText).replace(/(https?:\/\/[^\s]+)/g,'<a target="_blank" rel="noopener" href="$1">$1</a>')+'</p><button type="button" class="vp-desc-toggle" id="vpDescToggle" aria-expanded="false">عرض الوصف كامل</button></div>'):'';
    page.innerHTML=backBtn+'<img class="vp-thumb" src="https://i.ytimg.com/vi/'+o.v+'/hqdefault.jpg" alt="">'+
      '<h2 class="vp-title">'+esc(o.t)+'</h2>'+
      '<p class="vp-meta">'+esc([o.s,pl?dispSubject(pl.subject):''].filter(Boolean).join(' · '))+'</p>'+
      docCard+descHtml+
      (o.heads&&o.heads.length?'<h3 class="vp-h">في الفيديو ده</h3><ul class="vp-heads">'+o.heads.map(h=>'<li>'+esc(h)+'</li>').join('')+'</ul>':'')+
      ((window.VIDEO_PDFS&&window.VIDEO_PDFS[o.v])||[]).map(p=>'<a class="vp-pdf" target="_blank" rel="noopener" href="'+esc(p[1])+'">'+(/\.pdf$/i.test(p[0])?'PDF المحاضرة: ':'ملف المحاضرة: ')+esc(p[0])+'</a>').join('')+
      '<a class="vp-transcript" href="#transcript='+o.v+'">نص الفيديو</a>'+'<a class="vp-yt" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v='+o.v+(pid?'&list='+encodeURIComponent(pid):'')+'">شوف الفيديو على يوتيوب</a>';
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
