(() => {
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.getElementById('navMobile')?.classList.contains('open')) {
      document.getElementById('navBurger')?.click();
    }
  });

  const background = document.getElementById('chromaBackground');
  if (!background || document.documentElement.classList.contains('srok')) return;
  const toggle = document.querySelector('.chroma-freeze');
  const dialog = document.getElementById('chromaCinema');
  const link = document.getElementById('chromaOpen');
  const small = matchMedia(background.dataset.phoneAt);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const saveTraffic = () => navigator.connection?.saveData ||
    ['slow-2g','2g'].includes(navigator.connection?.effectiveType);
  let frozen = motion.matches || !!saveTraffic();
  let visible = true;
  let blocked = false;
  let lite = saveTraffic() || navigator.connection?.effectiveType === '3g';
  let waitTimer;
  let resumeAt = 0;

  const card = document.getElementById('ny-view');
  const canRun = () => visible && !document.hidden && !dialog.open && !card?.open && !frozen;
  if(card)new MutationObserver(sync).observe(card,{attributes:true,attributeFilter:['open']});

  function paint() {
    toggle.classList.toggle('off', background.paused);
    toggle.title = background.paused ? 'Запустить фон' : 'Приостановить фон';
    toggle.setAttribute('aria-label', toggle.title);
  }

  // Даем исходному файлу загрузиться. При остановке сети один раз
  // переходим на лёгкий монтаж того же формата и с тем же таймингом.
  function useLite() {
    clearTimeout(waitTimer);
    waitTimer = null;
    if (!canRun() || blocked || lite) return;
    lite = true;
    sync();
  }

  function watchBuffer() {
    if (waitTimer || lite || blocked || !canRun()) return;
    const time = background.currentTime;
    waitTimer = setTimeout(() => {
      waitTimer = null;
      if (background.paused) return;
      if (background.currentTime === time) useLite();
      else if (background.readyState < 3) watchBuffer();
    }, 5500);
  }

  function stopWatching() {
    clearTimeout(waitTimer);
    waitTimer = null;
  }

  function sync() {
    const run = canRun();
    background.autoplay = run;
    if (!run) {
      stopWatching();
      background.pause();
      return;
    }
    const file = small.matches
      ? (lite ? background.dataset.lightPhone : background.dataset.phone)
      : (lite ? background.dataset.lightWide : background.dataset.wide);
    if (background.getAttribute('src') !== file) {
      stopWatching();
      resumeAt = background.currentTime || 0;
      background.defaultMuted = background.muted = true;
      background.playsInline = true;
      background.src = file;
      background.load();
    }
    if (!blocked && background.paused) {
      background.play()?.catch(error => {
        if (error.name === 'AbortError' || !canRun() || !background.paused) return;
        if (error.name === 'NotAllowedError') {
          blocked = true;
          stopWatching();
        } else if (background.error) {
          useLite();
        }
        paint();
      });
    }
    if (background.readyState < 3) watchBuffer();
  }

  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    frozen = !background.paused && !background.error;
    blocked = false;
    if (background.error) background.load();
    sync();
  });
  background.addEventListener('loadedmetadata', () => {
    if (resumeAt && resumeAt < background.duration) background.currentTime = resumeAt;
    resumeAt = 0;
  });
  background.addEventListener('canplay', sync);
  background.addEventListener('playing', () => {
    blocked = false;
    stopWatching();
    if (!canRun()) background.pause();
    paint();
  });
  background.addEventListener('play', paint);
  background.addEventListener('pause', paint);
  background.addEventListener('waiting', watchBuffer);
  background.addEventListener('stalled', watchBuffer);
  background.addEventListener('error', () => {
    useLite();
    paint();
  });

  // При запрете автозапуска повторяем попытку только во время жеста.
  function onGesture(event) {
    if (!canRun() || !background.paused || toggle.contains(event.target) ||
        link.contains(event.target) || dialog.contains(event.target)) return;
    blocked = false;
    sync();
  }
  document.addEventListener('click', onGesture, true);
  document.addEventListener('keydown', onGesture, true);
  small.addEventListener('change', () => {
    background.width = small.matches ? 624 : 1024;
    background.height = small.matches ? 540 : 640;
    background.poster = small.matches ? background.dataset.coverPhone : background.dataset.coverWide;
    sync();
  });
  motion.addEventListener('change', () => {
    frozen = motion.matches || !!saveTraffic();
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pageshow', sync);
  window.addEventListener('focus', sync);
  window.addEventListener('online', () => {
    if (canRun() && background.error) background.load();
    sync();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(background);
  }
  paint();
  sync();

  // Без поддержки диалогов ссылка открывает обычный видеоплеер.
  if (!dialog.showModal) return;
  const film = dialog.querySelector('video');
  const end = dialog.querySelector('.chroma-end');
  const fallback = dialog.querySelector('.chroma-fallback');
  let started = false;

  function startFilm() {
    end.hidden = true;
    fallback.hidden = true;
    started = false;
    if (!film.hasAttribute('src') || film.error) film.src = link.href;
    film.currentTime = 0;
    film.play().catch(() => {
      if (film.error) fallback.hidden = false;
    });
  }

  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    dialog.showModal();
    sync();
    document.getElementById('feedbackVideo')?.pause();
    startFilm();
  });
  dialog.querySelector('.chroma-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    film.pause();
    film.removeAttribute('src');
    film.load();
    sync();
  });
  film.addEventListener('error', () => {
    if (dialog.open) fallback.hidden = false;
  });
  film.addEventListener('playing', () => {
    end.hidden = true;
    if (started) return;
    started = true;
    window.courseGoal?.('trailer_play');
  });
  film.addEventListener('ended', () => {
    end.hidden = false;
    window.courseGoal?.('trailer_complete');
  });
  end.querySelector('button').addEventListener('click', startFilm);
})();
