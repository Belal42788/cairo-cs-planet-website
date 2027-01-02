
/* material + contact + doctor profiles 2026-12-31 */


(function(){
  window.__renderMat=()=>renderMat();
  const grid=document.getElementById('matGrid'),q=document.getElementById('matQ'),
        cnt=document.getElementById('matCount');
  let openYear=1; /* Bilal: enter material directly, year chips on top */
  function renderMat(){
    if(!grid)return;
    const val=(q.value||'').trim().toLowerCase();
    /* Bilal: subjects in department-plan order (term 1 then term 2,
       compulsory then electives); off-plan subjects (e.g. Electronics)
       stay, at the end of their year under «مواد إضافية». */
    const PLAN_ORDER=['ر110','ر131','ص100','ف101','ك101','ر132','ر170','CS101','ف102','ك102','ع101','ع102','ع103','ع108',
      'ر211','ر231','ر271','CS201','ص201','ر212','ر213','ر232','ر241','ر272','CS202',
      'CS302','CS304','CS305','CS307','CS309','ر305','ر331','ر351','ر355','ر361','CS316',
      'CS303','CS306','CS308','ر306','ر311','ر332','ر352','ر356','ر362','CS317',
      'ر411','CS401','CS403','ر441','ر481','CS406','CS415','CS417','CS426',
      'CS402','CS407','CS408','ر442','ر451','ر482','CS427','CS428','ر493','ر494'];
    const planIdx=c=>{const i=PLAN_ORDER.indexOf(String(c||'').replace(/^س/,'CS').replace(/\s/g,''));return i<0?999:i;};
    const f=window.__filterState?window.__filterState():null;
    const rows=MATERIAL.filter(s=>(!f||window.__materialMatchesFilter(s,f))&&(!val||(s.name+' '+s.code+' '+s.department).toLowerCase().includes(val)))
      .slice().sort((a,b)=>a.year-b.year||planIdx(a.code)-planIdx(b.code));
    const escM=typeof esc==='function'?esc:(x=>String(x??''));
    const names=['','أولى','تانية','تالتة','رابعة'];
    const years=f&&f.year!=='الكل'?[Number(f.year)]:openYear&&!val?[openYear]:[1,2,3,4];
    const shown=rows.filter(s=>years.includes(s.year));
    cnt.textContent=shown.length+' مادة';
    const norm=c=>String(c||'').replace(/^س/,'CS').replace(/\s/g,'').toUpperCase();
    const pls=typeof DATA!=='undefined'?DATA:[];
    const ICONS={drive:'<svg viewBox="0 0 87.3 78" aria-hidden="true"><path fill="#0066da" d="M6.6 66.85l3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z"/><path fill="#00ac47" d="M43.65 25l-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0 -1.2 4.5h27.5z"/><path fill="#ea4335" d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z"/><path fill="#00832d" d="M43.65 25l13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z"/><path fill="#2684fc" d="M59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2l-7.55-13.05z"/><path fill="#ffba00" d="M73.4 26.5l-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z"/></svg>',tg:'<svg viewBox="0 0 448 512" aria-hidden="true"><path d="M446.7 98.6l-67.6 318.8c-5.1 22.5-18.4 28.1-37.3 17.5l-103-75.9-49.7 47.8c-5.5 5.5-10.1 10.1-20.7 10.1l7.4-104.9 190.9-172.5c8.3-7.4-1.8-11.5-12.9-4.1L117.8 284 16.2 252.2c-22.1-6.9-22.5-22.1 4.6-32.7L418.2 66.4c18.4-6.9 34.5 4.1 28.5 32.2z"/></svg>',yt:'<img src="/icons/youtube.svg" alt="" aria-hidden="true">'};
    /* Bilal: subject row = name + Drive/Telegram/YouTube logos only.
       One link opens directly; several open a short choice list under the row. */
    const iconBtn=(kind,label,items)=>{
      if(!items.length)return '<span class="mat-ic off '+kind+'" aria-hidden="true">'+ICONS[kind]+'</span>';
      if(items.length===1)return '<a class="mat-ic '+kind+'" target="_blank" rel="noopener" href="'+escM(items[0][1])+'" aria-label="'+escM(label)+'" title="'+escM(label)+'">'+ICONS[kind]+'</a>';
      return '<button type="button" class="mat-ic '+kind+'" data-choice aria-expanded="false" aria-label="'+escM(label)+' ('+items.length+')" title="'+escM(label)+'">'+ICONS[kind]+'<b>'+items.length+'</b></button>'+
        '<span class="mat-choice" hidden>'+items.map(it=>'<a target="_blank" rel="noopener" href="'+escM(it[1])+'">'+escM(it[0])+'</a>').join('')+'</span>';
    };
    const subjectCard=s=>{
      const codes=norm(s.code).split('&');
      const yt=pls.filter(d=>!d.external&&norm(d.code).split('&').some(c=>codes.includes(c)))
        .map(d=>[d.playlist,'https://www.youtube.com/playlist?list='+d.pid]);
      const dr=[];
      if(s.drive_subject_folder)dr.push(['فولدر المادة',s.drive_subject_folder]);
      (s.direct_files||[]).forEach(f=>{const u=f.url||f;if(u&&/drive\.google/.test(u))dr.push(['ملف إضافي',u]);});
      const tg=(s.telegram||[]).map((u,i)=>[(u.label||('قناة المادة'+(s.telegram.length>1?' '+(i+1):''))),u.url||u]);
      const skey=norm(s.code).split('&')[0];
      return '<article class="mat-subject"><div class="mat-row"><a class="mat-sub-name mat-sub-link" href="#material-subject='+encodeURIComponent(skey)+'">'+escM(s.name)+'</a><span class="mat-code">'+escM(s.code)+'</span>'+
        '<span class="mat-ics">'+iconBtn('drive','Drive '+s.name,dr)+iconBtn('tg','Telegram '+s.name,tg)+iconBtn('yt','YouTube '+s.name,yt)+'</span></div></article>';
    };
    const yearBlock=yy=>{
      const ys=shown.filter(s=>s.year===yy); if(!ys.length)return '';
      let extra='';
      if(yy===1&&!val)extra='<article class="mat-subject mat-extra-links"><div class="mat-row"><span class="mat-sub-name">روابط عامة</span>'+
        '<span class="mat-ics"><a class="mat-ic mat-web" target="_blank" rel="noopener" href="https://sites.google.com/view/science-first-level/home">ماتيريال سنة أولى</a>'+
        '</span></div></article>';
      const inPlan=ys.filter(s=>planIdx(s.code)<999),offPlan=ys.filter(s=>planIdx(s.code)>=999);
      /* Bilal 2027-01-02: division by terms too — each year split into
         ترم أول / ترم تاني from the official plan; subjects the plan
         does not place stay under «من غير ترم محدد», never guessed. */
      const termOf=window.__termOfCode||(()=>0);
      const termBlock=(label,list)=>list.length?'<p class="mat-term-label">'+label+'</p>'+list.map(subjectCard).join(''):'';
      return '<section class="mat-year-block"><h3 class="mat-year">سنة '+names[yy]+'</h3><div class="mat-subjects">'+
        termBlock('ترم أول',inPlan.filter(s=>termOf(s.code)===1))+
        termBlock('ترم تاني',inPlan.filter(s=>termOf(s.code)===2))+
        termBlock('من غير ترم محدد',inPlan.filter(s=>!termOf(s.code)))+
        (offPlan.length?'<p class="mat-extra-label">مواد إضافية</p>'+offPlan.map(subjectCard).join(''):'')+extra+'</div></section>';
    };
    let h=(!val?'<div class="mat-year-chips" role="tablist" aria-label="اختار السنة">'+[1,2,3,4].map(yy=>'<button type="button" role="tab" aria-selected="'+(yy===(f&&f.year!=='الكل'?Number(f.year):openYear))+'" class="mat-chip'+(yy===(f&&f.year!=='الكل'?Number(f.year):openYear)?' on':'')+'" data-y="'+yy+'">سنة '+names[yy]+'<small>'+MATERIAL.filter(x=>x.year===yy).length+' مادة</small></button>').join('')+'</div>':'')+years.map(yearBlock).join('');
    grid.innerHTML=h||'<p class="sub">مش لاقيين مادة بالكلمة دي.</p>';
    grid.querySelectorAll('.mat-chip').forEach(b=>b.addEventListener('click',()=>{openYear=+b.dataset.y;
      const fy=document.getElementById('fYear');
      if(fy&&fy.value!==b.dataset.y){fy.value=b.dataset.y;fy.dispatchEvent(new Event('change'));}
      else renderMat();}));
    grid.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>{
      const panel=b.nextElementSibling,open=panel.hidden;
      grid.querySelectorAll('.mat-choice').forEach(x=>x.hidden=true);
      grid.querySelectorAll('[data-choice]').forEach(x=>x.setAttribute('aria-expanded','false'));
      panel.hidden=!open;b.setAttribute('aria-expanded',String(open));
    }));
  }
  /* Bilal: tapping anywhere else on screen hides the choice list */
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-choice]'))return;
    grid.querySelectorAll('.mat-choice').forEach(x=>x.hidden=true);
    grid.querySelectorAll('[data-choice]').forEach(x=>x.setAttribute('aria-expanded','false'));
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){
    grid.querySelectorAll('.mat-choice').forEach(x=>x.hidden=true);
    grid.querySelectorAll('[data-choice]').forEach(x=>x.setAttribute('aria-expanded','false'));}});
  if(q){q.addEventListener('input',renderMat);renderMat();}
  const form=document.getElementById('contactForm');
  if(form)form.addEventListener('submit',e=>{
    e.preventDefault();
    const t=document.getElementById('cfType').value,su=document.getElementById('cfSubject').value,
          li=document.getElementById('cfLink').value,de=document.getElementById('cfDesc').value,
          na=document.getElementById('cfName').value,co=document.getElementById('cfCollege').value,un=document.getElementById('cfUniversity').value,yr=document.getElementById('cfYear').value;
    const body='النوع: '+t+'\nالمادة/الموضوع: '+su+'\nاللينك: '+li+'\nالوصف: '+de+'\nالكلية: '+co+'\nالجامعة: '+un+'\nالسنة الدراسية: '+yr+'\nالاسم/التواصل: '+na+'\n\n(اقتراح للمراجعة قبل النشر على موقع Cairo CS Planet)';
    location.href='mailto:Cairosciencecomputerscience@gmail.com?subject='+encodeURIComponent(t+': '+su)+'&body='+encodeURIComponent(body);
  });
  // doctor achievement panel, injected after head panel
  const page=document.getElementById('doctorPage');
  if(page)new MutationObserver(()=>{
    const h=page.querySelector('.doc-head-panel');
    if(!h||page.querySelector('.doc-profile-panel'))return;
    const m=decodeURIComponent(location.hash).match(/doctor=([^&]+)/);if(!m)return;
    const p=DOC_PROFILE[m[1]];if(!p)return;
    const sec=document.createElement('section');sec.className='doc-panel doc-profile-panel';
    sec.innerHTML='<h3 class="doc-panel-title">نبذة وإنجازات</h3>'+(p.line?'<p class="doc-profile-line"></p>':'')+(p.url?'<a class="doc-profile-link" target="_blank" rel="noopener">البروفايل الأكاديمي</a>':'');
    if(p.line)sec.querySelector('.doc-profile-line').textContent=p.line;
    if(p.url)sec.querySelector('.doc-profile-link').href=p.url;
    h.after(sec);
  }).observe(page,{childList:true});
})();
