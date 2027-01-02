/* Auto-sync merge (Bilal 2027-01-02): YouTube + Drive + Telegram new.
   Data comes from youtube-live.json / drive-live.json / telegram-live.json,
   refreshed hourly by GitHub Actions (sync_youtube.py, sync_drive.py,
   sync_telegram.py). Designed covers stay (Bilal: الصور من الموقع حتى لو
   قديمة); curated titles stay while the YouTube title equals the frozen
   baseline (youtube-baseline.json) and follow YouTube once it changes.
   If a live file fails to load, the baked-in site data is used as-is. */
(function(){
  if(location.protocol==='file:')return;
  const normTitle=t=>String(t||'').replace(/دكتورة\s+/g,'د. ').replace(/دكتور\s+/g,'د. ').trim();
  const normCode=c=>String(c||'').replace(/^س/,'CS').replace(/\s/g,'').toUpperCase();
  const fetchJson=u=>fetch(u,{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);

  /* ---- YouTube: playlists, counts, new playlists/doctors ---- */
  window.__liveReady=Promise.all([fetchJson('/youtube-live.json'),fetchJson('/youtube-baseline.json')])
    .then(([live,baseline])=>{
      if(!live||!Array.isArray(live.playlists))return null;
      const out={playlists:live.playlists,baseline:baseline||{playlists:{},videos:{}}};
      window.__liveYT=out;
      if(typeof DATA==='undefined')return out;
      const known=new Map(DATA.map(d=>[d.pid,d]));
      let changed=false,newDoctor=false;
      live.playlists.forEach(p=>{
        const d=known.get(p.pid);
        if(d){
          if(p.count&&d.count!==p.count){d.count=p.count;changed=true;}
          const base=out.baseline.playlists[p.pid];
          if(base&&base!==p.title){d.playlist=normTitle(p.title);changed=true;}
          if(!d.img&&p.img){d.img=p.img;changed=true;}
          return;
        }
        /* brand-new playlist: classify from its title, cover from YouTube
           (no designed cover exists yet), doctor from the last brackets */
        const title=normTitle(p.title);
        const cm=title.match(/(CS|س|ر|ص|ف|ك|ع|Math)\s?(\d{3})/i);
        const code=cm?normCode(cm[1]+cm[2]):'';
        const year=cm?Math.floor(Number(cm[2])/100):0;
        const parens=[...title.matchAll(/\(([^)]*)\)/g)].map(m=>m[1].trim());
        const docRaw=parens.filter(x=>!/^(CS|س|ر|ص|ف|ك|ع|Math)\s?\d{3}$/i.test(x)).pop()||'';
        const doctors=docRaw?[docRaw]:[];
        const subject=title.replace(/\s*\([^)]*\)\s*$/,'').trim()||title;
        const nd={playlist:title,subject,code,doctor:doctors[0]||'',doctors,
          dept:'علوم عامة',year:(year>=1&&year<=4)?year:0,type:'محاضرات',
          pid:p.pid,count:p.count||0,img:p.img||''};
        DATA.push(nd);known.set(p.pid,nd);changed=true;
        doctors.forEach(n=>{
          const k=typeof docKey==='function'?docKey(n):n;
          if(k&&typeof DOCMAP!=='undefined'&&!DOCMAP.has(k)){
            DOCMAP.set(k,{name:n,subjects:new Set([subject]),lists:[nd]});
            newDoctor=true;
          }else if(k&&typeof DOCMAP!=='undefined'){
            const e=DOCMAP.get(k);e.subjects.add(subject);e.lists.push(nd);newDoctor=true;
          }
        });
      });
      if(changed&&typeof apply==='function')apply(false);
      if(newDoctor&&typeof renderDoctors==='function')renderDoctors();
      if(changed&&typeof window.__renderMat==='function')window.__renderMat();
      return out;
    }).catch(()=>null);

  /* ---- Drive files + new Telegram posts on the playlist page ---- */
  let matPromise=null;
  function loadMaterialLive(){
    if(!matPromise)matPromise=Promise.all([fetchJson('/drive-live.json'),fetchJson('/telegram-live.json')])
      .then(([drive,tg])=>{
        const byCode={};
        const add=(src,kind)=>{Object.entries((src&&src.subjects)||{}).forEach(([code,items])=>{
          const k=normCode(code);byCode[k]=byCode[k]||{};byCode[k][kind]=items;});};
        add(drive,'drive');add(tg,'telegram');
        return byCode;
      }).catch(()=>({}));
    return matPromise;
  }
  function currentPid(){
    const h=location.hash.match(/^#subject=(.+)$/);
    if(h)return decodeURIComponent(h[1]);
    const p=location.pathname.match(/^\/playlist\/(.+)$/);
    return p?decodeURIComponent(p[1]):'';
  }
  function fillSubjectLive(){
    const page=document.getElementById('subjectPage');
    if(!page||page.hidden)return;
    const pid=currentPid();
    /* subject page re-renders when video slots arrive, wiping .live-mat;
       refill whenever it is gone, not only once per pid */
    if(!pid||(page.dataset.liveFilled===pid&&page.querySelector('.live-mat')))return;
    if(page.dataset.liveFilling===pid)return;
    const d=(typeof DATA!=='undefined')?DATA.find(x=>x.pid===pid):null;
    if(!d||!d.code)return;
    page.dataset.liveFilling=pid;
    loadMaterialLive().then(byCode=>{
      delete page.dataset.liveFilling;
      page.dataset.liveFilled=pid;
      if(page.hidden||currentPid()!==pid)return;
      const codes=d.code.split(/\s*&\s*|\//).map(normCode);
      const files=codes.flatMap(c=>(byCode[c]||{}).drive||[]);
      const posts=codes.flatMap(c=>(byCode[c]||{}).telegram||[])
        .sort((a,b)=>(b.date||0)-(a.date||0)).slice(0,20);
      let h='';
      if(files.length){
        const groups=new Map();
        files.forEach(f=>{const g=f.path||'ملفات المادة';
          if(!groups.has(g))groups.set(g,[]);groups.get(g).push(f);});
        /* drop the folder prefix every group repeats («Chemistry - Chem102 / »)
           so each row names only what differs */
        const gnames=[...groups.keys()];let prefix='';
        if(gnames.length>1){const seg=gnames.map(g=>g.split(' / ')),first=seg[0];
          for(let i=0;i<first.length-1;i++){
            if(seg.every(x=>x[i]===first[i]))prefix=first.slice(0,i+1).join(' / ')+' / ';else break;}}
        const gLabel=g=>{let x=prefix&&g.startsWith(prefix)?g.slice(prefix.length):g;
          x=x.replace(/\s*\/\s*/g,' · ').trim();return x||'ملفات المادة';};
        h+='<h3 class="sp-h">ملفات المادة على Drive ('+files.length+')</h3>'+
          [...groups.entries()].map(([g,items])=>
            '<details class="live-files"><summary>'+esc(gLabel(g))+' ('+items.length+')</summary>'+
            '<div class="sp-list">'+items.map(f=>
              '<a target="_blank" rel="noopener" href="'+esc(f.url)+'">'+esc(f.name)+'</a>').join('')+
            '</div></details>').join('');
      }
      if(posts.length){
        h+='<h3 class="sp-h">جديد في قناة Telegram</h3><div class="sp-list">'+
          posts.map(p=>'<a target="_blank" rel="noopener" href="'+esc(p.url)+'">'+
            esc(p.text||'بوست جديد في القناة')+'</a>').join('')+'</div>';
      }
      if(!h)return;
      const anchor=page.querySelector('.sp-actions');
      const div=document.createElement('div');
      div.className='live-mat';div.innerHTML=h;
      if(anchor)anchor.after(div);else page.appendChild(div);
    });
  }
  new MutationObserver(fillSubjectLive)
    .observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  addEventListener('hashchange',()=>setTimeout(fillSubjectLive,50));
})();
