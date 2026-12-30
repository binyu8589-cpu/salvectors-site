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
  const network=navigator.connection||{};
  const savesData=network.saveData || /2g|3g/.test(network.effectiveType) ||
    (network.downlink>0 && network.downlink<2) || matchMedia('(prefers-reduced-data:reduce)').matches;
  let enabled=!reduce.matches && !savesData, inView=!('IntersectionObserver' in window);
  let storyOpen=!!document.querySelector('#story-player[open]'), pendingAnchor=!!location.hash && location.hash!=='#top' && document.readyState!=='complete';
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
  // Yield to the first render, and let video from a user gesture go first.
  let rendered=false;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{rendered=true;reconcile()}));
  function reconcile(){
    if(!rendered)return;
    if((modal.open || demonstrating || storyOpen) && loop.hasAttribute('src') && loop.networkState===2){
      loop.pause();loop.removeAttribute('src');loop.load();
    }
    if(pendingAnchor || storyOpen || demonstrating || !enabled || !inView || document.hidden || modal.open) {
      loop.pause();
      update();
      return;
    }
    if(!loop.hasAttribute('poster')) loop.poster=loop.dataset.stillPoster;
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
  // A switch to the original should preserve the same viewing session.
  const quality=modal.querySelector('.sv-quality');
  const zh=document.documentElement.lang.startsWith('zh');
  const files={1080:link.href,720:link.dataset.mobile,540:link.dataset.saver};
  let selected, target=null, pendingTrack=null, timer=0, active=false, playRequested=false;
  const auto=()=>!quality || quality.value==='auto';
  function initial(){
    const n=navigator.connection || {};
    if(!files[720] || !files[540]) return 1080;
    if(n.saveData || /2g|3g/.test(n.effectiveType) || n.downlink>0 && n.downlink<3 ||
        matchMedia('(prefers-reduced-data:reduce)').matches) return 540;
    if(matchMedia('(max-width: 930px), (pointer: coarse)').matches ||
       n.rtt>=350 || n.downlink>0 && n.downlink<6) return 720;
    return 1080;
  }
  function label(){
    if(quality) quality.options[0].textContent=(zh?'自动':'Auto')+(auto()?' · '+selected+'p':'');
  }
  function cancel(){ clearTimeout(timer);timer=0; }
  function load(level,play){
    cancel();
    if(target==null && film.currentTime>0 && !film.ended) target=film.currentTime;
    if(pendingTrack==null && film.textTracks.length) pendingTrack=film.textTracks[0].mode;
    selected=level; playRequested=play; label();
    if(film.playbackRate>0)film.defaultPlaybackRate=film.playbackRate;
    film.preload=play?'auto':'metadata';
    film.src=files[level];
    if(target!=null){try{film.currentTime=target}catch{}}
    if(play){film.play().catch(()=>{});monitor()}
  }
  function monitor(){
    if(!auto()||timer||!active||selected<=540||film.paused||film.ended||film.seeking||film.readyState>=3)return;
    const before=film.currentTime;
    timer=setTimeout(()=>{
      timer=0;
      if(active && auto() && !document.hidden && !film.paused && !film.ended &&
          !film.seeking && film.readyState<3 && Math.abs(film.currentTime-before)<.1)
        load(selected>720?720:540,true);
    },before>0?5500:4800);
  }
  film.addEventListener('loadedmetadata',()=>{
    if(!active)return;
    if(target!=null && Math.abs(film.currentTime-target)>.1)
      film.currentTime=Math.min(target,film.duration||target);
    target=null;
    if(pendingTrack!=null && film.textTracks.length)film.textTracks[0].mode=pendingTrack;
    pendingTrack=null;
  });
  film.addEventListener('play',()=>{playRequested=true;monitor()});
  for(const event of ['waiting','stalled','seeked'])film.addEventListener(event,monitor);
  for(const event of ['seeking','playing','ended','pause'])film.addEventListener(event,()=>{
    if(event==='pause'&&!film.paused)return;
    if(event==='pause'&&!film.error || event==='ended')playRequested=false;
    cancel();
  });
  film.addEventListener('error',()=>{
    if(active && film.error && auto() && selected>540 && files[540])
      load(selected>720?720:540,playRequested);
  });
  if(quality){
    quality.hidden=false;
    quality.addEventListener('change',()=>{
      const next=auto()?initial():Number(quality.value);
      if(next!==selected || film.error)load(next,!film.paused || !!film.error);
      else{label();cancel();monitor()}
    });
  }
  link.addEventListener('click',event=>{
    if (event.defaultPrevented || event.button!==0 || event.ctrlKey || event.metaKey ||
        event.altKey || event.shiftKey || typeof modal.showModal!=='function') return;
    event.preventDefault();
    if(modal.open)return;
    modal.showModal();
    active=true;
    if(quality)quality.value='auto';
    reconcile();
    ensureCaptions();
    film.defaultPlaybackRate=1;film.playbackRate=1;
    load(initial(),true);
  });
  function cleanup(){
    if(modal.open || !active) return;
    active=false;cancel();target=pendingTrack=null;
    film.pause();
    film.removeAttribute('src');
    film.preload='none';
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
