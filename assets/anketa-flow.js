(() => {
'use strict';
var SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzyao8PmMkrWB0ScCcUJn0qEtVoWwx-P3rc_ABCPo6ECFZXhmw5plK3U0Id2zyJBYp1jg/exec';

document.querySelectorAll('.q-option input[type="radio"]').forEach(function(radio) {
  radio.addEventListener('change', function() {
    var name = this.name;
    document.querySelectorAll('input[name="' + name + '"]').forEach(function(r) {
      r.closest('.q-option').classList.remove('selected');
    });
    this.closest('.q-option').classList.add('selected');
    var err = document.getElementById(name + '-error');
    if (err) err.classList.remove('show');
  });
});

document.querySelectorAll('.q-option input[type="checkbox"]').forEach(function(cb) {
  cb.addEventListener('change', function() {
    var label = this.closest('.q-option');
    if (this.checked) { label.classList.add('selected'); } else { label.classList.remove('selected'); }
    if (this.value === 'Другое') {
      var field = document.getElementById('otherField');
      if (this.checked) { field.classList.add('show'); } else { field.classList.remove('show'); }
    }
  });
});


/* ── слоты созвона ─────────────────────────────── */
var SLOT_TIMES = ['13:00', '19:00'];
var SLOT_DAYS  = 3;
var DOW2 = ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
var MON = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];

function buildSlotPicker(){
  var box = document.getElementById('slotPicker');
  if (!box) return;
  var now = new Date();
  var mskDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' }).format(now);
  var midnight = new Date(mskDate + 'T00:00:00Z');
  var html = '';
  for (var d = 1; d <= SLOT_DAYS; d++) {
    var day = new Date(midnight.getTime() + d * 86400000);
    var human = d === 1 ? 'Завтра' : DOW2[day.getUTCDay()];
    var date = day.getUTCDate() + ' ' + MON[day.getUTCMonth()];
    SLOT_TIMES.forEach(function(time) {
      var value = date + ' ' + day.getUTCFullYear() + ', ' + time + ' МСК';
      html += '<label class="slot"><input type="radio" name="slot" value="' + value + '">' +
        '<span class="sd">' + human + ', ' + date + '</span><span class="sh">' + time + '</span></label>';
    });
  }
  box.innerHTML = html + '<label class="slot wide"><input type="radio" name="slot" value="Договориться в Telegram">' +
    '<span class="sh">Договориться в Telegram</span></label>';
  // Track the seven controls by position, without sending the requested date.
  box.querySelectorAll('input').forEach((input, i) => {
    input.dataset.actionName = i === SLOT_TIMES.length * SLOT_DAYS ? 'Договориться в Telegram' :
      'День ' + (1 + Math.floor(i / SLOT_TIMES.length)) + ' · ' + SLOT_TIMES[i % SLOT_TIMES.length];
  });
  box.onchange = function(event) {
    hideError('slot-error');
    choice = event.target.closest('.wide') ? 'Договориться в Telegram' : 'Из расписания';
    record('excursion_slot', {choice});
  };
}

const get = id => document.getElementById(id);
const form = get('mainForm');
const btn = get('submitBtn');
const success = get('successScreen');
const params = new URLSearchParams(location.search);
const isShort = form.dataset.version === 'short';
const preview = ['localhost','127.0.0.1','[::1]'].includes(location.hostname) || location.protocol === 'file:';
const kind = () => isExcursion ? 'direct' : followUp ? 'after_anketa' : 'anketa';
const isTour = () => isExcursion || followUp;
let saved = null;
let followUp = false;
let started = false;
let sending = false;
let choice = '';
let contactsStarted = false;
const sourceTags = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']
  .map(k => params.get(k)).filter(Boolean);
const placement = params.get('entry');
const entry = ['hero','outcomes','pricing','floatingCta','excursion','cabinet','contact','anketa_intro','trailer_end'].includes(placement) ? placement : '';
function record(goal, fields) {
  window.courseGoal?.(goal, { route: kind(), entry: followUp ? 'after_anketa' : entry || 'other', ...fields });
}
function hideError(id) { get(id)?.classList.remove('show'); }
function showError(id) { get(id)?.classList.add('show'); }
function label() {
  btn.dataset.actionName = isTour() ? 'Записаться на разбор' : 'Отправить анкету';
  btn.textContent = isTour() ? 'Записаться на разбор' : 'Отправить анкету →';
}

function showSuccess(payload) {
  form.style.display = 'none';
  get('formIntro').hidden = true;
  document.querySelector('.form-header').hidden = true;
  if (isTour()) {
    get('tourOffer').hidden = true;
    get('okTitle').textContent = 'Заявка на разбор отправлена';
    const otherTime = payload.slot === 'Договориться в Telegram';
    get('slotSummary').textContent = otherTime ? 'Подберём время в переписке.' : 'Желаемое время — ' + payload.slot + '.';
    const chatTime = otherTime ? 'Другое время — напишу, договоримся' : payload.slot.replace(/ \d{4},/, ',');
    // Keep personal details in the submitted lead, out of tracked outgoing URLs.
    const msg = 'Привет! Записался(ась) на экскурсию. Удобное время: ' + chatTime;
    get('tgBtn').dataset.position = followUp ? 'after_anketa' : entry || 'other';
    get('tgBtn').href = 'https://t.me/newhndrx?text=' + encodeURIComponent(msg);
    get('excursionConfirmation').hidden = false;
    get('afterSlotInvite').hidden = followUp;
    if (followUp) {
      get('rewards').classList.add('after-booking');
      get('rewards').querySelector('.success-sub').textContent = 'Твоё приглашение в канал по-прежнему здесь.';
    }
  } else {
    saved = payload;
    record('anketa_tour_offer');
  }
  success.style.display = 'block';
  success.focus({preventScroll:true});
  window.scrollTo({top:0, behavior:'instant'});
}

function openOffer() {
  if (!saved || followUp) return;
  followUp = true;
  const offer = get('offerTour');
  offer.setAttribute('aria-expanded', 'true');
  offer.hidden = true;
  const panel = get('followup');
  panel.hidden = false;
  panel.append(form);
  form.classList.add('follow-up');
  form.style.display = 'flex';
  get('slotBlock').classList.remove('excursion-only');
  // No second request until a visitor chooses a time and sends it explicitly.
  get('name').value = saved.name;
  get('telegram').value = saved.telegram;
  buildSlotPicker();
  label();
  btn.disabled = false;
  get('slotTitle').tabIndex = -1;
  get('slotTitle').focus({preventScroll:true});
  record('excursion_open');
  panel.scrollIntoView({block:'nearest'});
}
get('offerTour').addEventListener('click', openOffer);

const errorFields = {
  'slot-error':'slot', 'name-error':'name', 'tg-error':'telegram',
  'ig-error':'instagram', 'email-error':'email', 'who-error':'who',
  'goal-error':'goal', 'block-error':'block', 'consent-error':'dataConsent'
};
function fieldError(id, invalid) {
  if (!get(id)) return;
  if (invalid) showError(id);
  else hideError(id);
  const fields = form.querySelectorAll('input[name="' + errorFields[id] + '"]');
  for (const field of fields) {
    if (invalid) {
      field.setAttribute('aria-invalid','true');
      field.setAttribute('aria-describedby',id);
    } else {
      field.removeAttribute('aria-invalid');
      if (field.id !== 'dataConsent') field.removeAttribute('aria-describedby');
    }
  }
}

function readForm() {
  const values = new FormData(form);
  const text = key => String(values.get(key) || '').trim();
  const slot = text('slot');
  const name = followUp ? saved.name : text('name');
  const handle = (followUp ? saved.telegram : text('telegram')).replace(/^(?:https?:\/\/)?t\.me\//i,'').replace(/^@/,'').replace(/\/$/,'');
  const telegram = /^[a-z][a-z0-9_]{3,31}$/i.test(handle) ? '@' + handle : '';
  const isFull = !isTour() && !isShort;
  const goals = values.getAll('goal');
  const blocks = values.getAll('block').map(x => x === 'Другое' && get('otherText')?.value.trim() ?
    'Другое: ' + get('otherText').value.trim() : x);
  const checks = {
    'slot-error': isTour() && !slot,
    'name-error': !name,
    'tg-error': !telegram,
    'ig-error': isFull && !text('instagram'),
    'email-error': isFull && (!text('email') || !get('email').validity.valid),
    'who-error': !isTour() && !text('who'),
    'goal-error': !isTour() && !goals.length,
    'block-error': isFull && !blocks.length,
    'consent-error': !followUp && !get('dataConsent').checked
  };
  Object.entries(checks).forEach(([id, invalid]) => fieldError(id,invalid));
  const error = Object.keys(checks).find(id => checks[id]);
  if (error) {
    record('course_form_error', {field:error.replace('-error','')});
    const field = form.querySelector('input[name="' + errorFields[error] + '"]');
    field?.focus({preventScroll:true});
    const area = field?.closest('.q-block,.data-consent') || get(error);
    area.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block:area.offsetHeight > window.innerHeight * .8 ? 'start' : 'center'});
    return null;
  }

  const from = params.get('from');
  let source = isTour() ? 'Экскурсия' : (from === 'bonus' ? 'Предзапись' : from || 'Анкета');
  if (followUp) source += isShort ? ' · после короткой анкеты' : ' · после анкеты';
  if (sourceTags.length) source += ' · ' + sourceTags.join(' / ');
  if (entry && isExcursion) source += ' · ' + entry;
  if (params.get('story') === 'srok') source += ' · Срок';
  const consentAt = followUp ? saved.consent_at : new Date().toISOString();
  source += ' · Согласие 2026-11-12: ' + consentAt;
  return {
    consent: true, consent_version:'2026-11-12', consent_at:consentAt,
    date: new Date().toLocaleString('ru-RU', {timeZone:'Europe/Moscow'}),
    source, name, telegram,
    instagram:isFull ? text('instagram') : '',
    email:isFull ? text('email') : '',
    who:isTour() ? '' : text('who'),
    goals:isTour() ? 'Время экскурсии · ' + slot : goals.join(', '),
    blocks:isFull ? blocks.join(', ') : '',
    ...(isTour() ? {slot} : {})
  };
}

