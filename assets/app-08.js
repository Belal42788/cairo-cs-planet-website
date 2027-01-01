
/* material + contact + doctor profiles 2026-12-31 */


(function(){
  const grid=document.getElementById('matGrid'),q=document.getElementById('matQ'),
        yr=document.getElementById('matYear'),cnt=document.getElementById('matCount');
  function renderMat(){
    if(!grid)return;
    const val=(q.value||'').trim().toLowerCase(), y=yr.value;
    const rows=MATERIAL.filter(s=>(!y||String(s.year)===y)&&(!val||(s.name+' '+s.code+' '+s.department).toLowerCase().includes(val)));
    cnt.textContent=rows.length+' مادة';
    /* Bilal 2026-12-31: material page reset — grouped by year, plain rows */
    const escM=typeof esc==='function'?esc:(x=>String(x??''));
    const row=s=>{
      const links=[];
      if(s.drive_subject_folder)links.push('<a class="drive" target="_blank" rel="noopener" href="'+escM(s.drive_subject_folder)+'">درايف</a>');
      (s.telegram||[]).forEach((u,i)=>links.push('<a target="_blank" rel="noopener" href="'+escM(u.url||u)+'">تيليجرام'+((s.telegram.length>1)?' '+(i+1):'')+'</a>'));
      (s.direct_files||[]).forEach(f=>{const u=f.url||f;if(u)links.push('<a target="_blank" rel="noopener" href="'+escM(u)+'">ملف مباشر</a>')});
      return '<article class="mat-card"><div class="mat-main"><h3>'+escM(s.name)+'</h3><p class="mat-meta"><span class="mat-code">'+escM(s.code)+'</span> '+escM(s.department)+'</p></div><div class="mat-links">'+(links.join('')||'<span class="mat-none">لسه مفيش لينك، اقترحه من تحت</span>')+'</div></article>';};
    let h='';
    [1,2,3,4].forEach(y=>{const ys=rows.filter(s=>s.year===y);
      if(ys.length)h+='<h3 class="mat-year">سنة '+['','أولى','تانية','تالتة','رابعة'][y]+'</h3>'+ys.map(row).join('');});
    const rest=rows.filter(s=>![1,2,3,4].includes(s.year));
    if(rest.length)h+='<h3 class="mat-year">مواد عامة</h3>'+rest.map(row).join('');
    grid.innerHTML=h||'<p class="sub">مش لاقيين مادة بالكلمة دي.</p>';
  }
  if(q){q.addEventListener('input',renderMat);yr.addEventListener('change',renderMat);renderMat();}
  const form=document.getElementById('contactForm');
  if(form)form.addEventListener('submit',e=>{
    e.preventDefault();
    const t=document.getElementById('cfType').value,su=document.getElementById('cfSubject').value,
          li=document.getElementById('cfLink').value,de=document.getElementById('cfDesc').value,
          na=document.getElementById('cfName').value;
    const body='النوع: '+t+'\nالمادة/الموضوع: '+su+'\nاللينك: '+li+'\nالوصف: '+de+'\nالاسم/التواصل: '+na+'\n\n(اقتراح للمراجعة قبل النشر على موقع Cairo CS Planet)';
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
