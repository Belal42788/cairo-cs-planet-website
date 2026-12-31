
/* material + contact + doctor profiles 2026-12-31 */


(function(){
  const grid=document.getElementById('matGrid'),q=document.getElementById('matQ'),
        yr=document.getElementById('matYear'),cnt=document.getElementById('matCount');
  function renderMat(){
    if(!grid)return;
    const val=(q.value||'').trim().toLowerCase(), y=yr.value;
    const rows=MATERIAL.filter(s=>(!y||String(s.year)===y)&&(!val||(s.name+' '+s.code+' '+s.department).toLowerCase().includes(val)));
    cnt.textContent=rows.length+' مادة';
    grid.innerHTML=rows.map(s=>{
      const links=[];
      if(s.drive_subject_folder)links.push('<a class="drive" target="_blank" rel="noopener" href="'+s.drive_subject_folder+'">درايف المادة</a>');
      (s.telegram||[]).forEach((u,i)=>links.push('<a target="_blank" rel="noopener" href="'+u+'">تيليجرام'+((s.telegram.length>1)?' '+(i+1):'')+'</a>'));
      (s.direct_files||[]).forEach(f=>{const u=f.url||f;if(u)links.push('<a target="_blank" rel="noopener" href="'+u+'">ملف مباشر</a>')});
      return '<article class="mat-card"><h3>'+s.name+' ('+s.code+')</h3><p class="mat-meta">سنة '+s.year+' · '+s.department+'</p><div class="mat-links">'+(links.join('')||'<span class="mat-meta">لسه مفيش لينك ماتيريال، اقترحه من تحت</span>')+'</div></article>';
    }).join('')||'<p class="sub">مش لاقيين مادة بالكلمة دي.</p>';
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
