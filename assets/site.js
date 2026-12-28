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
  const gallery=$('.gallery'), frames=all('.slide',gallery);
  let idx=0,drag=null;
  const controls=$('.gallery-controls',gallery);controls.hidden=false;
  function photo(which){
    idx=(which+frames.length)%frames.length;
    frames.forEach((frame,i)=>{frame.hidden=i!==idx});
    $('.counter b',gallery).textContent=String(idx+1).padStart(2,'0');
  }
  photo(0);
  $('.prev',gallery).addEventListener('click',()=>photo(idx-1));
  $('.next',gallery).addEventListener('click',()=>photo(idx+1));
  gallery.addEventListener('keydown',e=>{if(e.key==='ArrowRight')photo(idx+1);if(e.key==='ArrowLeft')photo(idx-1)});
  gallery.addEventListener('touchstart',e=>{drag=e.touches.length===1?e.touches[0]:null},{passive:true});
  gallery.addEventListener('touchend',e=>{
    if(!drag||!e.changedTouches.length)return;
    const delta=e.changedTouches[0].clientX-drag.clientX;
    if(Math.abs(delta)>45&&Math.abs(e.changedTouches[0].clientY-drag.clientY)<60)photo(idx+(delta<0?1:-1));
    drag=null;
  },{passive:true});
  const trigger=$('.open-motion'), modal=$('.moa-player');
  // A new iframe per viewing keeps its history separate from the page.
  const blank=$('iframe',modal).cloneNode(false);
  let active=false;
  trigger.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||typeof modal.showModal!=='function')return;
    e.preventDefault();
    if(active || modal.open)return;
    const player=blank.cloneNode(false);
    player.src=trigger.href;
    modal.showModal();
    active=true;
    document.dispatchEvent(new CustomEvent('sv:mechanism',{detail:true}));
    $('iframe',modal).replaceWith(player);
    modal.focus({preventScroll:true});
  });
  function clear(){
    if(modal.open||!active)return;
    active=false;
    $('iframe',modal).replaceWith(blank.cloneNode(false));
    document.dispatchEvent(new CustomEvent('sv:mechanism',{detail:false}));
    trigger.focus({preventScroll:true});
  }
  function close(){
    if(!modal.open)return;
    modal.close();
    clear();
  }
  // A tap or drag ending on the backdrop must not interrupt the animation.
  $('button',modal).addEventListener('click',close);
  modal.addEventListener('close',clear);
  modal.addEventListener('cancel',e=>{e.preventDefault();close()});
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
