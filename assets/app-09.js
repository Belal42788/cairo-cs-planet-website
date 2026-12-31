
/* lazy video data: load only when needed */
let __vidPromise=null;
function ensureVideos(){if(window.VIDEOS&&VIDEOS.length)return Promise.resolve();
 if(!__vidPromise)__vidPromise=new Promise(res=>{const sc=document.createElement('script');
  sc.src='/videos-data.js';sc.onload=()=>{VIDEOS=window.VIDEOS||[];VIDEO_DESC=window.VIDEO_DESC||{};res();};sc.onerror=res;document.head.appendChild(sc);});
 return __vidPromise;}
(function(){
 const sec=document.getElementById('videos');
 if(sec&&'IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();ensureVideos().then(()=>{const vq=document.getElementById('vq');if(vq)vq.dispatchEvent(new Event('input'));});}},{rootMargin:'600px'});io.observe(sec);}
 ['q','vq'].forEach(id=>{const el=document.getElementById(id);if(el)el.addEventListener('focus',()=>ensureVideos(),{once:true});});
 if(location.hash.includes('video='))ensureVideos().then(()=>dispatchEvent(new HashChangeEvent('hashchange')));
 addEventListener('hashchange',()=>{if(location.hash.includes('video=')&&!(window.VIDEOS&&VIDEOS.length))ensureVideos().then(()=>dispatchEvent(new HashChangeEvent('hashchange')));});
})();
