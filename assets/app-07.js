
/* Bilal 2026-12-31: full video transcript, lazy-loaded, searchable */
(function(){
  const NO_TR={'MQxwMbGeiOs':1,'jQ8iy6f1ykU':1};
  const page=document.getElementById('transcriptPage');
  const tnorm=s=>(s||'').toLowerCase().replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي');
  const tokens=q=>tnorm(q).replace(/[^a-z0-9\u0600-\u06ff]+/g,' ').split(' ').filter(w=>w.length>=3);
  let manifest=null;const shardCache={};
  async function loadManifest(){if(!manifest)manifest=await (await fetch('/transcript-index/manifest.json')).json();return manifest;}
  async function loadShard(tok){
    const key=[...tok].slice(0,2).map(c=>c.codePointAt(0).toString(16)).join('-');
    if(!(key in shardCache)){
      try{shardCache[key]=await (await fetch('/transcript-index/'+key+'.json')).json();}
      catch(e){shardCache[key]={};}
    }
    return shardCache[key];
  }
  window.__transcriptSearch=async function(q,limit){
    const toks=tokens(q);if(!toks.length)return[];
    const t0=performance.now();
    const man=await loadManifest();
    const lists=[];
    for(const tok of toks){const sh=await loadShard(tok);lists.push(new Set(sh[tok]||[]));}
    let ids=[...lists[0]].filter(i=>lists.every(s=>s.has(i)));
    if(!ids.length){
      const score={};lists.forEach(s=>s.forEach(i=>score[i]=(score[i]||0)+1));
      ids=Object.keys(score).map(Number).sort((a,b)=>score[b]-score[a]);
    }
    const out=[];
    for(const i of ids.slice(0,limit||4)){
      const vid=man.vids[i];let snip='';
      try{
        const txt=await (await fetch('/transcripts/'+vid+'.txt')).text();
        const n=tnorm(txt);let pos=-1;
        for(const tok of toks){pos=n.indexOf(tok);if(pos>=0)break;}
        if(pos>=0)snip='…'+txt.slice(Math.max(0,pos-70),pos+110).trim()+'…';
      }catch(e){}
      const meta=(typeof VIDEOS!=='undefined')?VIDEOS.find(v=>v.v===vid):null;
      out.push({vid:vid,title:meta?meta.t:vid,snip:snip});
    }
    window.__transcriptSearchMs=Math.round(performance.now()-t0);
    return out;
  };
  async function openTranscript(vid){
    const meta=(typeof VIDEOS!=='undefined')?VIDEOS.find(v=>v.v===vid):null;
    document.body.classList.add('transcript-open');
    page.hidden=false;
    page.innerHTML='<h2 class="tp-title">نص الفيديو</h2><p class="tp-meta">'+esc(meta?meta.t:vid)+'</p><div class="tp-note">بنحمّل النص…</div><div class="skl-text" aria-hidden="true"><span class="skl skl-line w85"></span><span class="skl skl-line w70"></span><span class="skl skl-line w85"></span><span class="skl skl-line w55"></span></div>';
    /* Direct transcript link: video data loads lazily, so the title
       fell back to the raw video id. Fill the real title once the
       data arrives (full visual audit 2027-01-02). */
    if(!meta)(async()=>{for(let i=0;i<50&&typeof ensureVideos!=='function';i++)await new Promise(r=>setTimeout(r,100));
      if(typeof ensureVideos==='function')await ensureVideos();})().then(()=>{
      const m2=(typeof VIDEOS!=='undefined')?VIDEOS.find(v=>v.v===vid):null;
      const el=page.querySelector('.tp-meta');
      if(m2&&el&&!page.hidden)el.textContent=m2.t;
    });
    scrollTo({top:0,left:0,behavior:'instant'});
    document.title='نص الفيديو — Cairo CS Planet';
    if(NO_TR[vid]){
      page.innerHTML='<h2 class="tp-title">نص الفيديو</h2><p class="tp-meta">'+esc(meta?meta.t:vid)+'</p><div class="tp-note">النص الكامل للفيديو ده لسه مش موجود عندنا.</div>';
      return;
    }
    try{
      const txt=await (await fetch('/transcripts/'+vid+'.txt')).text();
      const paras=[];let cur='';
      txt.split(' ').forEach(w=>{cur+=w+' ';if(cur.length>620){paras.push(cur.trim());cur='';}});
      if(cur.trim())paras.push(cur.trim());
      page.innerHTML='<h2 class="tp-title">نص الفيديو</h2><p class="tp-meta">'+esc(meta?meta.t:vid)+'</p><div class="tp-body">'+paras.map(p=>'<p>'+esc(p)+'</p>').join('')+'</div>';
    }catch(e){
      page.innerHTML='<h2 class="tp-title">نص الفيديو</h2><p class="tp-meta">'+esc(meta?meta.t:vid)+'</p><div class="tp-note">النص ما اتحمّلش، جرّب تاني وانت متصل بالنت.</div>';
    }
  }
  function routeTranscript(ev){
    /* router.js sync() replaceState()s the hash away to the clean path
       before this handler runs, so location.hash is already empty on a
       click — read the target from the event URL / pathname instead
       (Bilal 2027-01-02: transcript button did nothing). */
    const u=(ev&&ev.newURL)?new URL(ev.newURL):location;
    let m=u.hash.match(/^#transcript=([\w-]+)$/);
    if(!m)m=u.pathname.match(/^\/video\/([\w-]+)\/transcript$/);
    if(m)openTranscript(m[1]);
    else{page.hidden=true;page.innerHTML='';document.body.classList.remove('transcript-open');}
  }
  addEventListener('hashchange',routeTranscript);
  addEventListener('popstate',routeTranscript);
  routeTranscript();
  /* append transcript hits to the global search panel */
  const q=document.getElementById('q');
  if(q){
    let timer,seq=0;
    q.addEventListener('input',()=>{
      clearTimeout(timer);const my=++seq;const val=q.value.trim();
      if(val.length<3)return;
      timer=setTimeout(async()=>{
        const panel=document.getElementById('globalResults');
        if(!panel||panel.hidden)return;
        const res=await window.__transcriptSearch(val,4);
        if(my!==seq||q.value.trim()!==val||panel.hidden||!res.length)return;
        panel.querySelectorAll('.gr-tr').forEach(e=>e.remove());
        const empty=panel.querySelector('.gr-item:not([data-pid]):not([data-doc]):not([href])');
        if(empty)empty.remove();
        res.forEach(r=>{
          const a=document.createElement('a');
          a.className='gr-item gr-tr';a.href='#video='+r.vid;
          a.innerHTML='<span class="gr-badge tr">اتقال في فيديو</span><span class="gr-t">'+esc(r.title)+'</span>'+(r.snip?'<span class="gr-snip">'+esc(r.snip)+'</span>':'');
          panel.appendChild(a);
        });
        panel.classList.toggle('up',document.getElementById('searchDock').getBoundingClientRect().bottom>innerHeight-320);
      },450);
    });
  }
})();
