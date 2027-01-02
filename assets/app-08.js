
/* material + contact + doctor profiles 2026-12-31 */


(function(){
  const grid=document.getElementById('matGrid'),q=document.getElementById('matQ'),
        cnt=document.getElementById('matCount');
  let openYear=null;
  function renderMat(){
    if(!grid)return;
    const val=(q.value||'').trim().toLowerCase();
    const rows=MATERIAL.filter(s=>(!val||(s.name+' '+s.code+' '+s.department).toLowerCase().includes(val)));
    const escM=typeof esc==='function'?esc:(x=>String(x??''));
    const names=['','أولى','تانية','تالتة','رابعة'];
    if(!val&&!openYear){
      cnt.textContent='اختار سنتك';
      grid.innerHTML='<div class="mat-years">'+[1,2,3,4].map(yy=>{const ys=MATERIAL.filter(s=>s.year===yy);
        const tgN=ys.reduce((a,s)=>a+(s.telegram||[]).length,0),drN=ys.filter(s=>s.drive_subject_folder).length;
        return '<button type="button" class="mat-year-card" data-year="'+yy+'"><span class="mat-year-num">'+yy+'</span><span class="mat-year-main"><b>سنة '+names[yy]+'</b><span>'+ys.length+' مادة · تيليجرام '+tgN+' · درايف '+drN+'</span></span><span class="mat-year-arrow" aria-hidden="true">←</span></button>';}).join('')+'</div>';
      grid.querySelectorAll('.mat-year-card').forEach(b=>b.addEventListener('click',()=>{openYear=+b.dataset.year;renderMat();}));
      return;
    }
    const years=openYear&&!val?[openYear]:[1,2,3,4];
    const shown=rows.filter(s=>years.includes(s.year));
    cnt.textContent=shown.length+' مادة';
    const norm=c=>String(c||'').replace(/^س/,'CS').replace(/\s/g,'').toUpperCase();
    const pls=typeof DATA!=='undefined'?DATA:[];
    const link=(label,url,cls)=>'<a class="mat-link '+(cls||'')+'" target="_blank" rel="noopener" href="'+escM(url)+'">'+escM(label)+'</a>';
    const subjectCard=s=>{
      const codes=norm(s.code).split('&');
      const myPls=pls.filter(d=>norm(d.code).split('&').some(c=>codes.includes(c)));
      const groups=[];
      if(myPls.length)groups.push(['قوائم التشغيل',myPls.map(d=>link(d.playlist,'https://www.youtube.com/playlist?list='+d.pid,'yt')).join('')]);
      const dr=[];
      if(s.drive_subject_folder)dr.push(link('فولدر المادة على Drive',s.drive_subject_folder,'drive'));
      (s.direct_files||[]).forEach(f=>{const u=f.url||f;if(u&&/drive\.google/.test(u))dr.push(link('ملف على Drive',u,'drive'));});
      if(dr.length)groups.push(['Drive',dr.join('')]);
      const tg=(s.telegram||[]).map((u,i)=>link('قناة المادة على Telegram'+(s.telegram.length>1?' '+(i+1):''),u.url||u,'tg'));
      if(tg.length)groups.push(['Telegram',tg.join('')]);
      const web=(s.direct_files||[]).map(f=>f.url||f).filter(u=>u&&!/drive\.google/.test(u)).map(u=>link('موقع خارجي',u,'web'));
      if(web.length)groups.push(['مواقع',web.join('')]);
      return '<article class="mat-subject"><h4>'+escM(s.name)+' <span>'+escM(s.code)+'</span></h4>'+
        (groups.length?groups.map(g=>'<div class="mat-group"><h5>'+g[0]+'</h5><div class="mat-links">'+g[1]+'</div></div>').join(''):'<p class="sub">لسه مفيش لينكات للمادة دي.</p>')+'</article>';
    };
    const yearBlock=yy=>{
      const ys=shown.filter(s=>s.year===yy); if(!ys.length)return '';
      let extra='';
      if(yy===1)extra='<article class="mat-subject"><h4>روابط سنة أولى العامة</h4><div class="mat-group"><h5>مواقع</h5><div class="mat-links">'+
        link('ماتيريال سنة أولى','https://sites.google.com/view/science-first-level/home','web')+
        link('علومنجي','https://www.3loomangyana.site/','web')+'</div></div></article>';
      return '<section class="mat-year-block"><h3 class="mat-year">سنة '+names[yy]+'</h3><div class="mat-subjects">'+ys.map(subjectCard).join('')+extra+'</div></section>';
    };
    let h=(openYear&&!val?'<div class="mat-year-chips">'+[1,2,3,4].map(yy=>'<button type="button" class="mat-chip'+(yy===openYear?' on':'')+'" data-y="'+yy+'">سنة '+names[yy]+'</button>').join('')+'</div>':'')+years.map(yearBlock).join('');
    grid.innerHTML=h||'<p class="sub">مش لاقيين مادة بالكلمة دي.</p>';
    grid.querySelectorAll('.mat-chip').forEach(b=>b.addEventListener('click',()=>{openYear=+b.dataset.y;renderMat();}));
  }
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
