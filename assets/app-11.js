// UX batch: one search + year-by-year default
(function(){
  var q=document.getElementById('q'),vq=document.getElementById('vq'),mq=document.getElementById('matQ'),fy=document.getElementById('fYear');
  function sync(){[vq,mq].forEach(function(el){if(el&&el.value!==q.value){el.value=q.value;el.dispatchEvent(new Event('input',{bubbles:true}));}});}
  if(q){q.addEventListener('input',function(){if(q.value.trim()&&fy&&fy.value!=='الكل'){fy.value='الكل';fy.dispatchEvent(new Event('change',{bubbles:true}));}sync();});}
})();

/* Bilal 2027-01-02: skeleton placeholders — clear aria-busy once real
   content replaces them in each section. */
(function(){
  ['grid','vidList','docGrid','matGrid'].forEach(function(id){
    var el=document.getElementById(id);if(!el)return;
    var check=function(){if(!el.querySelector('.skl-card,.skl-doc,.skl-row')){el.removeAttribute('aria-busy');return true;}return false;};
    if(check())return;
    var mo=new MutationObserver(function(){if(check())mo.disconnect();});
    mo.observe(el,{childList:true});
  });
})();
