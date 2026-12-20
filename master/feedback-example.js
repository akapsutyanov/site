(() => {
  const film = document.getElementById('feedbackVideo');
  const control = document.querySelector('.feedback-play');
  if (!film || !control || !film.canPlayType('video/mp4')) return;
  const label = control.querySelector('span');
  const icon = control.querySelector('path');
  const playIcon = icon.getAttribute('d');
  function render() {
    label.textContent = !film.paused ? 'Пауза' : film.ended ? 'Сравнить ещё раз' :
      film.currentTime > 0 ? 'Продолжить' : 'Сравнить в движении';
    icon.setAttribute('d', film.paused ? playIcon : 'M3 1h4v14H3zm6 0h4v14H9z');
  }
  function fallback() {
    film.removeEventListener('click', toggle);
    film.controls = true;
    control.hidden = true;
  }
  function toggle() {
    if (!film.paused) { film.pause(); return; }
    film.play().catch(error => { if (error.name !== 'AbortError') fallback(); });
  }
  control.addEventListener('click', toggle);
  film.addEventListener('click', toggle);
  film.addEventListener('error', fallback);
  ['play','pause','ended'].forEach(event => film.addEventListener(event, render));
  film.addEventListener('playing', () => window.courseGoal?.('support_example_play'), {once:true});
  film.addEventListener('ended', () => window.courseGoal?.('support_example_complete'), {once:true});
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) film.pause(); }).observe(film);
  }
  film.controls = false;
  control.hidden = false;
})();
