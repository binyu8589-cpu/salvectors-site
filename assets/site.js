(() => {
  'use strict';
  const $=(key,root=document)=>root.querySelector(key);
  const all=(key,root=document)=>Array.from(root.querySelectorAll(key));
  document.addEventListener('click',event=>{
    const jump=event.target.closest('a[href^="#"]');
    if(jump && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      document.documentElement.style.scrollBehavior='smooth';
      setTimeout(()=>document.documentElement.style.removeProperty('scroll-behavior'),950);
    }
  });
  const mast=$('.top'), nav=$('#main-nav'), menu=$('.nav-menu');
  const small=matchMedia('(max-width: 930px)');
  function menuState(open){
    menu.hidden=!small.matches;
    menu.setAttribute('aria-expanded',String(open));
    nav.hidden=small.matches&&!open;
  }
  menuState(false);
  if (small.addEventListener) small.addEventListener('change',()=>menuState(false));
  else small.addListener(()=>menuState(false));
  menu.addEventListener('click',()=>menuState(nav.hidden));
  mast.addEventListener('focusout',e=>{if(e.relatedTarget&&!mast.contains(e.relatedTarget))menuState(false)});
  document.addEventListener('click',e=>{if(!menu.contains(e.target))menuState(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && !menu.hidden && !nav.hidden){menuState(false);menu.focus()}});
  const language=$('.language');
  const anchors=all('a',nav), areas=anchors.map(a=>$(a.hash));
  if(location.protocol!=='file:'){
    language.href=language.href.replace(/index[.]html$/,'');
  }
  const destination=language.href;
  function chooseLanguage(){
    const anchor=anchors.find(a=>a.hash===location.hash);
    language.href=destination+(anchor?anchor.hash:'');
  }
  chooseLanguage();window.addEventListener('hashchange',chooseLanguage);
  let ticking=false;
  function mark(){
    ticking=false;
    const y=mast.offsetHeight+Math.min(innerHeight*.22,158);
    let current=-1;
    for(let i=0;i<areas.length;i++)if(areas[i].getBoundingClientRect().top<=y) current=i;
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-5) current=areas.length-1;
    anchors.forEach((a,i)=>{if(i===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
    mast.classList.toggle('scrolled',scrollY>0);
  }
  function schedule(){if(!ticking){ticking=true;requestAnimationFrame(mark)}}
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);mark();
})();

// Reveal only the final, published figures. The numbers remain readable without JS.
(() => {
  const scores = document.querySelector('.vcc-ranks');
  if (!scores || !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const once = new IntersectionObserver(entries => {
    if (entries.some(item => item.isIntersecting)) {
      scores.classList.add('revealed');
      once.disconnect();
    }
  }, {threshold: .3});
  once.observe(scores);
})();
