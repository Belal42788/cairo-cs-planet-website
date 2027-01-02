/* lazy video data: load only when needed */
let __vidPromise=null;
function ensureVideos(){if(window.VIDEOS&&VIDEOS.length)return Promise.resolve();
 if(!__vidPromise)__vidPromise=new Promise(res=>{const sc=document.createElement('script');
  sc.src='/videos-data.js';sc.onload=()=>{VIDEOS=window.VIDEOS||[];VIDEO_DESC=window.VIDEO_DESC||{};
   /* Auto-sync (app-12): title changed on YouTube replaces the curated one;
      brand-new videos join search/videos with their playlist subject. */
   Promise.race([window.__liveReady||Promise.resolve(),
     new Promise(r=>setTimeout(r,3500))]).then(()=>{
     const live=window.__liveYT;
     if(live&&Array.isArray(live.playlists)){
       const byId=new Map(VIDEOS.map(v=>[v.v,v]));
       live.playlists.forEach(p=>{
         const pl=(typeof DATA!=='undefined')?DATA.find(d=>d.pid===p.pid):null;
         (p.videos||[]).forEach(([vid,t])=>{
           const o=byId.get(vid);
           if(o){const base=live.baseline&&live.baseline.videos[vid];
             if(base&&base!==t)o.t=t;}
           else{const no={v:vid,t,s:pl?pl.subject:'',k:''};
             VIDEOS.push(no);byId.set(vid,no);}
         });
       });
     }
     res();
   },()=>res());
  };sc.onerror=res;document.head.appendChild(sc);});
 return __vidPromise;}
(function(){
 const sec=document.getElementById('videos');
 if(sec&&'IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();ensureVideos().then(()=>{const vq=document.getElementById('vq');if(vq)vq.dispatchEvent(new Event('input'));});}},{rootMargin:'600px'});io.observe(sec);}
 ['q','vq'].forEach(id=>{const el=document.getElementById(id);if(el)el.addEventListener('focus',()=>ensureVideos(),{once:true});});
 if(location.hash.includes('video='))ensureVideos().then(()=>dispatchEvent(new HashChangeEvent('hashchange')));
 addEventListener('hashchange',()=>{if(location.hash.includes('video=')&&!(window.VIDEOS&&VIDEOS.length))ensureVideos().then(()=>dispatchEvent(new HashChangeEvent('hashchange')));});
})();
