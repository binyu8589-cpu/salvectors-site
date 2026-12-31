(() => {
  'use strict';
  const gallery = document.getElementById('stories');
  const dialog = document.getElementById('story-player');
  // Direct MP4 links still work without scripting or native modal support.
  if (!gallery || !dialog || typeof dialog.showModal !== 'function') return;
  const heading = dialog.querySelector('#story-now');
  const screen = dialog.querySelector('.story-screen');
  const close = dialog.querySelector('button[autofocus]');
  const error = dialog.querySelector('.story-error');
  const quality = dialog.querySelector('.story-quality');
  const compactLabel = dialog.querySelector('.story-level');
  const autoLabel = quality && quality.options[0].textContent;
  const loading = dialog.querySelector('.story-loading');
  let owner, film, timer, hintTimer, current;
  const films = {"noopy":{"duration":80.100333,"original":720,"offsets":[1355,18669,32929,51133,71658,92862,117398,136277,149594,168256,193185,217883,236950,262671,285257,309579,331789,357003,379425,401768,419039,424650,430435],"times":[0.0,3.7890278,7.4927315,11.1964198,14.9001235,18.6038889,22.3075926,26.0112809,29.7149846,33.4186728,37.1223611,40.8260648,44.5297531,48.2334568,51.9372222,55.6409259,59.3446142,63.0483179,66.7520062,70.4556944,74.1593981,77.8630864]},"kasper":{"duration":115.826333,"original":1080,"offsets":[1365,23273,43355,70674,92895,114638,132093,150575,170592,186644,207123,225103,247597,266372,285949,304014,328366,350762,373905,392176,407257,424455,440843,464992,488099,512081,535873,555726,582168,605788,617741,622700,625918],"times":[0.0,3.7890278,7.4927315,11.1964198,14.9001235,18.6038889,22.3075926,26.0112809,29.7149846,33.4186728,37.1223611,40.8260648,44.5297531,48.2334568,51.9372222,55.6409259,59.3446142,63.0483179,66.7520062,70.4556944,74.1593981,77.8630864,81.5667901,85.2705556,88.9742593,92.6779475,96.3816512,100.0853395,103.7890278,107.4927315,111.1964198,114.9001235]},"feican":{"duration":107.569333,"original":720,"offsets":[1362,21028,43194,64202,88683,110480,132336,152008,170013,190984,212686,236864,261534,282911,299906,318707,339899,359354,377714,396569,417550,437952,455522,475763,494800,518963,541089,563348,579105,584121],"times":[0.0,3.7890278,7.4927315,11.1964198,14.9001235,18.6038889,22.3075926,26.0112809,29.7149846,33.4186728,37.1223611,40.8260648,44.5297531,48.2334568,51.9372222,55.6409259,59.3446142,63.0483179,66.7520062,70.4556944,74.1593981,77.8630864,81.5667901,85.2705556,88.9742593,92.6779475,96.3816512,100.0853395,103.7890278]},"clinical":{"duration":105.08534,"original":1080,"offsets":[1281,16193,32746,51329,68764,85216,99853,116828,135087,150997,166105,177619,193155,204069,219556,236274,248229,262137,274702,289494,302557,320308,331271,348558,361097,379075,396642,414031,426371,430966],"times":[0.0,3.7890432,7.4927623,11.196466,14.9001852,18.6038889,22.307608,26.0112191,29.7149228,33.418642,37.1223457,40.8260648,44.5297685,48.2334877,51.9371914,55.6409105,59.3446142,63.0483333,66.752037,70.4557562,74.1594599,77.863071,81.5667901,85.2704938,88.974213,92.6779167,96.3816358,100.0853395,103.7890432]}};
  const isZh = document.documentElement.lang.startsWith('zh');

  // One tap per step. The active film owns its rate, including through adaptive
  // reloads. A new film starts at its own 1× edit.
  const speedButton = dialog.querySelector('.story-speed');
  const readout = speedButton.querySelector('output');
  const rates = [1, 1.25, 1.5, 2];
  const nextRate = rate => rates.find(value => value > rate) || 1;
  function showRate(rate) {
    const next = nextRate(rate);
    const label = isZh ? '播放速度，当前 ' + rate + ' 倍，点击切换至 ' + next + ' 倍' :
      'Playback speed ' + rate + '×. Tap for ' + next + '×';
    readout.textContent = rate + '×';
    speedButton.toggleAttribute('data-changed', rate !== 1);
    speedButton.setAttribute('aria-label', label);
    speedButton.title = label;
  }
  function setRate(video, rate) {
    if ('preservesPitch' in video) video.preservesPitch = true;
    if ('webkitPreservesPitch' in video) video.webkitPreservesPitch = true;
    if (video.defaultPlaybackRate !== rate) video.defaultPlaybackRate = rate;
    if (video.playbackRate !== rate) video.playbackRate = rate;
    showRate(video.playbackRate);
  }
  speedButton.addEventListener('click', () => {
    if (film && dialog.open) setRate(film, nextRate(film.playbackRate));
  });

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

  // Only load the initialization bytes and first fragment when 144p is selected.
  // The other qualities use native MP4 playback and never touch this stream.
  const mime = 'video/mp4; codecs="avc1.64001F, mp4a.40.2"';
  const Engine = window.MediaSource || window.ManagedMediaSource;
  const mse = !!(location.protocol !== 'file:' && Engine &&
    Engine.isTypeSupported(mime) && window.fetch && window.AbortController);
  // Every film owns its own range requests, byte offsets and decoder state.
  function makeStream(card) {
    const id = card.dataset.story;
    const {duration, offsets, times} = films[id];
    const enabled = !!(mse && card.dataset.stream);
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
      // Fragment zero includes the MP4 initialization segment before offsets[0].
      const begin = i === 0 ? 0 : offsets[i];
      const end = i === 0 || !progressive ? i : maxFragment;
      pending = {req, first:i, end};
      let current = i, clock;
      const arm = () => {
        clearTimeout(clock);
        clock = setTimeout(() => req.abort(), 13500);
      };
      arm();
      try {
        const r = await fetch(card.dataset.stream, {
          headers:{Range:'bytes=' + begin + '-' + (offsets[end+1]-1)},
          signal:req.signal, priority:'high'
        });
        if (r.status === 206 && r.headers.get('Content-Range') !==
            'bytes ' + begin + '-' + (offsets[end+1]-1) + '/' + offsets[offsets.length-1]) return;
        if (r.status !== 200 && r.status !== 206) return;
        const base = r.status === 200 ? 0 : begin;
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
            chunks.set(current, data.slice(current === 0 ? 0 : offsets[current]-base, offsets[current+1]-base).buffer);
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
      let initialized = false;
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
        if (media.readyState === 'ended' && done.size < maxFragment && video.seeking && video.currentTime < times[maxFragment]) {
          // A seek back after a jump to the last fragment may need ranges not yet appended.
          try { buffer.timestampOffset = 0; } catch { return fail(); }
        }
        if (media.readyState !== 'open') return;
        if (!initialized) {
          if (!chunks.has(0)) {
            if (!pending && attempts.get(0) >= 3) return fail();
            if (!pending) fetchPiece(0);
            return;
          }
          if (buffer.updating) return;
          initialized = true;
          try { buffer.appendBuffer(chunks.get(0)); }
          catch { return fail(); }
        }
        // Use the actual decode timestamps, including the initial audio delay.
        const playhead = video.currentTime || start;
        const following = times.findIndex(t => t > playhead);
        const at = following < 0 ? maxFragment : Math.max(0, following - 1);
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
      // Begin the bounded first request in parallel with MediaSource opening.
      fetchPiece(0);
      media.addEventListener('sourceopen', () => {
        if (!alive || buffer) return;
        try {
          buffer = media.addSourceBuffer(mime);
          media.duration = duration;
          buffer.addEventListener('error', fail);
          buffer.addEventListener('updateend', pump);
          video.addEventListener('seeking', pump);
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
    film = video;
    setRate(video, 1);
    video.addEventListener('ratechange', () => {
      if (film === video && video.readyState && video.playbackRate > 0) {
        setRate(video, video.playbackRate);
      }
    });
    video.controls = true;
    video.playsInline = true;
    video.preload = 'auto';
    const cover = trigger.querySelector('img');
    const cardImage = trigger.querySelector('.story-still').style.getPropertyValue('--still');
    const preview = cardImage.match(/data:image[^"')]+/);
    // The landscape card and the portrait film use different framing. Use the first
    // video frame for both layers of the portrait player, even during slow startup.
    const poster = trigger.dataset.opening || (cover.complete && cover.naturalWidth && cover.currentSrc ?
      cover.currentSrc : (preview ? preview[0] : cover.src));
    screen.style.backgroundImage = 'url("' + poster + '")';
    video.poster = poster;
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
      // Loading a new URL resets playbackRate to defaultPlaybackRate.
      if (video.playbackRate > 0) setRate(video, video.playbackRate);
      level = next;
      updateLabel();
      if (ctx?.enabled && level === 144 && !nativeOnly) {
        ctx.stream(video, target, () => { if (active()) source(144, !video.paused || !!video.error, true); });
      } else {
        video.src = sources[level];
        if (target) video.currentTime = target;
      }
      setRate(video, video.defaultPlaybackRate);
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
        if (active()) setRate(video, video.defaultPlaybackRate);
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
