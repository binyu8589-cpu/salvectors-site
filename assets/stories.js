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
  let owner, film, timer, hintTimer, current;
  const films = {"noopy":{"duration":86.501333,"original":720,"offsets":[1355,19762,34291,52810,73832,95412,118154,137193,150887,170150,194252,219680,239337,265285,288377,312935,335326,361112,384099,406837,427030,432561,438306]},"kasper":{"duration":125.085368,"original":1080,"offsets":[1365,23854,44611,72464,95197,117521,135628,154732,175042,191418,212455,231075,254111,273243,293589,312175,336957,360158,383797,402882,418375,436368,453470,478232,501770,526283,550645,571292,598293,622597,634682,639561,642755]},"feican":{"duration":116.168333,"original":720,"offsets":[1362,21588,44488,65971,91066,113444,136018,156312,174628,196282,218459,243353,268610,290575,308299,327503,349183,369394,388312,407778,429172,450346,468665,489414,509091,533824,556566,579522,595484,600436]},"clinical":{"duration":113.485352,"original":1080,"offsets":[1363,17406,33925,51852,69797,86803,102330,120022,138598,155070,170559,182656,198699,210264,226432,243742,256775,273194,285106,300698,314611,330693,342103,356777,369764,388479,406175,424564,436502,441949]}};
  const isZh = document.documentElement.lang.startsWith('zh');
  let stopStream;
  function hideHint() {
    clearTimeout(hintTimer);
    loading.hidden = true;
  }

  // Bypass page thumbnails, cache hits and tiny requests when estimating video throughput.
  function initialLevel(card) {
    const id = card.dataset.story;
    const original = films[id].original;
    if (location.protocol === 'file:') return original;
    const network = navigator.connection;
    if (network?.saveData || /2g$/.test(network?.effectiveType || '')) return 360;
    const rates = (window.performance?.getEntriesByType ?
      [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')] : [])
      .filter(e => e.name.startsWith(location.origin + '/') && e.transferSize >= 96000 &&
        e.responseEnd > e.responseStart && e.responseStart > 0)
      .slice(-7).map(e => e.transferSize / (e.responseEnd - e.responseStart)).sort((a,b) => a-b);
    const target = {noopy:500, kasper:800, feican:550, clinical:650}[id];
    const speed = rates.length ? rates[Math.floor((rates.length - 1)/2)] : 0;
    if (speed >= target || (!rates.length && network?.downlink * 125 >= target)) return original;
    return 540;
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
    async function fetchPiece(i) {
      if (pending || chunks.has(i) || (attempts.get(i) || 0) >= 3) return;
      const req = new AbortController();
      const progressive = typeof ReadableStream === 'function' && window.Response && 'body' in Response.prototype;
      const end = !progressive ? i : maxFragment;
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

    return {enabled, stream, stopRequests};
  }

  function release(video) {
    video.pause();
    video.remove();
    video.removeAttribute('src');
    video.load();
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
    current = adaptive ? makeStream(trigger) : null;
    const ctx = current;
    const video = document.createElement('video');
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
    let level = 0, target = 0;
    const active = () => film === video && dialog.open;
    const canReduce = () => active() && adaptive && level > 360 && quality.value === 'auto';
    const reduce = () => source(level > 540 ? 540 : 360, true);
    function waitForData() {
      if (timer || !canReduce() || video.paused || video.ended) return;
      timer = setTimeout(() => {
        timer = null;
        if (canReduce() && !video.paused && !video.ended && video.readyState < 3) {
          reduce();
        }
      }, video.currentTime > 0 ? 5500 : 8000);
    }
    function updateLabel() {
      if (!adaptive) return;
      const auto = quality.value === 'auto';
      quality.options[0].textContent = autoLabel + (auto ? ' · ' + level + 'p' : '');
      if (compactLabel) compactLabel.textContent = level + 'p';
    }
    function source(next, play, nativeOnly = false) {
      cancelTimer();
      error.hidden = true;
      if (video.readyState) target = video.ended ? 0 : video.currentTime;
      if (stopStream) stopStream();
      if (next > 270 || nativeOnly) ctx?.stopRequests();
      level = next;
      updateLabel();
      if (ctx?.enabled && level === 144 && !nativeOnly) {
        ctx.stream(video, target, () => { if (active()) source(144, !video.paused || !!video.error, true); });
      } else {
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
      for (const name of ['waiting','stalled','play','seeking']) video.addEventListener(name, waitForData);
      for (const name of ['playing','pause','ended']) {
        video.addEventListener(name, () => { if (active() && (name !== 'pause' || video.paused)) cancelTimer(); });
      }
    }
    video.addEventListener('waiting', () => {
      if (!active() || video.paused || !adaptive) return;
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => {
        if (active() && !video.paused && video.readyState < 3) {
          loading.textContent = level > 270 ? (isZh ? '正在缓冲，可手动选择 270p 省流模式' :
            'Buffering… Try 270p on a slow connection.') : (isZh ? '正在缓冲…' : 'Buffering…');
          loading.hidden = false;
        }
      }, 3500);
    });
    for (const name of ['playing','pause','ended','error']) {
      video.addEventListener(name, () => { if (active()) hideHint(); });
    }
    video.addEventListener('error', () => {
      if (!active() || !video.error) return;
      if (stopStream) return source(144, true, true);
      if (canReduce()) return reduce();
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
