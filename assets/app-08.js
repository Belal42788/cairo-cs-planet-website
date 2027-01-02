
/* material + contact + doctor profiles 2026-12-31 */


(function(){
  const grid=document.getElementById('matGrid'),q=document.getElementById('matQ'),
        yr=document.getElementById('matYear'),cnt=document.getElementById('matCount');
  let openYear=null;
  function renderMat(){
    if(!grid)return;
    const val=(q.value||'').trim().toLowerCase(), y=yr.value;
    const rows=MATERIAL.filter(s=>(!y||String(s.year)===y)&&(!val||(s.name+' '+s.code+' '+s.department).toLowerCase().includes(val)));
    const escM=typeof esc==='function'?esc:(x=>String(x??''));
    const names=['','أولى','تانية','تالتة','رابعة'];
    if(!val&&!y&&!openYear){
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
    const item=(s,label,url,cls)=>'<a class="mat-item '+(cls||'')+'" target="_blank" rel="noopener" href="'+escM(url)+'"><b>'+escM(s.name)+'</b><span>'+escM(s.code)+' · '+escM(label)+'</span></a>';
    const yearBlock=yy=>{
      const ys=shown.filter(s=>s.year===yy); if(!ys.length)return '';
      const tg=[],dr=[],web=[];
      ys.forEach(s=>{
        (s.telegram||[]).forEach((u,i)=>tg.push(item(s,'قناة تيليجرام'+(s.telegram.length>1?' '+(i+1):''),u.url||u,'tg')));
        if(s.drive_subject_folder)dr.push(item(s,'فولدر درايف',s.drive_subject_folder,'drive'));
        (s.direct_files||[]).forEach(f=>{const u=f.url||f;if(!u)return;
          if(/drive\.google/.test(u))dr.push(item(s,'ملف درايف',u,'drive'));
          else web.push(item(s,'موقع خارجي',u,'web'));});
      });
      if(yy===1){web.push('<a class="mat-item web" target="_blank" rel="noopener" href="https://sites.google.com/view/science-first-level/home"><b>ماتيريال سنة أولى</b><span>موقع خارجي</span></a>');
        web.push('<a class="mat-item web" target="_blank" rel="noopener" href="https://www.3loomangyana.site/"><b>علومنجي</b><span>موقع خارجي</span></a>');}
      const sec=(t,arr)=>arr.length?'<div class="mat-kind"><h4>'+t+'</h4><div class="mat-items">'+arr.join('')+'</div></div>':'';
      return '<section class="mat-year-block"><h3 class="mat-year">سنة '+names[yy]+'</h3>'+
        sec('تيليجرام',tg)+sec('درايف',dr)+sec('مواقع وروابط خارجية',web)+'</section>';
    };
    let h=(openYear&&!val?'<button type="button" class="mat-back" id="matBack">كل السنين</button>':'')+years.map(yearBlock).join('');
    grid.innerHTML=h||'<p class="sub">مش لاقيين مادة بالكلمة دي.</p>';
    const back=document.getElementById('matBack');
    if(back)back.addEventListener('click',()=>{openYear=null;renderMat();});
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
