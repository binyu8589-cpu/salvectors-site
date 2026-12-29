(() => {
  'use strict';
  const gallery = document.getElementById('stories');
  const dialog = document.getElementById('story-player');
  // Direct MP4 links still work without scripting or native modal support.
  if (!gallery || !dialog || typeof dialog.showModal !== 'function') return;
  const heading = dialog.querySelector('#story-now');
  const screen = dialog.querySelector('.story-screen');
  const close = dialog.querySelector('button');
  const error = dialog.querySelector('.story-error');
  const quality = dialog.querySelector('.story-quality');
  const compactLabel = dialog.querySelector('.story-level');
  const autoLabel = quality && quality.options[0].textContent;
  let owner, film, timer, warm;

  // Use only timings of this site's actual transfers. Cached responses say nothing about bandwidth.
  function initialLevel() {
    const network = navigator.connection;
    if (network && (network.saveData || /2g/.test(network.effectiveType) ||
        (network.downlink > 0 && network.downlink < 0.45))) return 270;
    const samples = window.performance && performance.getEntriesByType ?
      [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
        .filter(e => e.name.startsWith(location.origin + '/') && e.transferSize > 7000 && e.duration > 0)
        .slice(-12).map(e => e.transferSize / e.duration).sort((a,b) => a-b) : [];
    const phone = matchMedia('(max-width:900px), (pointer:coarse)').matches;
    if (!samples.length) return phone ? 270 : 360;
    const rate = samples[Math.floor(samples.length / 3)]; // kB/s, including request latency
    return rate >= (phone ? 280 : 110) ? 540 : rate >= (phone ? 60 : 46) ? 360 : 270;
  }

  function release(video) {
    video.pause();
    video.remove();
    video.removeAttribute('src');
    video.load();
  }

  // On a slow link, reuse the same decoder and its buffered header when the visitor presses Play.
  const clinical = gallery.querySelector('[data-saver]');
  if (clinical && quality && 'IntersectionObserver' in window && !navigator.connection?.saveData) {
    const nearby = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) {
        if (warm) release(warm);
        warm = null;
      } else if (!warm && !film && !document.hidden && initialLevel() === 270) {
        warm = document.createElement('video');
        warm.playsInline = true;
        warm.preload = 'metadata';
        warm.src = clinical.dataset.saver;
      }
    }, {rootMargin: '500px 0px'});
    nearby.observe(clinical);
  }

  function cancelTimer() {
    clearTimeout(timer);
    timer = null;
  }

  function reset() {
    if (dialog.open || !film) return;
    const previous = film;
    film = null;
    cancelTimer();
    if (quality) quality.onchange = null;
    release(previous);
    screen.style.backgroundImage = '';
    document.dispatchEvent(new CustomEvent('sv:story', {detail:false}));
    error.hidden = true;
    error.querySelector('a').removeAttribute('href');
    owner.focus({preventScroll: true});
    owner = null;
  }

  function dismiss() {
    if (dialog.open) dialog.close();
    reset();
  }

  gallery.addEventListener('click', event => {
    const trigger = event.target.closest('.story-link');
    if (!trigger || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (dialog.open) return;
    reset();
    owner = trigger;
    dialog.toggleAttribute('data-portrait', trigger.hasAttribute('data-portrait'));
    heading.textContent = trigger.querySelector('h3').textContent;

    document.dispatchEvent(new CustomEvent('sv:story', {detail:true}));
    const adaptive = !!(quality && trigger.dataset.saver);
    dialog.toggleAttribute('data-adaptive', adaptive);
    const sources = adaptive ? {270:trigger.dataset.saver, 360:trigger.href,
      540:trigger.dataset.high, 1080:trigger.dataset.original} : {0:trigger.href};
    const first = adaptive ? initialLevel() : 0;
    const primed = first === 270 && warm && !warm.error;
    const video = primed ? warm : document.createElement('video');
    if (warm && !primed) release(warm);
    warm = null;
    if (quality) {
      quality.hidden = !adaptive;
      quality.value = 'auto';
    }
    screen.style.backgroundImage = trigger.querySelector('.story-still').style.getPropertyValue('--still');
    film = video;
    video.controls = true;
    video.playsInline = true;
    video.preload = 'auto';
    const cover = trigger.querySelector('img');
    video.poster = cover.currentSrc || cover.src;
    video.setAttribute('aria-labelledby', 'story-now');
    if (location.protocol !== 'file:') {
      const captions = document.createElement('track');
      captions.kind = 'subtitles';
      captions.label = 'English';
      captions.srclang = 'en';
      captions.default = true;
      captions.src = trigger.dataset.track;
      video.append(captions);
    }
    video.addEventListener('loadeddata', () => {
      video.dataset.ready = '';
    }, {once: true});
    let level = 0, target = 0, previousWait = -Infinity;
    const active = () => film === video && dialog.open;
    const canReduce = () => active() && adaptive && level > 270 && quality.value === 'auto';
    function waitForData() {
      if (timer || !canReduce() || video.paused || video.ended) return;
      timer = setTimeout(() => {
        timer = null;
        if (canReduce() && !video.paused && !video.ended && video.readyState < 3) {
          source(270, true);
        }
      }, video.currentTime > 0 ? 2400 : 3200);
    }
    function updateLabel() {
      if (!adaptive) return;
      const auto = quality.value === 'auto';
      quality.options[0].textContent = autoLabel + (auto ? ' · ' + level + 'p' : '');
      if (compactLabel) compactLabel.textContent = auto ? autoLabel : level + 'p';
    }
    function source(next, play) {
      cancelTimer();
      error.hidden = true;
      const reuse = !level && primed;
      if (video.readyState) target = video.ended ? 0 : video.currentTime;
      level = next;
      previousWait = -Infinity;
      updateLabel();
      if (!reuse) {
        video.src = sources[level];
        if (target) video.currentTime = target;
      }
      if (play) {
        video.play().catch(() => { /* Native controls remain available. */ });
        waitForData();
      }
    }
    if (adaptive) {
      quality.onchange = () => {
        const next = quality.value === 'auto' ? initialLevel() : Number(quality.value);
        if (next !== level || video.error) source(next, !video.paused || !!video.error);
        else {
          updateLabel();
          if (canReduce()) waitForData();
          else cancelTimer();
        }
      };
      video.addEventListener('loadedmetadata', () => {
        if (active() && target && Math.abs(video.currentTime - target) > 0.4) video.currentTime = target;
        target = 0;
      });
      video.addEventListener('waiting', () => {
        if (!canReduce() || video.paused) return;
        if (video.currentTime > 0 && !video.seeking) {
          const now = performance.now();
          if (now - previousWait < 12000) return source(270, true);
          previousWait = now;
        }
        waitForData();
      });
      for (const name of ['stalled','play','seeking']) video.addEventListener(name, waitForData);
      for (const name of ['playing','pause','ended']) {
        video.addEventListener(name, () => { if (active() && (name !== 'pause' || video.paused)) cancelTimer(); });
      }
    }
    video.addEventListener('error', () => {
      if (!active() || !video.error) return;
      if (canReduce()) return source(270, true);
      cancelTimer();
      error.querySelector('a').href = trigger.href;
      error.hidden = false;
    });
    screen.append(video);
    dialog.showModal();
    close.focus({preventScroll: true});
    source(first, true);
  });

  // Ignore backdrop taps and seek gestures. Only the close control or Escape dismisses the film.
  close.addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener('close', reset);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && film && !document.pictureInPictureElement) film.pause();
  });
})();
