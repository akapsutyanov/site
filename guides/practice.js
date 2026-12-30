(() => {
  'use strict';
  const event = action => {
    if (!window.ncTestVisit && typeof window.ym === 'function')
      window.ym(110333069, 'reachGoal', 'guide_' + action, {guide: document.body.dataset.guide});
  };
  document.querySelectorAll('[data-copy]').forEach(button => {
    button.hidden = false;
    const source = document.getElementById('sample-' + button.dataset.copy);
    const status = button.nextElementSibling;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(source.textContent);
        status.textContent = 'Скопировано';
        event('copy');
      } catch {
        const selection = getSelection(), range = document.createRange();
        range.selectNodeContents(source);
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = 'Выбери «Скопировать» в меню';
      }
      window.setTimeout(() => {status.textContent = '';}, 4200);
    });
  });
  const player = document.querySelector('video');
  player?.addEventListener('playing', () => event('play'), {once:true});
  player?.addEventListener('ended', () => event('finished'), {once:true});
  document.querySelectorAll('[data-demo]').forEach(link => link.addEventListener('click', () => event('demo')));
  const calc = document.getElementById('calc');
  if (calc) {
    const cells = [...calc.querySelectorAll('input')], out = calc.querySelector('output');
    const currency = new Intl.NumberFormat('ru-RU', {style:'currency', currency:'RUB',minimumFractionDigits:0,maximumFractionDigits:2});
    const calculate = () => {
      const [hours,rate,costs] = cells.map(x => x.valueAsNumber);
      out.textContent = cells.every(x => Number.isFinite(x.valueAsNumber) && x.validity.valid)
        ? currency.format(hours * rate + costs) : 'Проверь значения';
    };
    calc.addEventListener('input', calculate);
    calc.addEventListener('change', () => event('estimate'), {once:true});
    calculate();
    calc.hidden = false;
  }
})();
