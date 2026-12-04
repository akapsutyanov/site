(() => {
  'use strict';
  const toast = document.querySelector('.toast');
  let toastTimer;
  function notify(message) {
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 4000);
  }
  document.querySelectorAll('[data-copy]').forEach(button => {
    const original = button.textContent;
    let buttonTimer;
    button.addEventListener('click', async () => {
      const source = document.getElementById(button.dataset.copy);
      if (!source) return;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(source.textContent);
        } else {
          const field = document.createElement('textarea');
          field.value = source.textContent;
          field.setAttribute('readonly', '');
          field.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
          document.body.append(field);
          field.select();
          field.setSelectionRange(0, field.value.length);
          const copied = document.execCommand('copy');
          field.remove();
          button.focus();
          if (!copied) throw new Error('Clipboard unavailable');
        }
        button.textContent = 'Скопировано ✓';
        clearTimeout(buttonTimer);
        buttonTimer = setTimeout(() => { button.textContent = original; }, 2500);
        notify('Промпт скопирован. Загрузите референсы в указанном порядке.');
      } catch {
        source.focus();
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(source);
        selection.removeAllRanges();
        selection.addRange(range);
        notify('Текст выделен: скопируйте вручную или скачайте TXT рядом с кнопкой.');
      }
    });
  });
  const dialog = document.getElementById('image-dialog');
  let opener;
  document.querySelectorAll('[data-image]').forEach(button => {
    button.addEventListener('click', () => {
      opener = button;
      document.getElementById('image-title').textContent = button.dataset.title;
      const image = document.getElementById('full-image');
      image.src = button.dataset.image;
      image.alt = button.dataset.title;
      document.getElementById('image-download').href = button.dataset.image;
      dialog.showModal();
      document.body.classList.add('modal-open');
    });
  });
  document.getElementById('close-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('modal-open');
    opener?.focus();
  });
})();
