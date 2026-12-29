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
  const loading = dialog.querySelector('.story-loading');
  let owner, film, timer, warm, hintTimer;
  function hideHint() {
    clearTimeout(hintTimer);
    loading.hidden = true;
  }

  // Use only timings of this site's actual transfers. Cached responses say nothing about bandwidth.
  function initialLevel() {
    const network = navigator.connection;
    if (network && (network.effectiveType === 'slow-2g' ||
        (network.downlink > 0 && network.downlink < 0.1))) return 144;
    if (network && (network.saveData || /2g/.test(network.effectiveType) ||
        (network.downlink > 0 && network.downlink < 0.45))) return 270;
    const samples = window.performance && performance.getEntriesByType ?
      [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
        .filter(e => e.name.startsWith(location.origin + '/') && e.transferSize > 7000 && e.duration > 0)
        .slice(-12).map(e => e.transferSize / e.duration).sort((a,b) => a-b) : [];
    const phone = matchMedia('(max-width:900px), (pointer:coarse)').matches;
    if (!samples.length) return phone ? 270 : 360;
    const rate = samples[Math.floor(samples.length / 3)]; // kB/s, including request latency
    if (rate < 12 && (samples.length >= 2 || mse)) return 144;
    return rate >= (phone ? 280 : 110) ? 540 : rate >= (phone ? 60 : 46) ? 360 : 270;
  }

  // On very slow links, the first four seconds are already in the page. Subsequent
  // requests are small, bounded, independently retryable byte ranges on our own host.
  const intro = document.getElementById('clinical-intro');
  const mime = 'video/mp4; codecs="avc1.64001F, mp4a.40.2"';
  const Engine = window.MediaSource || window.ManagedMediaSource;
  const mse = !!(intro && location.protocol !== 'file:' && Engine &&
    Engine.isTypeSupported(mime) && window.fetch && window.AbortController);
  const offsets = [1363, 16756, 33148, 50634, 68633, 85517, 100865, 118513, 137293, 153652, 169444, 181554, 197571, 209203, 225516, 242923, 256083, 271864, 285854, 300874, 314695, 330682, 342176, 356729, 369670, 388341, 406037, 424297, 436314, 441757];
  const chunks = new Map();
  const attempts = new Map();
  const queue = new Map();
  const maxFragment = offsets.length - 2;
  let stopStream;
  const limited = () => navigator.connection && navigator.connection.saveData;
  function fetchPiece(i) {
    if (chunks.has(i) || queue.has(i) || (attempts.get(i) || 0) >= 3) return;
    attempts.set(i, (attempts.get(i) || 0) + 1);
    const req = new AbortController();
    queue.set(i, req);
    const clock = setTimeout(() => req.abort(), i === 1 ? 9000 : 16000);
    fetch('../assets/stories/clinical-stream.mp4', {
      headers:{Range:'bytes=' + offsets[i] + '-' + (offsets[i+1]-1)},
      signal:req.signal, priority:'high'
    }).then(async r => {
      if (!r.ok) return;
      const data = await r.arrayBuffer();
      if (r.status === 206 && data.byteLength === offsets[i+1]-offsets[i]) chunks.set(i, data);
      else if (r.status === 200 && data.byteLength === offsets[offsets.length-1]) {
        for (let j=1;j<=maxFragment;j++) chunks.set(j, data.slice(offsets[j],offsets[j+1]));
      }
    }).catch(() => {}).finally(() => {
      clearTimeout(clock);
      if (queue.get(i) === req) queue.delete(i);
    });
  }
  function stopRequests() {
    for (const req of queue.values()) req.abort();
    queue.clear();
    attempts.clear();
  }
  function stream(video, start, fallback) {
    const media = new Engine();
    // iPhone's managed source requires inline, local playback when no AirPlay alternative is supplied.
    if (Engine === window.ManagedMediaSource) video.disableRemotePlayback = true;
    const local = URL.createObjectURL(media);
    const done = new Set();
    let alive = true, buffer, tick, last = performance.now(), cursor = -1;
    const fail = () => { if (alive) fallback(); };
    const opening = setTimeout(() => { if (!buffer || !video.readyState) fail(); }, 7000);
    stopStream = () => {
      alive = false;
      clearTimeout(opening);
      clearInterval(tick);
      stopRequests();
      video.removeEventListener('seeking', pump);
      URL.revokeObjectURL(local);
      if (Engine === window.ManagedMediaSource) video.disableRemotePlayback = false;
      stopStream = null;
    };
    function pump() {
      if (!alive || !buffer) return;
      if (media.readyState === 'ended' && done.size < maxFragment && video.seeking && video.currentTime < 112) {
        // A seek back after a jump to the last fragment may need ranges not yet appended.
        try { buffer.timestampOffset = 0; } catch { return fail(); }
      }
      if (media.readyState !== 'open') return;
      const at = Math.max(0, Math.min(maxFragment, Math.floor((video.currentTime || start) / 4)));
      if (video.currentTime > 0) start = 0;
      if (cursor !== at) { cursor = at; last = performance.now(); }
      const order = [];
      for (let i=Math.max(1, at-1);i<=maxFragment;i++) if (!done.has(i)) order.push(i);
      for (let i=1;i<at-1;i++) if (!done.has(i)) order.push(i);
      if (order.length && !queue.has(order[0]) && !chunks.has(order[0]) &&
          attempts.get(order[0]) >= 3 && video.readyState < 3) return fail();
      if (!order.length || (at === maxFragment && done.has(at) && done.has(at-1))) {
        if (!buffer.updating) {
          if (!order.length) clearInterval(tick);
          media.endOfStream();
        }
        return;
      }
      // Preload the next few seconds, even during the initial decoder setup.
      if ((!video.paused || video.readyState < 2) && media.streaming !== false) {
        // Avoid splitting the bandwidth of the next needed range across four requests.
        const nearStart = at === 0 && !done.has(1) && !chunks.has(1);
        const concurrency = nearStart ? 1 : limited() || (at < 2 && !done.has(2)) ? 2 : 4;
        for (const i of order.slice(0,6)) {
          if (queue.size >= concurrency) break;
          fetchPiece(i);
        }
      }
      if (buffer.updating) return;
      const next = order.find(i => chunks.has(i));
      if (next) {
        try { buffer.appendBuffer(chunks.get(next)); done.add(next); last = performance.now(); }
        catch { fail(); }
      } else if (!video.paused && video.readyState < 3 && performance.now()-last > 30000) fail();
    }
    media.addEventListener('sourceopen', () => {
      if (!alive || buffer) return;
      try {
        buffer = media.addSourceBuffer(mime);
        media.duration = 113.4;
        buffer.addEventListener('error', fail);
        buffer.addEventListener('updateend', pump);
        video.addEventListener('seeking', pump);
        buffer.appendBuffer(Uint8Array.from(atob(intro.textContent.trim()), c => c.charCodeAt(0)));
        tick = setInterval(pump, 250);
        pump();
      } catch { fail(); }
    }, {once:true});
    media.addEventListener('startstreaming', pump);
    video.src = local;
    if (start) video.currentTime = start;
  }

  function release(video) {
    video.pause();
    video.remove();
    video.removeAttribute('src');
    video.load();
  }

  // On a slow link, reuse the same decoder and its buffered header when the visitor presses Play.
  function prepareClinical() {
    const clinical = gallery.querySelector('[data-saver]');
    if (clinical && quality && 'IntersectionObserver' in window && !navigator.connection?.saveData) {
      const nearby = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) {
          if (warm) release(warm);
          warm = null;
        } else if (!warm && !film && !document.hidden) {
          const level = initialLevel();
          if (level > 270) return;
          if (mse && level <= 270) {
            fetchPiece(1);
            if (level === 144) return;
          }
          warm = document.createElement('video');
          warm.dataset.level = String(level);
          warm.playsInline = true;
          warm.preload = level === 144 ? 'auto' : 'metadata';
          warm.src = level === 144 ? clinical.dataset.low : clinical.dataset.saver;
        }
      }, {rootMargin: '800px 0px'});
      nearby.observe(clinical);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('readystatechange', prepareClinical, {once:true});
  else prepareClinical();

  function cancelTimer() {
    clearTimeout(timer);
    timer = null;
  }

  function reset() {
    if (dialog.open || !film) return;
    const previous = film;
    film = null;
    cancelTimer();
    hideHint();
    if (quality) quality.onchange = null;
    if (stopStream) stopStream();
    stopRequests();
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
    const sources = adaptive ? {144:trigger.dataset.low, 270:trigger.dataset.saver, 360:trigger.dataset.standard,
      540:trigger.dataset.high, 1080:trigger.dataset.original} : {0:trigger.href};
    const first = adaptive ? initialLevel() : 0;
    if (first !== 144 && first !== 270) stopRequests();
    const primed = adaptive && warm && !warm.error && first === Number(warm.dataset.level);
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
    // Reuse the embedded preview instead of requesting a second, full-size JPEG.
    const inlinePoster = screen.style.backgroundImage.match(/data:image[^"')]+/);
    video.poster = cover.currentSrc || (inlinePoster ? inlinePoster[0] : cover.src);
    video.setAttribute('aria-labelledby', 'story-now');
    if (location.protocol !== 'file:') {
      const captions = document.createElement('track');
      captions.kind = 'subtitles';
      captions.label = 'English';
      captions.srclang = 'en';
      captions.default = true;
      const local = adaptive && document.getElementById('clinical-subtitles');
      captions.src = local ? 'data:text/vtt;charset=utf-8,' + encodeURIComponent(local.textContent.trim() + '\n\n') :
        trigger.dataset.track;
      if (local) captions.addEventListener('error', () => { captions.src = trigger.dataset.track; }, {once:true});
      video.append(captions);
    }
    video.addEventListener('loadeddata', () => {
      video.dataset.ready = '';
    }, {once: true});
    let level = 0, target = 0, previousWait = -Infinity;
    const active = () => film === video && dialog.open;
    const canReduce = () => active() && adaptive && level > 144 && quality.value === 'auto';
    const reduce = () => source(level > 270 ? 270 : 144, true);
    function waitForData() {
      if (timer || !canReduce() || video.paused || video.ended) return;
      timer = setTimeout(() => {
        timer = null;
        if (canReduce() && !video.paused && !video.ended && video.readyState < 3) {
          reduce();
        }
      }, level === 270 ? (video.currentTime > 0 ? 4000 : (mse ? 4200 : 8500)) : (video.currentTime > 0 ? 2400 : 3200));
    }
    function updateLabel() {
      if (!adaptive) return;
      const auto = quality.value === 'auto';
      quality.options[0].textContent = autoLabel + (auto ? ' · ' + level + 'p' : '');
      if (compactLabel) compactLabel.textContent = auto ? autoLabel : level + 'p';
    }
    function source(next, play, nativeOnly = false) {
      cancelTimer();
      error.hidden = true;
      const reuse = !level && primed;
      if (video.readyState) target = video.ended ? 0 : video.currentTime;
      if (stopStream) stopStream();
      level = next;
      previousWait = -Infinity;
      updateLabel();
      if (mse && level === 144 && !nativeOnly) {
        stream(video, target, () => { if (active()) source(144, !video.paused || !!video.error, true); });
      } else if (!reuse) {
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
          if (now - previousWait < 12000) return reduce();
          previousWait = now;
        }
        waitForData();
      });
      for (const name of ['stalled','play','seeking']) video.addEventListener(name, waitForData);
      for (const name of ['playing','pause','ended']) {
        video.addEventListener(name, () => { if (active() && (name !== 'pause' || video.paused)) cancelTimer(); });
      }
    }
    video.addEventListener('waiting', () => {
      if (!active() || video.paused || !adaptive) return;
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => {
        if (active() && !video.paused && video.readyState < 3) loading.hidden = false;
      }, 1200);
    });
    for (const name of ['playing','pause','ended','error']) {
      video.addEventListener(name, () => { if (active()) hideHint(); });
    }
    video.addEventListener('error', () => {
      if (!active() || !video.error) return;
      if (stopStream) return source(144, true, true);
      if (canReduce()) return reduce();
      cancelTimer();
      error.querySelector('a').href = adaptive && level === 270 ? trigger.dataset.low : trigger.href;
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
