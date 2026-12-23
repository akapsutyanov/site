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
  const small = matchMedia('(max-width:760px), (min-width:761px) and (max-width:960px) and (orientation:portrait)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frozen = motion.matches || !!navigator.connection?.saveData;
  let visible = true;

  function paint() {
    toggle.classList.toggle('off', background.paused);
    toggle.title = background.paused ? 'Запустить фон' : 'Приостановить фон';
    toggle.setAttribute('aria-label', toggle.title);
  }

  function sync() {
    if (document.hidden || dialog.open || !visible || frozen) {
      background.pause();
      return;
    }
    const file = small.matches ? background.dataset.phone : background.dataset.wide;
    if (file !== background.getAttribute('src')) {
      background.muted = true;
      background.src = file;
    }
    background.play().catch(paint);
  }

  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    frozen = !background.paused;
    sync();
  });
  background.addEventListener('play', paint);
  background.addEventListener('pause', paint);
  small.addEventListener('change', sync);
  motion.addEventListener('change', () => {
    frozen = motion.matches;
    sync();
  });
  document.addEventListener('visibilitychange', sync);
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
