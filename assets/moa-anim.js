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
  const initial = () => {
    const connection = navigator.connection;
    return connection && (connection.saveData || /2g/.test(connection.effectiveType)) ? 360 : 540;
  };
  function label() {
    quality.options[0].textContent = (zh ? '自动' : 'Auto') +
      (quality.value === 'auto' ? ' · ' + selected + 'p' : '');
  }
  function rate(value) {
    if (!(value > 0)) return;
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
  function prepare() {
    if (!video.hasAttribute('poster')) video.poster = video.dataset.poster;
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
    syncSubtitles();
  });
  speed.addEventListener('click', () => rate(nextSpeed(video.playbackRate)));
  video.addEventListener('ratechange', () => {
    if (live() && video.readyState) rate(video.playbackRate);
  });
  function cancel() {
    clearTimeout(timer);
    timer = null;
  }
  function canReduce() {
    return live() && quality.value === 'auto' && selected > 360;
  }
  function monitor() {
    if (timer || !canReduce() || video.paused || video.ended) return;
    timer = setTimeout(() => {
      timer = null;
      if (canReduce() && !video.paused && !video.ended && video.readyState < 3)
        load(360, true);
    }, video.currentTime > 0 ? 4000 : 5500);
  }
  function load(level, play) {
    cancel();
    error.hidden = true;
    if (target == null && video.currentTime > 0 && !video.ended) target = video.currentTime;
    const previousRate = video.playbackRate || 1;
    selected = level;
    label();
    video.preload = play ? 'auto' : target != null ? 'metadata' : 'none';
    video.src = src(level);
    rate(previousRate);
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
    rate(video.defaultPlaybackRate);
    if (target != null && Math.abs(video.currentTime - target) > .1)
      video.currentTime = Math.min(target, video.duration || target);
    target = null;
  });
  quality.addEventListener('change', () => {
    const level = quality.value === 'auto' ? initial() : Number(quality.value);
    if (level !== selected || video.error) load(level, !video.paused || !!video.error);
    else {
      label();
      cancel();
      monitor();
    }
  });
  for (const event of ['play', 'waiting', 'stalled', 'seeking'])
    video.addEventListener(event, monitor);
  for (const event of ['playing', 'pause', 'ended'])
    video.addEventListener(event, () => { if (event !== 'pause' || video.paused) cancel(); });
  video.addEventListener('error', () => {
    if (!live() || !video.error) return;
    cancel();
    if (canReduce()) load(360, true);
    else error.hidden = false;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && live() && !document.pictureInPictureElement) video.pause();
  });
  player.querySelector('.moa-tools').hidden = false;
  rate(1);
  if (standalone) {
    prepare();
    if (initial() !== selected) load(initial(), false);
    return;
  }
  trigger.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.altKey || event.shiftKey || typeof player.showModal !== 'function') return;
    event.preventDefault();
    if (active || player.open) return;
    player.showModal();
    active = true;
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
