(() => {
  const params = new URLSearchParams(location.search);
  const onSite = ['neurocreator2.ru', 'www.neurocreator2.ru'].includes(location.hostname);
  const story = document.documentElement.classList.contains('srok') || params.get('story') === 'srok' || params.get('utm_source') === 'srok4';
  const page = document.querySelector('#mainForm')?.dataset.version || (story ? 'srok' : 'master');
  function goal(id, details = {}) {
    if (!onSite || typeof window.ym !== 'function') return;
    try { window.ym(110333069, 'reachGoal', id, { page, ...details }); } catch {}
  }
  window.courseGoal = goal;

  document.querySelectorAll('a[data-course-link], a[href*="/anketa/"], a[href^="https://app.neurocreator2.ru/tour"]').forEach(link => {
    const url = new URL(link.href);
    const demo = url.hostname === 'app.neurocreator2.ru';
    const tour = url.searchParams.get('from') === 'excursion';
    const position = link.dataset.position || link.closest('section')?.id || link.id;
    if (demo) link.dataset.goal = 'demo_click';
    if (tour) link.dataset.goal = 'excursion_click';
    for (const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']) {
      if (params.get(key)) url.searchParams.set(key, params.get(key));
    }
    if (story) url.searchParams.set('story', 'srok');
    if (link.dataset.courseLink !== undefined && !url.searchParams.has('utm_source')) {
      url.searchParams.set('utm_source', page === 'short' ? 'anketa_short' : 'anketa');
    }
    if (tour && position) url.searchParams.set('entry', position);
    link.href = url.href;
  });
  document.addEventListener('click', event => {
    const el = event.target.closest('[data-goal]');
    if (el) goal(el.dataset.goal, { position: el.dataset.position || el.closest('section')?.id || el.id || 'page' });
  });
  if (story && !document.querySelector('#mainForm')) goal('srok_view');
})();
