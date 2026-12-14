const film = document.querySelector('#film');
const play = document.querySelector('.play');
film.controls = false;
play.hidden = false;
film.addEventListener('click', () => { if (!film.controls) play.click(); });
play.addEventListener('click', async () => {
  play.hidden = true;
  film.controls = true;
  try { await film.play(); }
  catch { film.controls = true; }
});
film.addEventListener('ended', () => {
  film.controls = false;
  play.hidden = false;
});
const promptText = document.getElementById('text');
const statusText = document.getElementById('status');
document.getElementById('copy').addEventListener('click', async () => {
  let copied = false;
  try {
    await navigator.clipboard.writeText(promptText.textContent.trim());
    copied = true;
  } catch {
    const range = document.createRange();
    range.selectNodeContents(promptText);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    try { copied = document.execCommand('copy'); } catch {}
    if (copied) selection.removeAllRanges();
  }
  statusText.textContent = copied ? 'Промпт скопирован' : 'Текст выделен. Выбери «Скопировать» или скачай TXT.';
});
