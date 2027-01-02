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
    if(!matPromise)matPromise=Promise.all([fetchJson('/drive-live.json'),fetchJson('/telegram-live.json'),fetchJson('/telegram-files.json')])
      .then(([drive,tg,tgFiles])=>{
        const byCode={};
        const add=(src,kind)=>{Object.entries((src&&src.subjects)||{}).forEach(([code,items])=>{
          const k=normCode(code);byCode[k]=byCode[k]||{};byCode[k][kind]=items;});};
        add(drive,'drive');add(tg,'telegram');add(tgFiles,'telegramFiles');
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
        /* Bilal 2027-01-02: folder rows looked exactly like file buttons,
           so he read them as the file link itself. Folder = navy bar with
           a folder icon and a chevron; file = white row with a file icon
           and an «افتح الملف» chip, indented under its folder. */
        const folderIco='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
        const fileIco='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>';
        const chev='<svg class="lf-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
        h+='<h3 class="sp-h">ملفات المادة على Drive ('+files.length+' ملف)</h3>'+
          '<p class="lf-hint">الملفات متقسمة فولدرات. دوس على اسم الفولدر عشان يفتح، ودوس على أي ملف تحته عشان يفتح على Drive.</p>'+
          [...groups.entries()].map(([g,items])=>
            '<details class="live-files"><summary>'+folderIco+
            '<span class="lf-gname">'+esc(gLabel(g))+'</span>'+
            '<span class="lf-count">'+items.length+' ملف</span>'+chev+'</summary>'+
            '<div class="sp-list lf-list">'+items.map(f=>
              '<a class="lf-file" target="_blank" rel="noopener" href="'+esc(f.url)+'">'+fileIco+
              '<span class="lf-fname">'+esc(f.name)+'</span>'+
              '<span class="lf-open">افتح الملف ↗</span></a>').join('')+
            '</div></details>').join('');
      }
      /* all channel files from the pinned indexes + post-index scan
         (telegram-files.json), grouped like Drive; live new posts that
         are not in the index yet join as their own group */
      const tgFiles=codes.flatMap(c=>(byCode[c]||{}).telegramFiles||[]);
      const knownUrls=new Set(tgFiles.map(f=>f.url));
      posts.filter(p=>!knownUrls.has(p.url)).forEach(p=>
        tgFiles.push({name:p.text||'بوست جديد في القناة',url:p.url,cat:'جديد في القناة'}));
      if(tgFiles.length){
        const groups=new Map();
        tgFiles.forEach(f=>{const g=f.cat||'ملفات القناة';
          if(!groups.has(g))groups.set(g,[]);groups.get(g).push(f);});
        /* Bilal 2027-01-02: Telegram file lists look exactly like the
           Drive ones — folder bar with icon and count chip, file cards
           with icon, name and «افتح الملف» chip. */
        const tgFolderIco='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
        const tgFileIco='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>';
        const tgChev='<svg class="lf-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
        h+='<h3 class="sp-h">ملفات المادة على Telegram ('+tgFiles.length+' ملف)</h3>'+
          [...groups.entries()].map(([g,items])=>
            '<details class="live-files"><summary>'+tgFolderIco+
            '<span class="lf-gname">'+esc(g)+'</span>'+
            '<span class="lf-count">'+items.length+' ملف</span>'+tgChev+'</summary>'+
            '<div class="sp-list lf-list">'+items.map(f=>
              '<a class="lf-file" target="_blank" rel="noopener" href="'+esc(f.url)+'">'+tgFileIco+
              '<span class="lf-fname">'+esc(f.name)+'</span>'+
              '<span class="lf-open">افتح الملف ↗</span></a>').join('')+
            '</div></details>').join('');
      }
      if(!h)return;
      /* Bilal 2027-01-02: files used to sit inside the info column,
         making it three times the cover height and leaving the area
         under the cover completely empty. Files now go full width
         under the whole head (cover + info), before the videos. */
      const anchor=page.querySelector('.sp-docs')||page.querySelector('.sp-head');
      const div=document.createElement('div');
      div.className='live-mat';div.innerHTML=h;
      if(anchor)anchor.after(div);else page.appendChild(div);
    });
  }
  new MutationObserver(fillSubjectLive)
    .observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  addEventListener('hashchange',()=>setTimeout(fillSubjectLive,50));
})();
