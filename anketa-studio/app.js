'use strict';

const projects = [
  {
    label: 'Свой ИИ-сериал', thumb: '/srok-4/previews/scene-05.webp', room: 2,
    title: 'С чего начинается твоя история?', quote: 'Для сцены достаточно героя и одного события.',
    options: ['У меня уже есть герой', 'Есть история, ищу героя', 'Хочу придумать всё с нуля'],
    drafts: [
      'Хочу снять свой ИИ-сериал, герой уже есть.',
      'У меня есть история для ИИ-сериала, пока ищу героя.',
      'Хочу придумать свой ИИ-сериал с нуля.'
    ],
    tips: [
      'Возьми своего героя и придумай ему одно желание и одно препятствие. Сними момент, когда герой впервые замечает препятствие.',
      'Выбери из своей истории момент, когда кто-то принимает решение. Придумай персонажа, которому этот выбор дастся труднее всего.',
      'Начни со знакомого места. Кто мог бы туда прийти и найти то, чего совсем не ожидал? Этого хватит для первой сцены.'
    ]
  },
  {
    label: 'Рекламу для бренда', thumb: '/master/student-works/work-04-v2.webp', room: 3,
    title: 'Для какого продукта будем снимать?', quote: 'Покажи одну деталь, по которой продукт запомнят.',
    options: ['Есть продукт клиента', 'Есть свой продукт', 'Выберу предмет для портфолио'],
    drafts: [
      'Хочу снять рекламу для клиента.',
      'Хочу снять рекламу своего продукта.',
      'Хочу сделать рекламный ролик для портфолио.'
    ],
    tips: [
      'Возьми из брифа одно свойство продукта. Придумай действие, которое покажет это свойство без поясняющего текста.',
      'Поставь свой продукт перед собой. Выбери деталь, ради которой его покупают, и собери для неё один крупный план.',
      'Выбери предмет, который уже есть дома. Сними его на телефон и используй фото как референс для одного рекламного кадра.'
    ]
  },
  {
    label: 'Reels для своего блога', thumb: 'alex.webp', room: 4,
    title: 'Кто появится в твоём Reels?', quote: 'Давай подберём кадр под твой способ рассказывать.',
    options: ['Хочу появляться в кадре', 'Хочу придумать персонажа', 'Хочу рассказывать за кадром'],
    drafts: [
      'Хочу снимать Reels для блога и появляться в кадре.',
      'Хочу придумать персонажа для своих Reels.',
      'Хочу делать Reels со своим голосом за кадром.'
    ],
    tips: [
      'Запиши на телефон одну фразу о том, что тебя удивило сегодня. Подбери к ней один ИИ-кадр, который поможет зрителю это увидеть.',
      'Придумай персонажу привычку, которую узнают твои подписчики. Покажи её в одном коротком действии.',
      'Запиши две короткие фразы своим голосом. Для каждой выбери один образ и собери из этих кадров короткий Reels.'
    ]
  },
  {
    label: 'Пока присматриваюсь', thumb: '/master/hero-room-black.jpg', room: 1,
    title: 'Какие ролики ты досматриваешь?', quote: 'Можно начать просто с того, что любишь смотреть.',
    options: ['Истории с героями', 'Неожиданную рекламу', 'Реалистичные ИИ-видео'],
    drafts: [
      'Пока присматриваюсь к обучению. Мне нравятся истории с героями.',
      'Пока присматриваюсь к обучению. Мне нравится необычная реклама.',
      'Пока присматриваюсь к обучению. Интересно, как делают реалистичные ИИ-видео.'
    ],
    tips: [
      'Вспомни сцену, которую хочется пересмотреть. Придумай для неё своего героя и опиши его первое действие одним предложением.',
      'Возьми вещь со своего стола и представь её размером с дом. Сделай один кадр, в котором будет понятен масштаб.',
      'Сфотографируй знакомый предмет у окна. Используй фотографию как образец и попробуй повторить направление света в одном ИИ-кадре.'
    ]
  }
];
const experience = ['Начинаю с нуля', 'Уже пробую генерировать', 'Уже собираю готовые ролики'];
const obstacles = ['Не знаю, с чего начать', 'Сложно получить нужный кадр', 'Застреваю на монтаже', 'Хочу уверенно показать работу клиенту'];
const draftQuestions = [
  'С чего посоветуешь начать?',
  'Подскажешь, как точнее передать задумку в кадре?',
  'Подскажешь, с чего начать монтаж?',
  'Как лучше показать такую работу клиенту?'
];
const steps = ['Выбор проекта', 'Твоя идея', 'Твой опыт', 'Где помочь', 'Контакты'];
const live = ['neurocreator2.ru', 'www.neurocreator2.ru'].includes(location.hostname);
const storageKey = 'nc-studio-application-v1';
const qs = new URLSearchParams(location.search);
const tags = ['from', 'ref', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const attribution = Object.fromEntries(tags.filter(k => qs.get(k)).map(k => [k, qs.get(k).slice(0, 150)]));
const $ = id => document.getElementById(id);
const genders = { female: 'Женский', male: 'Мужской' };
function freshState(tags) {
  return { entry: 'welcome', name: '', gender: '', step: 0, answers: [], attribution: tags, furthest: 0 };
}
let state = freshState(attribution);
let busy = false;
function persist() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
}
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved || !Array.isArray(saved.answers) || !Number.isInteger(saved.step)) return;
    const savedProject = projects[saved.answers[0]];
    const sizes = [projects.length, savedProject?.options.length || 0, experience.length, obstacles.length];
    const answers = [];
    for (const [i, size] of sizes.entries()) {
      const a = saved.answers[i];
      if (!Number.isInteger(a) || a < 0 || a >= size) break;
      answers.push(a);
    }
    const completed = saved.step === 5 && answers.length === 4;
    const name = typeof saved.name === 'string' ? saved.name.slice(0, 80) : '';
    const gender = Object.hasOwn(genders, saved.gender) ? saved.gender : '';
    let entry = ['welcome', 'profile'].includes(saved.entry) ? saved.entry : 'welcome';
    if (completed || (saved.entry === 'quiz' && name.trim() && gender)) entry = 'quiz';
    state = {
      entry, name, gender,
      step: completed ? 5 : Math.max(0, Math.min(saved.step, answers.length, 4)),
      answers, attribution: { ...saved.attribution, ...attribution },
      furthest: Math.max(answers.length, Math.min(4, Number(saved.furthest) || 0))
    };
  } catch {}
}
function goal(event) {
  if (live && window.ym) window.ym(110333069, 'reachGoal', 'studio_anketa_' + event);
}
function loadScript(src) {
  const script = document.createElement('script');
  script.src = src;
  document.head.append(script);
}
if (live) {
  window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
  window.ym.l = Date.now();
  window.ym(110333069, 'init', { accurateTrackBounce: true, trackLinks: true });
  loadScript('https://mc.yandex.ru/metrika/tag.js?id=110333069');
}
function view() {
  const [projectIndex] = state.answers;
  const project = projects[projectIndex];
  if (state.entry === 'profile') return {
    title: 'Давай познакомимся', quote: 'Я Саша. А как тебя зовут?'
  };
  if (state.step === 0) return {
    title: 'Какой ролик ты хочешь сделать первым?', quote: 'Что будем снимать?',
    intro: 'Подберём первый шаг для твоей идеи. В конце тебя ждёт приглашение в «За кадром» — закрытый Telegram-канал.',
    options: projects.map(p => p.label)
  };
  if (state.step === 1) return project;
  if (state.step === 2) return {
    title: 'Что ты уже пробуешь делать с ИИ?', quote: 'Мне интересно, с какой точки ты начинаешь.', options: experience
  };
  if (state.step === 3) return {
    title: 'В чём тебе нужна помощь в первую очередь?', quote: 'Выбери то, что сейчас мешает больше всего.', options: obstacles
  };
  if (state.step === 4) return {
    title: 'Как с тобой связаться?', quote: 'Остался последний шаг.',
    intro: 'Когда заявка сохранится, откроется мой личный Telegram с готовым сообщением про твой проект. Его можно поправить и отправить.'
  };
  return {
    title: live ? 'Заявка сохранена' : 'Анкета пройдена',
    quote: 'Увидимся в Telegram!',
    intro: 'В чате со мной останется нажать «Отправить». Если Telegram не открылся, нажми кнопку ниже.'
  };
}
function choose(index) {
  const step = state.step;
  if (step === 0 && state.answers[0] !== index) state.answers = [];
  state.answers[step] = index;
  state.step++;
  if (state.step > state.furthest) {
    if (state.step === 1) goal('start');
    if (state.step === 4) goal('contacts');
    state.furthest = state.step;
  }
  persist();
  render(true);
}
function render(focus = false) {
  const welcome = state.entry === 'welcome';
  $('welcome').hidden = !welcome;
  $('journey').hidden = welcome;
  const film = $('room-film');
  if (welcome) {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (!film.src) film.src = '/master/hero-workshop-loop.mp4';
      film.currentTime = 0;
      film.play().catch(() => { film.hidden = true; });
    }
    if (focus) $('welcome-title').focus();
    return;
  }
  film.pause();
  film.hidden = true;
  const profile = state.entry === 'profile';
  $('journey').classList.toggle('profile-step', profile);
  $('journey').classList.toggle('has-choices', !profile && state.step < 4);
  $('room-toggle').setAttribute('aria-expanded', 'false');
  $('profile').hidden = !profile;
  if (profile) {
    $('name').value = state.name;
    for (const radio of $('profile').elements.gender) radio.checked = radio.value === state.gender;
  }
  const step = state.step, current = view(), project = projects[state.answers[0]];
  const player = $('player');
  player.hidden = profile || !state.gender || step === 5;
  if (!player.hidden) {
    player.querySelector('img').src = state.gender + '.webp';
    player.querySelector('span').textContent = state.name;
  }
  $('question').textContent = current.title;
  $('quote').textContent = current.quote;
  $('intro').textContent = current.intro || '';
  $('intro').hidden = !current.intro;
  const progress = profile ? 1 : Math.min(step + 2, 6);
  $('step-label').textContent = profile ? 'Знакомство' : (steps[step] || 'Твой маршрут');
  $('count').textContent = !profile && step === 5 ? 'Готово' : 'Шаг ' + progress + ' из 6';
  document.querySelectorAll('.meter i').forEach((el, i) => el.classList.toggle('active', i < progress));
  const scene = $('scene');
  scene.src = profile || step === 0 ? '/master/hero-room-black.jpg' : '/master/modules/' + project.room + '.jpg';
  scene.alt = profile || step === 0 ? 'Учебная студия Александра в миниатюре' : 'Учебная комната для проекта «' + project.label + '»';
  const options = $('options');
  options.replaceChildren();
  (current.options || []).forEach((label, index) => {
    const button = document.createElement('button');
    button.className = 'choice';
    button.type = 'button';
    if (state.answers[step] === index) button.setAttribute('aria-current', 'true');
    if (step === 0) {
      const image = document.createElement('img');
      image.alt = '';
      image.src = projects[index].thumb;
      button.append(image);
    }
    const caption = document.createElement('span');
    caption.textContent = label;
    const arrow = document.createElement('span');
    arrow.className = 'arrow';
    arrow.textContent = '›';
    arrow.setAttribute('aria-hidden', 'true');
    button.append(caption, arrow);
    button.addEventListener('click', () => choose(index));
    options.append(button);
  });
  $('contact').hidden = profile || step !== 4;
  $('demo').hidden = live;
  $('result').hidden = profile || step !== 5;
  $('restart').hidden = profile || step !== 5;
  $('back').hidden = !profile && step === 5;
  $('error').hidden = true;
  if (step === 5) {
    const [, detail, , obstacle] = state.answers;
    const message = 'Саша, привет! Я после анкеты. ' + project.drafts[detail] + ' ' + draftQuestions[obstacle];
    $('message-sasha').href = 'https://t.me/newhndrx?text=' + encodeURIComponent(message);
    $('project-tip').textContent = project.tips[detail];
    $('tip').textContent = [
      'Чтобы начать, хватит одного черновика. Сохрани его и отметь, какую деталь хочешь поправить во второй версии.',
      'Сохрани исходный кадр и в следующей генерации измени только одну вещь. Сравни обе версии рядом.',
      'Положи два кадра на таймлайн. Подрежь стык так, чтобы действие продолжалось из одного кадра в другой.',
      'Добавь к работе одну фразу о задаче клиента и покажи два кадра, по которым видно, как ты её решил.'
    ][state.answers[3]];
  }
  if (focus) {
    $('question').focus({preventScroll:true});
    window.scrollTo(0, 0);
  }
}
$('enter').addEventListener('click', () => {
  state.entry = 'profile';
  persist();
  goal('enter');
  render(true);
});
const profileForm = $('profile');
profileForm.addEventListener('input', () => {
  $('name').setCustomValidity('');
  state.name = $('name').value;
  state.gender = profileForm.elements.gender.value;
  persist();
});
profileForm.addEventListener('submit', event => {
  event.preventDefault();
  const name = $('name').value.trim();
  if (!name) {
    $('name').setCustomValidity('Введи своё имя.');
    $('name').reportValidity();
    return;
  }
  state.name = name;
  state.gender = profileForm.elements.gender.value;
  state.entry = 'quiz';
  persist();
  goal('profile');
  render(true);
});
$('back').addEventListener('click', () => {
  if (busy) return;
  if (state.entry === 'profile') state.entry = 'welcome';
  else if (state.step === 0) state.entry = 'profile';
  else state.step--;
  persist();
  render(true);
});
$('restart').addEventListener('click', () => {
  state = freshState(state.attribution);
  profileForm.reset();
  $('name').setCustomValidity('');
  $('telegram').setCustomValidity('');
  $('contact').reset();
  persist();
  render(true);
});
$('invite').addEventListener('click', () => goal('community_click'));
const roomToggle = $('room-toggle');
roomToggle.addEventListener('click', () => {
  roomToggle.setAttribute('aria-expanded', String(roomToggle.getAttribute('aria-expanded') !== 'true'));
});
const telegram = $('telegram');
telegram.addEventListener('input', () => telegram.setCustomValidity(''));
$('contact').addEventListener('submit', async e => {
  e.preventDefault();
  if (busy || state.entry !== 'quiz' || state.step !== 4) return;
  const name = state.name, handle = telegram.value.trim().replace(/^@/, '');
  if (!/^[a-z][a-z0-9_]{3,31}$/i.test(handle)) {
    telegram.setCustomValidity('Введи свой ник в Telegram латиницей, например @username.');
    telegram.reportValidity();
    return;
  }
  busy = true;
  $('submit').disabled = $('back').disabled = true;
  $('error').hidden = true;
  const [p, d, x, o] = state.answers, project = projects[p], now = new Date();
  const source = ['Игровая анкета', ...Object.entries(state.attribution).map(([k,v]) => k + '=' + v), 'Согласие 2026-11-12: ' + now.toISOString()].join(' · ');
  const payload = {
    name, telegram: '@' + handle, date: now.toLocaleString('ru-RU', {timeZone:'Europe/Moscow'}),
    source, gender: genders[state.gender], experience: experience[x],
    who: experience[x] + ' · Пол: ' + genders[state.gender], goals: project.label + ' · ' + project.options[d],
    blocks: obstacles[o], email: '', instagram: '', consent: true, consent_version: '2026-11-12', consent_at: now.toISOString()
  };
  try {
    if (live) {
      const response = await fetch('https://script.google.com/macros/s/AKfycbzyao8PmMkrWB0ScCcUJn0qEtVoWwx-P3rc_ABCPo6ECFZXhmw5plK3U0Id2zyJBYp1jg/exec', {
        method: 'POST', body: new URLSearchParams(payload)
      });
      // The form's Apps Script returns plain "ok" after processing the application.
      if (!response.ok || (await response.text()).trim().toLowerCase() !== 'ok') throw new Error('submit');
    }
  } catch {
    $('error').textContent = 'Анкета не отправилась. Проверь соединение и попробуй ещё раз.';
    $('error').hidden = false;
    return;
  } finally {
    busy = false;
    $('submit').disabled = $('back').disabled = false;
  }
  state.step = 5;
  persist();
  render(true);
  if (live) {
    window.ncPing?.({kind:'anketa', ...payload});
    goal('submit');
    window.location.assign($('message-sasha').href);
  }
});
$('room-film').addEventListener('playing', () => { $('room-film').hidden = state.entry !== 'welcome'; });
restore();
render();