form.addEventListener('input', event => {
  const name = event.target.name;
  const id = Object.keys(errorFields).find(k => errorFields[k] === name);
  if (id && event.target.hasAttribute('aria-invalid')) fieldError(id,false);
  if (isExcursion && !contactsStarted && (name === 'name' || name === 'telegram')) {
    contactsStarted = true;
    record('excursion_start');
  }
  if (!started && !isTour()) {
    started = true;
    record('anketa_start');
  }
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (sending || btn.disabled || (saved && !followUp)) return;
  hideError('submit-error');
  const payload = readForm();
  if (!payload) return;
  sending = true;
  record(isTour() ? 'excursion_submit' : 'anketa_submit', isTour() ? {choice} : {});
  btn.disabled = true;
  btn.textContent = 'Отправляю…';
  const fields = [...form.querySelectorAll('input, textarea')];
  fields.forEach(el => { el.disabled = true; });
  try {
    if (!preview) {
      const response = await fetch(SCRIPT_URL, {method:'POST', body:new URLSearchParams(payload)});
      if (!response.ok || (await response.text()).trim().toLowerCase() !== 'ok') throw new Error('submit');
    }
  } catch {
    btn.disabled = false;
    label();
    showError('submit-error');
    record('course_form_error', {field:'delivery'});
    return;
  } finally {
    sending = false;
    fields.forEach(el => { el.disabled = false; });
  }
  record(isTour() ? 'excursion_saved' : 'anketa_saved', isTour() ? {choice} : {});
  showSuccess(payload);
  if (followUp) record('excursion_after_anketa');
  if (!preview) window.ncPing?.({kind:'anketa', ...payload});
});

if (isExcursion) buildSlotPicker();
label();
btn.disabled = false;
record(isExcursion ? 'excursion_open' : 'anketa_open');
if (preview) {
  get('previewNote').hidden = false;
  if (!isExcursion && params.get('preview') === 'thanks') {
    showSuccess({name:'Пример', telegram:'@example', consent_at:new Date().toISOString()});
  }
}

})();
