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
  let owner, film, timer, warm, hintTimer, current;
  const films = {"noopy":{"duration":86.501333,"original":720,"offsets":[1355,19694,34283,52794,73848,95421,118136,137106,150643,169631,193729,219281,238978,264845,288255,312836,335450,361402,384378,407202,430476,445009,455516]},"kasper":{"duration":125.085368,"original":1080,"offsets":[1365,23855,44654,72411,95286,117588,135762,154879,175152,191583,212673,231502,254612,273800,294088,312690,337467,360676,384287,403330,418806,436727,453838,478496,502037,526514,550854,571456,598574,622783,641319,655255,660126]},"feican":{"duration":116.168333,"original":720,"offsets":[1362,21583,44457,65913,91053,113490,135961,156235,174432,196153,218217,242824,268116,290032,307709,326924,348613,368710,387697,407081,428651,449688,467702,488599,508154,532844,555585,578420,598158,611936]},"clinical":{"duration":113.485351,"original":1080,"offsets":[1363,16756,33148,50634,68633,85517,100865,118513,137293,153652,169444,181554,197571,209203,225516,242923,256083,271864,285854,300874,314695,330682,342176,356729,369670,388341,406037,424297,436314,441757]}};
  const isZh = document.documentElement.lang.startsWith('zh');
  const limited = () => navigator.connection && navigator.connection.saveData;
  let stopStream;
  function hideHint() {
    clearTimeout(hintTimer);
    loading.hidden = true;
  }

  // Use only timings of this site's actual transfers. Cached responses say nothing about bandwidth.
  function initialLevel(card) {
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
    if (!samples.length) {
      if (network?.downlink >= 2.5) return 540;
      return card.dataset.story === 'clinical' && phone ? 270 : 360;
    }
    const rate = samples[Math.floor(samples.length / 3)]; // kB/s, including request latency
    if (card.dataset.story !== 'clinical') {
      // A tiny icon can spend most of its request time waiting for the first byte.
      // Prefer real payload transfer rates if several larger files have finished.
      const payload = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
        .filter(e => e.name.startsWith(location.origin + '/') && e.transferSize >= 20000 &&
          e.responseEnd > e.responseStart && e.responseStart > 0 && e.initiatorType !== 'video')
        .slice(-10).map(e => e.transferSize/(e.responseEnd-e.responseStart)).sort((a,b) => a-b);
      const speed = payload.length > 1 ? Math.max(rate, payload[Math.floor((payload.length-1)/3)]) : rate;
      if (speed < 16) return 144;
      return speed >= 175 ? 540 : speed >= 68 ? 360 : 270;
    }
    if (rate < 12 && (samples.length >= 2 || mse)) return 144;
    return rate >= (phone ? 280 : 110) ? 540 : rate >= (phone ? 60 : 46) ? 360 : 270;
  }

  // On very slow links, the first four seconds are already in the page. Subsequent
  // fragments are appended progressively as their bytes arrive from this same site.
  const mime = 'video/mp4; codecs="avc1.64001F, mp4a.40.2"';
  const Engine = window.MediaSource || window.ManagedMediaSource;
  const mse = !!(location.protocol !== 'file:' && Engine &&
    Engine.isTypeSupported(mime) && window.fetch && window.AbortController);
  // Every film owns its own range requests, byte offsets and decoder state.
  function makeStream(card) {
    const id = card.dataset.story;
    const {duration, offsets} = films[id];
    const intro = document.getElementById(id + '-intro');
    const enabled = !!(mse && intro);
    const chunks = new Map();
    const attempts = new Map();
    const maxFragment = offsets.length - 2;
    let receive, pending;
    // Read consecutive fragments over a single connection. A failed transfer can
    // resume from its first incomplete fragment, without replaying the intro.
    async function fetchPiece(i, warmOnly = false) {
      if (pending || chunks.has(i) || (attempts.get(i) || 0) >= 3) return;
      const req = new AbortController();
      const progressive = typeof ReadableStream === 'function' && window.Response && 'body' in Response.prototype;
      const end = warmOnly || !progressive ? i : maxFragment;
      pending = {req, first:i, end};
      let current = i, clock;
      const arm = () => {
        clearTimeout(clock);
        clock = setTimeout(() => req.abort(), 13500);
      };
      arm();
      try {
        const r = await fetch(card.dataset.stream, {
          headers:{Range:'bytes=' + offsets[i] + '-' + (offsets[end+1]-1)},
          signal:req.signal, priority:'high'
        });
        if (r.status === 206 && r.headers.get('Content-Range') !==
            'bytes ' + offsets[i] + '-' + (offsets[end+1]-1) + '/' + offsets[offsets.length-1]) return;
        if (r.status !== 200 && r.status !== 206) return;
        const base = r.status === 200 ? 0 : offsets[i];
        const data = new Uint8Array((r.status === 200 ? offsets[offsets.length-1] : offsets[end+1]) - base);
        let filled = 0;
        const reader = r.body?.getReader?.();
        while (pending?.req === req) {
          const packet = reader ? await reader.read() : {value:new Uint8Array(await r.arrayBuffer())};
          if (packet.done || pending?.req !== req) break;
          arm();
          data.set(packet.value, filled);
          filled += packet.value.length;
          while (current <= end && offsets[current+1] - base <= filled) {
            chunks.set(current, data.slice(offsets[current]-base, offsets[current+1]-base).buffer);
            attempts.delete(current++);
            if (pending?.req === req) pending.first = current;
          }
          receive?.();
          if (!reader || filled === data.length) break;
        }
      } catch { /* Resume only the missing bytes on the next pump. */ }
      finally {
        clearTimeout(clock);
        if (pending?.req === req) {
          pending = null;
          if (current <= end) attempts.set(current, (attempts.get(current) || 0) + 1);
          if (current > end) receive?.();
        }
      }
    }
    function stopRequests() {
      pending?.req.abort();
      pending = null;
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
        receive = null;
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
        if (media.readyState === 'ended' && done.size < maxFragment && video.seeking && video.currentTime < maxFragment * 4) {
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
        if (order.length && !pending && !chunks.has(order[0]) &&
            attempts.get(order[0]) >= 3 && video.readyState < 3) return fail();
        if (!order.length || (at === maxFragment && done.has(at) && done.has(at-1))) {
          if (!buffer.updating) {
            if (!order.length) clearInterval(tick);
            media.endOfStream();
          }
          return;
        }
        // Preload the next few seconds, even during the initial decoder setup.
        if ((!video.paused || video.readyState < 2 || video.seeking) && media.streaming !== false) {
          const needed = order.find(i => !chunks.has(i));
          if (needed && video.seeking && pending &&
              (needed > pending.first + 1 || needed < pending.first)) stopRequests();
          if (needed && !pending) fetchPiece(needed);
        }
        if (buffer.updating) return;
        const next = order.find(i => chunks.has(i));
        if (next) {
          try { buffer.appendBuffer(chunks.get(next)); done.add(next); last = performance.now(); }
          catch { fail(); }
        } else if (!video.paused && video.readyState < 3 && performance.now()-last > 30000) fail();
      }
      receive = pump;
      media.addEventListener('sourceopen', () => {
        if (!alive || buffer) return;
        try {
          buffer = media.addSourceBuffer(mime);
          media.duration = duration;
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

    return {id, enabled, stream, stopRequests, prime: () => fetchPiece(1,true)};
  }

  function release(video) {
    video.pause();
    video.remove();
    video.removeAttribute('src');
    video.load();
  }

  // Only the most visible card gets a head start. Never warm all videos on page load.
  let prepared;
  const cardsInView = new Map();
  let debounce;
  function discardWarm() {
    if (warm) release(warm);
    warm = null;
    if (prepared) prepared.stopRequests();
    prepared = null;
  }
  function prime(card) {
    if (!card || film || document.hidden || limited() || prepared?.id === card.dataset.story) return;
    discardWarm();
    const level = initialLevel(card);
    const ctx = prepared = makeStream(card);
    if (ctx.enabled && level <= 270) {
      ctx.prime();
      if (level === 144) return;
    }
    if (level === 540 || level === 360) return;
    warm = document.createElement('video');
    warm.dataset.level = String(level);
    warm.playsInline = true;
    warm.preload = 'metadata';
    warm.src = level === 144 ? card.dataset.low : card.dataset.saver;
  }
  function prepareStories() {
    if (!quality || limited() || !('IntersectionObserver' in window)) return;
    const nearby = new IntersectionObserver(entries => {
      for (const {target, intersectionRatio} of entries) {
        if (intersectionRatio > 0.15) cardsInView.set(target, intersectionRatio);
        else cardsInView.delete(target);
      }
      clearTimeout(debounce);
      if (film) return;
      debounce = setTimeout(() => {
        if (film) return;
        const closest = [...cardsInView].sort((a,b) => b[1]-a[1])[0];
        if (closest) prime(closest[0]);
        else discardWarm();
      }, 230);
    }, {threshold:[0,0.15,0.5,0.8,1]});
    gallery.querySelectorAll('[data-story]').forEach(card => {
      nearby.observe(card);
      card.addEventListener('pointerenter', () => prime(card));
    });
  }
  if (document.readyState === 'loading') document.addEventListener('readystatechange', prepareStories, {once:true});
  else prepareStories();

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
    current?.stopRequests();
    current = null;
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
    const id = trigger.dataset.story;
    const adaptive = !!(quality && films[id]);
    const original = adaptive ? films[id].original : 0;
    dialog.toggleAttribute('data-adaptive', adaptive);
    const sources = adaptive ? {144:trigger.dataset.low, 270:trigger.dataset.saver, 360:trigger.dataset.standard,
      540:trigger.dataset.high, [original]:trigger.dataset.original} : {0:trigger.href};
    const first = adaptive ? initialLevel(trigger) : 0;
    clearTimeout(debounce);
    if (prepared && prepared.id !== id) discardWarm();
    current = adaptive ? (prepared || makeStream(trigger)) : null;
    prepared = null;
    const ctx = current;
    if (first > 270) ctx?.stopRequests();
    const primed = adaptive && warm && !warm.error && first === Number(warm.dataset.level);
    const video = primed ? warm : document.createElement('video');
    if (warm && !primed) release(warm);
    warm = null;
    if (quality) {
      quality.hidden = !adaptive;
      if (adaptive) {
        const master = quality.querySelector('[data-master]');
        master.value = String(original);
        master.textContent = isZh ? '原画 · ' + original + 'p' : original + 'p · Original';
      }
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
    video.poster = cover.complete && cover.naturalWidth && cover.currentSrc ? cover.currentSrc : (inlinePoster ? inlinePoster[0] : cover.src);
    video.setAttribute('aria-labelledby', 'story-now');
    if (location.protocol !== 'file:' || document.getElementById(id + '-subtitles')) {
      const captions = document.createElement('track');
      captions.kind = 'subtitles';
      captions.label = 'English';
      captions.srclang = 'en';
      captions.default = true;
      const local = adaptive && document.getElementById(id + '-subtitles');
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
    const reduce = () => {
      const measured = initialLevel(trigger);
      const next = level === 540 && measured >= 360 ? 360 : level > 270 && measured >= 270 ? 270 : 144;
      source(next, true);
    };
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
      if (next > 270 || nativeOnly) ctx?.stopRequests();
      level = next;
      previousWait = -Infinity;
      updateLabel();
      if (ctx?.enabled && level === 144 && !nativeOnly) {
        ctx.stream(video, target, () => { if (active()) source(144, !video.paused || !!video.error, true); });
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
        const next = quality.value === 'auto' ? initialLevel(trigger) : Number(quality.value);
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
