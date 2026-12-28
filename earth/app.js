const movie = document.querySelector('#movie');
const play = document.querySelector('.play');
const time = document.querySelector('.len');
const link = document.querySelector('#video-link');
const toast = document.querySelector('#toast');
let toastTimer;
function notify(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('visible');
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3000);
}

function showCover(visible) {
  play.hidden = time.hidden = !visible;
  movie.controls = !visible;
}
function videoError() {
  showCover(false);
  link.hidden = false;
}
function start(at) {
  showCover(false);
  if (typeof at === 'number') movie.currentTime = at;
  movie.play().catch(error => {
    if (error.name !== 'AbortError') videoError();
  });
}

movie.addEventListener('ended', () => {
  movie.load();
  showCover(true);
});
movie.addEventListener('error', videoError);
play.addEventListener('click', () => start(0));
movie.addEventListener('click', () => { if (!play.hidden) start(0); });
document.querySelectorAll('[data-time]').forEach(button => {
  button.addEventListener('click', () => {
    movie.scrollIntoView({block: 'center'});
    start(Number(button.dataset.time));
  });
});
showCover(true);

const slider = document.querySelector('.compare input');
function compare() {
  slider.parentElement.style.setProperty('--wipe', slider.value + '%');
  slider.setAttribute('aria-valuetext', 'До ' + slider.value + '%, после ' + (100 - slider.value) + '%');
}
slider.addEventListener('input', compare);
compare();

function legacyCopy(content) {
  const box = document.createElement('textarea');
  box.value = content;
  box.readOnly = true;
  box.style.cssText = 'position:fixed;opacity:0;left:0;top:0;font-size:16px';
  document.body.append(box);
  try {
    box.focus({preventScroll:true});
    box.select();
    box.setSelectionRange(0, content.length);
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    box.remove();
  }
}
document.querySelectorAll('[data-copy]').forEach(button => {
  let reset;
  button.addEventListener('click', async () => {
    const source = document.getElementById(button.dataset.copy);
    const content = source.textContent;
    try {
      await navigator.clipboard.writeText(content);
    } catch {
      if (!legacyCopy(content)) {
        source.closest('details').open = true;
        source.focus();
        const range = document.createRange();
        range.selectNodeContents(source);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        notify('Текст выделен. Выбери «Копировать» в меню браузера.');
        return;
      }
      button.focus({preventScroll:true});
    }
    clearTimeout(reset);
    button.classList.add('ok');
    button.querySelector('i').textContent = '✓';
    button.querySelector('span').textContent = 'Скопировано';
    notify(source.getAttribute('aria-label') + ' в буфере обмена');
    reset = setTimeout(() => {
      button.classList.remove('ok');
      button.querySelector('i').textContent = '+';
      button.querySelector('span').textContent = 'Скопировать';
    }, 2150);
  });
});
