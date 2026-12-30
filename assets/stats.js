(() => {
  'use strict';
  const page = /^\/(zh|en)\/(?:index\.html)?$/.exec(location.pathname);
  if (location.origin !== 'https://salvectors.com' || !page || window.top !== window) return;
  const lang = page[1];
  const ua = navigator.userAgent || '';
  if (navigator.webdriver || /bot\b|spider|crawler|slurp|headless|preview|lighthouse|pagespeed|facebookexternalhit|curl\/|wget\/|python-requests|monitoring|uptimerobot|bingpreview|whatsapp|yandex|baiduspider|bytespider|sogou|webpagetest/i.test(ua)) return;
  const optedOut = () => navigator.globalPrivacyControl === true ||
    [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack].some(v => /^(1|yes)$/i.test(String(v)));
  if (optedOut()) return;

  // The only persistent state is one browser-local, Beijing-day random code.
  const key = 'sv.daily.v1';
  function dailyCode() {
    try {
      const day = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10) + ':';
      const prior = localStorage.getItem(key) || '';
      if (prior.startsWith(day) && /^[0-9a-f]{32}$/.test(prior.slice(day.length))) return prior.slice(day.length);
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      const code = Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(key, day + code);
      return localStorage.getItem(key) === day + code ? code : '';
    } catch (_) { return ''; }
  }
  function formFactor() {
    if (/iPad|Tablet|Kindle|Silk\/|PlayBook/i.test(ua) ||
        (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return 'tablet';
    if (/TV|CrKey|PlayStation|Xbox/i.test(ua)) return 'other';
    if (/Mobile|iPhone|iPod|Windows Phone|Opera Mini|IEMobile/i.test(ua) ||
        (navigator.userAgentData && navigator.userAgentData.mobile)) return 'mobile';
    if (/Android/i.test(ua)) return 'tablet';
    if (/Macintosh|Windows NT|X11|Linux|CrOS/i.test(ua)) return 'desktop';
    return 'other';
  }
  const device = formFactor();
  const visible = () => !document.prerendering && document.visibilityState === 'visible';
  function hit(event) {
    if (optedOut()) return;
    try {
      const visitor = event === 'pv' ? dailyCode() : '';
      fetch('https://salvectors-measure.ingeniousbamboo512.chatgpt.site/v1/hit', {
        method:'POST', mode:'no-cors', credentials:'omit', redirect:'follow',
        // Preserve the Origin required by the counter without sending page paths or queries.
        referrerPolicy:'strict-origin', keepalive:true,
        headers:{'Content-Type':'text/plain'},
        body:JSON.stringify({lang, event, visitor, device})
      }).catch(() => {});
    } catch (_) { /* Analytics must never block navigation or playback. */ }
  }

  let viewed = false;
  function view() {
    if (viewed || !visible()) return;
    viewed = true;
    document.removeEventListener('visibilitychange', view);
    document.removeEventListener('prerenderingchange', view);
    // Serialize simultaneous first visits to the two languages when supported.
    if (navigator.locks && navigator.locks.request) {
      try { navigator.locks.request(key, () => hit('pv')).catch(() => hit('pv')); return; }
      catch (_) { /* Use the same storage key in browsers without Web Locks. */ }
    }
    hit('pv');
  }
  document.addEventListener('visibilitychange', view);
  document.addEventListener('prerenderingchange', view);
  view();

  const film = document.querySelector('.sv-film');
  const player = document.querySelector('.sv-dialog');
  if (film && player) {
    let counted = false;
    player.addEventListener('close', () => { if (!player.open) counted = false; });
    film.addEventListener('emptied', () => { counted = false; });
    film.addEventListener('ended', () => { counted = false; });
    film.addEventListener('playing', () => {
      if (counted || !player.open || !visible() || film.paused || film.ended) return;
      counted = true;
      hit('film');
    });
  }

  // The mechanism player gets a fresh same-origin iframe on every opening.
  // Watch only until progress actually advances, then wait for the next replay.
  const modal = document.querySelector('.moa-player');
  if (!modal || !window.MutationObserver) return;
  let progressWatch, stateWatch;
  function release() {
    if (progressWatch) progressWatch.disconnect();
    if (stateWatch) stateWatch.disconnect();
    progressWatch = stateWatch = null;
  }
  document.addEventListener('sv:mechanism', release);
  modal.addEventListener('close', () => { if (!modal.open) release(); });
  modal.addEventListener('load', e => {
    const frame = e.target;
    if (!modal.open || frame !== modal.querySelector('iframe')) return;
    const doc = frame.contentDocument;
    if (!doc || doc.location.pathname !== '/' + lang + '/mechanism.html') return;
    const bar = doc.getElementById('moa-progress');
    const play = doc.getElementById('moa-playback');
    if (!bar || !play) return;
    release();
    let counted = false, finished = false;
    function check() {
      if (counted || !modal.open || !visible() || !(bar.value > 0)) return;
      counted = true;
      progressWatch.disconnect();
      hit('moa');
    }
    progressWatch = new MutationObserver(check);
    function arm() {
      counted = false;
      progressWatch.observe(bar, {attributes:true, attributeFilter:['value']});
    }
    stateWatch = new MutationObserver(() => {
      if (play.dataset.state === 'ended') finished = true;
      if (finished && play.dataset.state === 'playing') {
        finished = false;
        arm();
        check();
      }
    });
    stateWatch.observe(play, {attributes:true, attributeFilter:['data-state']});
    arm();
    check();
  }, true);
})();
