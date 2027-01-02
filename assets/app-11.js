// UX batch: one search + year-by-year default
(function(){
  var q=document.getElementById('q'),vq=document.getElementById('vq'),mq=document.getElementById('matQ'),fy=document.getElementById('fYear');
  function sync(){[vq,mq].forEach(function(el){if(el&&el.value!==q.value){el.value=q.value;el.dispatchEvent(new Event('input',{bubbles:true}));}});}
  if(q){q.addEventListener('input',function(){if(q.value.trim()&&fy&&fy.value!=='الكل'){fy.value='الكل';fy.dispatchEvent(new Event('change',{bubbles:true}));}sync();});}
  if(fy&&!location.hash){fy.value='1';fy.dispatchEvent(new Event('change',{bubbles:true}));}
})();
