'use strict';
const all = Array.from(document.querySelectorAll('video'));
const practice = document.getElementById('practice');
const cues = Array.from(document.querySelectorAll('.lines a'));

function start(v, position) {
  const button = v.parentElement.querySelector('.play');
  button.hidden = true;
  v.controls = true;
  if (typeof position === 'number') {
    const seek = () => { v.currentTime = position; };
    if (v.readyState >= 1) seek();
    else {
      if (v.seekLater) v.removeEventListener('loadedmetadata', v.seekLater);
      v.seekLater = seek;
      v.addEventListener('loadedmetadata', seek, {once:true});
    }
  } else if (v.ended) v.currentTime = 0;
  v.play().catch(() => { v.controls = true; });
}

all.forEach(v => {
  const btn = v.parentElement.querySelector('.play');
  v.controls = false;
  btn.hidden = false;
  btn.addEventListener('click', () => start(v));
  v.addEventListener('click', () => { if (!v.controls) start(v); });
  v.addEventListener('play', () => {
    for (const other of all) if (other !== v) other.pause();
    v.controls = true;
    btn.hidden = true;
  });
  v.addEventListener('ended', () => {
    v.controls = false;
    btn.hidden = false;
  });
});
for (const cue of cues) {
  cue.addEventListener('click', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    start(practice, Math.max(0, +cue.dataset.start - 1));
    const r = practice.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) practice.scrollIntoView({block:'center'});
  });
}
practice.addEventListener('timeupdate', () => {
  const t = practice.currentTime;
  for (const cue of cues) cue.classList.toggle('speaking', t >= +cue.dataset.start - .2 && t < +cue.dataset.end);
});
const copy = document.getElementById('copy');
const original = document.getElementById('original');
const notice = document.getElementById('status');
copy.hidden = false;
copy.addEventListener('click', async () => {
  let ok = false;
  try {
    await navigator.clipboard.writeText(original.value);
    ok = true;
  } catch {
    original.focus();
    original.select();
    original.setSelectionRange(0, original.value.length);
    try { ok = document.execCommand('copy'); } catch {}
    if (ok) copy.focus();
  }
  notice.textContent = ok ? 'Промпт скопирован' : 'Скопируй выделенный текст или скачай TXT.';
});
document.getElementById('kit').addEventListener('click', () => {
  document.getElementById('contents').hidden = true;
  document.getElementById('lesson-after').hidden = false;
});
