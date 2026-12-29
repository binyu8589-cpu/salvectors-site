(() => {
  'use strict';
  const stage=document.querySelector('[data-sv-stage]');
  if (!stage || stage.dataset.svReady) return;
  stage.dataset.svReady='true';
  const loop=stage.querySelector('.sv-back video');
  const toggle=stage.querySelector('.sv-toggle');
  const ring=toggle.querySelector('circle');
  const link=stage.querySelector('.sv-watch');
  const modal=document.getElementById(link.getAttribute('aria-controls'));
  const film=modal.querySelector('video');
  const close=modal.querySelector('button');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const savesData=!!(navigator.connection && navigator.connection.saveData);
  let enabled=!reduce.matches && !savesData, inView=!('IntersectionObserver' in window);
  let storyOpen=!!document.querySelector('#story-player[open]'), pendingAnchor=location.hash==='#stories' && document.readyState!=='complete';
  // The initial observation may precede fragment scrolling on a cold page load.
  if(pendingAnchor) window.addEventListener('load',()=>requestAnimationFrame(()=>{
    pendingAnchor=false;
    const bounds=stage.getBoundingClientRect();
    inView=bounds.bottom>0 && bounds.top<innerHeight;
    reconcile();
  }),{once:true});
  document.addEventListener('sv:story',event=>{
    storyOpen=event.detail;
    if (storyOpen && loop.hasAttribute('src') && loop.networkState===2) {
      loop.pause();
      loop.removeAttribute('src');
      loop.load();
    }
    reconcile();
  });
  let demonstrating=false;
  document.addEventListener('sv:mechanism',event=>{demonstrating=event.detail;reconcile()});
  loop.muted=true;
  let localTrack;
  function ensureCaptions(){
    if (location.protocol==='file:' && film.dataset.offlineCues && window.VTTCue) {
      if (localTrack) return;
      const lines=JSON.parse(film.dataset.offlineCues);
      localTrack=film.addTextTrack('subtitles',film.dataset.caption,film.dataset.srclang);
      for (const [start,end,words] of lines) localTrack.addCue(new VTTCue(start,end,words));
      localTrack.mode='disabled';
      return;
    }
    if(!['https:','http:'].includes(location.protocol)||!film.dataset.subtitles||film.querySelector('track'))return;
    const captions=document.createElement('track');
    captions.kind='subtitles';
    captions.srclang=film.dataset.srclang;
    captions.label=film.dataset.caption;
    captions.src=film.dataset.subtitles;
    film.append(captions);
  }
  const update=() => {
    const playing=!loop.paused && !loop.ended;
    const title=playing ? toggle.dataset.pause : toggle.dataset.play;
    toggle.toggleAttribute('data-playing',playing);
    toggle.setAttribute('aria-label',title);
    toggle.title=title;
    toggle.hidden=!!loop.error;
  };
  function reconcile(){
    if(pendingAnchor || storyOpen || demonstrating || !enabled || !inView || document.hidden || modal.open) {
      loop.pause();
      update();
      return;
    }
    if (!loop.hasAttribute('src')) loop.src=loop.dataset.src;
    loop.play().catch(update);
  }
  loop.addEventListener('playing',update);
  loop.addEventListener('pause',update);
  loop.addEventListener('error',update);
  loop.addEventListener('timeupdate',() => {
    if (loop.duration) ring.setAttribute('stroke-dashoffset',String(100-100*loop.currentTime/loop.duration));
  });
  toggle.addEventListener('click',()=>{ enabled=loop.paused; reconcile() });
  const preference=()=>{enabled=!reduce.matches && !savesData;reconcile()};
  if (reduce.addEventListener) reduce.addEventListener('change',preference);
  else if (reduce.addListener) reduce.addListener(preference);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && modal.open && !film.paused)film.pause();
    reconcile();
  });
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      inView=entries[0].isIntersecting;
      reconcile();
    });
    observer.observe(stage);
  }
  link.addEventListener('click',event=>{
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        typeof modal.showModal!=='function') return;
    event.preventDefault();
    if(modal.open)return;
    modal.showModal();
    reconcile();
    ensureCaptions();
    if(!film.hasAttribute('src')) film.src=link.href;
    film.play().catch(()=>{ /* Native controls remain available. */ });
  });
  function cleanup(){
    if(modal.open || !film.hasAttribute('src')) return;
    film.pause();
    film.removeAttribute('src');
    film.load();
    reconcile();
    link.focus({preventScroll:true});
  }
  function dismiss(){
    modal.close();
    cleanup();
  }
  close.addEventListener('click',dismiss);
  modal.addEventListener('cancel',event=>{event.preventDefault();dismiss()});
  modal.addEventListener('close',cleanup);
  update();reconcile();
})();
