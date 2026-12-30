(() => {
  'use strict';
  const player = document.getElementById('moa-player');
  if (!player) return;
  const video = player.querySelector('video');
  const quality = player.querySelector('.moa-quality');
  const speed = player.querySelector('.moa-speed');
  const readout = speed.querySelector('output');
  const subtitles = player.querySelector('.moa-captions');
  const error = player.querySelector('.moa-error');
  const close = player.querySelector('.moa-close');
  const trigger = document.querySelector('.open-motion');
  const standalone = player.tagName === 'MAIN';
  const zh = document.documentElement.lang.startsWith('zh');
  const live = () => standalone || player.open;
  const levels = [1, 1.25, 1.5, 2];
  const nextSpeed = rate => levels.find(n => n > rate) || 1;
  const src = level => video.getAttribute('data-' + level);
  let selected = 540, target = null, timer, active = false, track;
  let pendingMode = null, preferredRate = 1, waitingForMetadata = false;
  let reduced = false, requested = false;
  // No probes, storage, or bandwidth polling. Choose once on open, or on an
  // explicit return to Auto. Rotation alone never reloads a playing MP4.
  function initial() {
    const net = navigator.connection || {};
    const kbps = (net.downlink || 0) * 1000;
    if (net.saveData || /2g/.test(net.effectiveType) || (kbps && kbps < 800) ||
        (window.matchMedia && window.matchMedia('(prefers-reduced-data: reduce)').matches)) return 360;
    if (!src(720) || net.effectiveType === '3g' || net.rtt >= 450 ||
        (kbps && kbps < 3500)) return 540;
    const w = window.innerWidth || 0, h = window.innerHeight || 0;
    const physicalWidth = Math.min(w * .94, 1320) * (window.devicePixelRatio || 1);
    if (physicalWidth <= 960) return 540;
    // Safari often supplies no throughput estimate. Use the smaller encode
    // in phone portrait, with HD for a high-density landscape or larger view.
    if (!kbps && w < 740 && (!h || h >= w)) return 540;
    return 720;
  }
  function label() {
    quality.options[0].textContent = (zh ? '自动' : 'Auto') +
      (quality.value === 'auto' ? ' · ' + selected + 'p' : '');
  }
  function rate(value) {
    if (!(value > 0)) return;
    preferredRate = value;
    if (video.defaultPlaybackRate !== value) video.defaultPlaybackRate = value;
    if (video.playbackRate !== value) video.playbackRate = value;
    if ('preservesPitch' in video) video.preservesPitch = true;
    readout.textContent = value + '×';
    const text = zh ? '播放速度，当前 ' + value + ' 倍，点击切换至 ' + nextSpeed(value) + ' 倍' :
      'Playback speed ' + value + '×. Tap for ' + nextSpeed(value) + '×';
    speed.setAttribute('aria-label', text);
    speed.title = text;
  }
  function syncSubtitles() {
    subtitles.setAttribute('aria-pressed', String(track && track.track.mode === 'showing'));
  }
  function poster() {
    if (!video.hasAttribute('poster')) video.poster = video.dataset.poster;
  }
  function prepare() {
    poster();
    if (!track) {
      track = video.querySelector('track');
      if (!track) {
        track = document.createElement('track');
        track.kind = 'subtitles';
        track.label = video.dataset.caption;
        track.srclang = video.dataset.lang;
        track.src = video.dataset.track;
        video.append(track);
      }
      if (!track.track) {
        subtitles.hidden = true;
        track = null;
        return;
      }
      track.addEventListener('error', () => { subtitles.hidden = true; });
      if (video.textTracks && video.textTracks.addEventListener)
        video.textTracks.addEventListener('change', syncSubtitles);
      syncSubtitles();
    }
  }
  subtitles.addEventListener('click', () => {
    if (!track) return;
    track.track.mode = track.track.mode === 'showing' ? 'disabled' : 'showing';
    if (waitingForMetadata) pendingMode = track.track.mode;
    syncSubtitles();
  });
  speed.addEventListener('click', () => rate(nextSpeed(video.playbackRate)));
  video.addEventListener('ratechange', () => {
    if (live() && video.readyState && !waitingForMetadata) rate(video.playbackRate);
  });
  function cancel() {
    clearTimeout(timer);
    timer = null;
  }
  function canReduce() {
    return live() && quality.value === 'auto' && selected > 360;
  }
  function reduce(play) {
    reduced = true;
    load(selected > 540 && initial() !== 360 ? 540 : 360, play);
  }
  function buffering() {
    if (!canReduce() || document.hidden || video.paused || video.seeking ||
        video.ended || video.readyState >= 3) return false;
    const ranges = video.buffered;
    for (let i = 0; ranges && i < ranges.length; i++) {
      if (ranges.start(i) <= video.currentTime &&
          ranges.end(i) - video.currentTime > Math.max(1, video.playbackRate)) return false;
    }
    return true;
  }
  function monitor() {
    if (timer || !buffering()) return;
    const position = video.currentTime;
    // A background download can stall while playback remains smooth. Only
    // switch when the playhead itself has stopped and the buffer is empty.
    timer = setTimeout(() => {
      timer = null;
      if (buffering() && Math.abs(video.currentTime - position) < .1) reduce(true);
    }, reduced ? 9000 : position > 0 ? 5000 : 4500);
  }
  function load(level, play) {
    cancel();
    error.hidden = true;
    if (target == null && video.currentTime > 0 && !video.ended) target = video.currentTime;
    if (track && pendingMode == null) pendingMode = track.track.mode;
    waitingForMetadata = true;
    requested = play;
    selected = level;
    label();
    video.preload = play ? 'auto' : target != null ? 'metadata' : 'none';
    video.src = src(level);
    rate(preferredRate);
    // Keep the requested position across rapid changes, including on WebKit
    // where setting the playhead may be delayed until metadata is available.
    if (target != null) {
      try { video.currentTime = target; } catch (_) { /* restored below */ }
    }
    if (play) {
      const promise = video.play();
      if (promise) promise.catch(() => { /* Native controls remain available. */ });
      monitor();
    }
  }
  video.addEventListener('loadedmetadata', () => {
    if (!live()) return;
    waitingForMetadata = false;
    rate(preferredRate);
    if (track && pendingMode != null) {
      if (track.track.mode !== pendingMode) track.track.mode = pendingMode;
      pendingMode = null;
      syncSubtitles();
    }
    if (target != null && Math.abs(video.currentTime - target) > .1)
      video.currentTime = Math.min(target, video.duration || target);
    target = null;
  });
  quality.addEventListener('change', () => {
    const level = quality.value === 'auto' ? initial() : Number(quality.value);
    reduced = false;
    if (level !== selected || video.error) load(level, !video.paused || (!!video.error && requested));
    else {
      label();
      cancel();
      monitor();
    }
  });
  video.addEventListener('play', () => { requested = true; monitor(); });
  for (const event of ['waiting', 'stalled', 'seeked'])
    video.addEventListener(event, monitor);
  for (const event of ['playing', 'seeking']) video.addEventListener(event, cancel);
  video.addEventListener('pause', () => {
    if (!video.paused) return;
    if (!video.error) requested = false;
    cancel();
  });
  video.addEventListener('ended', () => { requested = false; cancel(); });
  video.addEventListener('error', () => {
    if (!live() || !video.error) return;
    cancel();
    if (canReduce()) reduce(requested);
    else error.hidden = false;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && live() && !document.pictureInPictureElement) video.pause();
  });
  player.querySelector('.moa-tools').hidden = false;
  rate(1);
  if (standalone) {
    prepare();
    const level = initial();
    if (level !== selected) load(level, false);
    return;
  }
  // Reuse the video element for the cover. This never assigns a movie URL,
  // fetches captions, or creates a second image request on pointer intent.
  let hover;
  function warm() {
    clearTimeout(hover);
    if (!document.hidden && !active && !video.hasAttribute('poster') &&
        typeof player.showModal === 'function' && initial() !== 360) poster();
  }
  trigger.addEventListener('pointerdown', e => {
    if (e.button === 0 && e.isPrimary !== false && !e.metaKey && !e.ctrlKey &&
        !e.altKey && !e.shiftKey) warm();
  }, {passive:true});
  trigger.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse' && !video.hasAttribute('poster')) hover = setTimeout(warm, 180);
  });
  trigger.addEventListener('pointerleave', () => clearTimeout(hover));
  trigger.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.altKey || event.shiftKey || typeof player.showModal !== 'function') return;
    event.preventDefault();
    if (active || player.open) return;
    player.showModal();
    active = true;
    reduced = false;
    clearTimeout(hover);
    document.dispatchEvent(new CustomEvent('sv:mechanism', {detail:true}));
    close.focus({preventScroll:true});
    prepare();
    quality.value = 'auto';
    rate(1);
    // Keep the initial play() in the click event for sound on mobile devices.
    load(initial(), true);
  });
  function clear() {
    if (!active || player.open) return;
    active = false;
    cancel();
    target = null;
    pendingMode = null;
    waitingForMetadata = requested = false;
    video.pause();
    video.removeAttribute('src');
    video.preload = 'none';
    video.load();
    document.dispatchEvent(new CustomEvent('sv:mechanism', {detail:false}));
    trigger.focus({preventScroll:true});
  }
  function dismiss() {
    if (!player.open) return;
    player.close();
    clear();
  }
  close.addEventListener('click', dismiss);
  player.addEventListener('close', clear);
  player.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
})();
