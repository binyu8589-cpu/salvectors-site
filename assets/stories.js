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
  let owner, film;

  function reset() {
    if (dialog.open || !film) return;
    const previous = film;
    film = null;
    previous.pause();
    previous.remove();
    previous.removeAttribute('src');
    previous.load();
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

    // Fresh media and captions for each selection. Nothing preloads in the grid.
    const video = document.createElement('video');
    film = video;
    video.controls = true;
    video.playsInline = true;
    video.preload = 'none';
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
    video.addEventListener('error', () => {
      if (film !== video || !dialog.open) return;
      error.querySelector('a').href = trigger.href;
      error.hidden = false;
    });
    screen.append(video);
    dialog.showModal();
    close.focus({preventScroll: true});
    video.src = trigger.href;
    video.play().catch(() => { /* Leave native controls available for manual playback. */ });
  });

  // Ignore backdrop taps and seek gestures. Only the close control or Escape dismisses the film.
  close.addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener('close', reset);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && film && !document.pictureInPictureElement) film.pause();
  });
})();
