(() => {
  const film = document.querySelector('.concert-film');
  if (!film) return;

  const video = film.querySelector('video');
  const controls = film.querySelector('.concert-film__controls');
  const playback = film.querySelector('[data-film-play]');
  const sound = film.querySelector('[data-film-sound]');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let wantsPlayback = !motion.matches;
  let inView = false;

  function updateButtons() {
    playback.textContent = video.paused ? '播放视频' : '暂停视频';
    sound.textContent = video.muted ? '开启声音' : '关闭声音';
  }

  function syncPlayback() {
    if (inView && !document.hidden && wantsPlayback) {
      video.play().catch(updateButtons);
    } else {
      video.pause();
    }
  }

  playback.addEventListener('click', () => {
    wantsPlayback = video.paused;
    syncPlayback();
  });
  sound.addEventListener('click', () => {
    video.muted = !video.muted;
  });
  motion.addEventListener('change', () => {
    wantsPlayback = !motion.matches;
    syncPlayback();
  });
  for (const event of ['play', 'pause', 'volumechange']) {
    video.addEventListener(event, updateButtons);
  }
  video.addEventListener('error', () => { controls.hidden = true; });
  document.addEventListener('visibilitychange', syncPlayback);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncPlayback();
  }).observe(film);
  controls.hidden = !!video.error;
})();
