(() => {
  const params = new URLSearchParams(location.search);
  const onSite = ['neurocreator2.ru', 'www.neurocreator2.ru'].includes(location.hostname);
  const story = document.documentElement.classList.contains('srok') || params.get('story') === 'srok' || params.get('utm_source') === 'srok4';
  const page = document.querySelector('#mainForm')?.dataset.version || (story ? 'srok' : 'master');
  // Only editorial labels and allowlisted codes are sent. Never use form values,
  // query strings, link destinations or visitor-supplied captions for reports.
  const enabled = onSite && !window.ncTestVisit;
  const form = document.getElementById('mainForm');
  const pages = { master:'Главная', srok:'Главная · Срок', full:'Анкета', short:'Короткая анкета' };
  const entryNames = {
    hero:'Первый экран', floatingCta:'Плавающая кнопка', outcomes:'Сопровождение 360°',
    pricing:'Тарифы', cabinet:'Демо-кабинет', excursion:'Блок экскурсии', contact:'В конце страницы',
    trailer_end:'После трейлера', anketa_intro:'В начале анкеты', after_anketa:'После анкеты'
  };
  const steps = {
    excursion_click:'01 Нажали на разбор', excursion_open:'02 Открыли форму',
    excursion_slot:'03 Выбрали время или Telegram', excursion_submit:'04 Отправили форму',
    excursion_saved:'05 Заявка сохранена', excursion_telegram:'06 Клик в Telegram после записи'
  };
  const fieldNames = {
    slot:'Выбор времени', name:'Имя', tg:'Telegram', ig:'Instagram', email:'Почта',
    who:'Опыт', goal:'Цель', block:'Препятствия', consent:'Согласие', delivery:'Нет подтверждения от сервера'
  };
  const activity = {
    trailer_play:'Запустили трейлер', trailer_complete:'Досмотрели трейлер',
    scene_open:'Запустили сцену', scene_end:'Завершили сцену', scene_drag:'Двигали границу миров',
    demo_click:'Переход в демо', assignment_click:'Клик по заданию', community_click:'Клик в закрытый канал',
    anketa_start:'Начали заполнять', anketa_saved:'Анкета сохранена', anketa_submit:'Отправили анкету',
    anketa_open:'Открыли анкету', excursion_start:'Начали вводить контакты'
  };
  function pageName() {
    if (form?.classList.contains('follow-up')) return 'Разбор после анкеты';
    if (form && params.get('from') === 'excursion') return 'Разбор';
    return pages[page];
  }
  function report(data) {
    if (!enabled || typeof window.ym !== 'function') return;
    try { window.ym(110333069, 'params', data); } catch {}
  }
  function goal(id, details = {}, done) {
    if (!enabled || typeof window.ym !== 'function') return;
    const entry = details.position || details.entry;
    const source = Object.prototype.hasOwnProperty.call(entryNames, entry) ? entryNames[entry] : 'Без метки кнопки';
    const extra = {};
    if (steps[id]) {
      extra['Экскурсия'] = { [steps[id]]: source };
      if (details.choice) extra['Способ записи'] = { [steps[id]]: details.choice };
    }
    if (id === 'course_form_error') extra['Ошибки форм'] = { [pageName()]: fieldNames[details.field] || 'Другое' };
    if (activity[id]) extra['Действия'] = { [pageName()]: activity[id] };
    // A standalone params hit also covers events that exist only in the compound goal.
    if (Object.keys(extra).length) report(extra);
    try { window.ym(110333069, 'reachGoal', id, { page, ...details }, done); } catch {}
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
  if (!enabled) return;
  if (story && !form) goal('srok_view');

  function click(event) {
    if (event.type === 'auxclick' && event.button !== 1) return;
    const el = event.target.closest('[data-action-name], [data-goal], .dc-nodes button, .review-lightbox');
    if (!el || el.disabled) return;
    // The author portrait opens the trailer through a second, scripted click.
    if (el.id === 'chromaOpen' && !event.isTrusted) return;
    const area = el.closest('[data-area], [data-block]');
    const group = area?.dataset.area || area?.dataset.block || 'Страница';
    let name = el.dataset.actionName;
    if (el.closest('.dc-nodes')) name = 'Орбита · ' + el.textContent.trim();
    if (el.matches('.review-lightbox')) name = 'Закрыть отзыв';
    if (name) report({ 'Кнопки': { [pageName()]: { [group]: name } } });
    const id = el.dataset.goal;
    if (!id) return;
    const position = el.dataset.position || el.closest('section')?.id || el.id || 'page';
    // Give the counter a short head start only on a same-tab booking link.
    // Always navigate even when a content blocker prevents the callback.
    if (id === 'excursion_click' && el.matches('a[href]') && !el.target &&
        event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey &&
        !event.defaultPrevented && event.cancelable && typeof window.ym === 'function' && !window.ym.a) {
      event.preventDefault();
      let pending = true;
      const go = () => {
        if (!pending) return;
        pending = false;
        location.assign(el.href);
      };
      setTimeout(go, 160);
      goal(id, {position}, go);
    } else {
      goal(id, {position});
    }
  }
  document.addEventListener('click', click, true);
  document.addEventListener('auxclick', click, true);

  // Count each section once per page. For tall sections use the visible
  // fraction of the viewport, so a phone can still register the programme.
  if (!('IntersectionObserver' in window)) return;
  const inView = new Set();
  const timers = new Map();
  const seen = new Set();
  function visible(el) {
    if (document.hidden || !el.isConnected) return false;
    const overlay = document.querySelector('dialog[open], .review-lightbox.open, #navMobile.open');
    if (overlay && !overlay.contains(el)) return false;
    const r = el.getBoundingClientRect();
    const h = Math.min(innerHeight, r.bottom) - Math.max(0, r.top);
    const w = Math.min(innerWidth, r.right) - Math.max(0, r.left);
    const required = el.dataset.block ? .25 : .5;
    if (r.height <= 0 || r.width <= 0 || h < required * Math.min(innerHeight, r.height)
        || w < .5 * Math.min(innerWidth, r.width)) return false;
    const style = getComputedStyle(el);
    return style.visibility === 'visible' && Number(style.opacity) > 0;
  }
  function viewInfo(el) {
    if (el.dataset.block) return ['Блоки', el.dataset.block];
    const id = el.dataset.position || el.closest('section')?.id || el.id;
    return ['Показы кнопки записи', entryNames[id]];
  }
  function check(el) {
    const [category, label] = viewInfo(el);
    const screen = pageName();
    const key = [category, screen, label].join('/');
    if (timers.has(el) && (!inView.has(el) || !visible(el) || timers.get(el).key !== key)) {
      clearTimeout(timers.get(el).timer);
      timers.delete(el);
    }
    if (!inView.has(el) || seen.has(key) || timers.has(el) || !visible(el)) return;
    const timer = setTimeout(() => {
      timers.delete(el);
      if (pageName() !== screen || !visible(el) || seen.has(key)) return;
      seen.add(key);
      report({ [category]: { [screen]: label } });
    }, 1000);
    timers.set(el, {key, timer});
  }
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting) inView.add(target); else inView.delete(target);
      check(target);
    }
  });
  document.querySelectorAll('[data-block], [data-goal="excursion_click"]').forEach(el => observer.observe(el));
  let scheduled = false;
  function refresh() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; inView.forEach(check); });
  }
  window.addEventListener('scroll', refresh, {passive:true});
  window.addEventListener('resize', refresh);
  window.addEventListener('pageshow', refresh);
  document.addEventListener('transitionend', event => {
    if (event.propertyName === 'opacity' && inView.has(event.target)) check(event.target);
  });
  document.addEventListener('animationend', event => {
    if (inView.has(event.target)) check(event.target);
  });
  document.addEventListener('click', refresh, true);
  document.addEventListener('close', refresh, true);
  document.addEventListener('visibilitychange', () => inView.forEach(check));
  window.addEventListener('pagehide', () => {
    timers.forEach(({timer}) => clearTimeout(timer));
    timers.clear();
  });
})();
