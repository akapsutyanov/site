(() => {
  'use strict';
  const player=document.getElementById('movie');
  const watch=document.getElementById('watch');
  watch.hidden=false;
  watch.addEventListener('click',()=>{
    player.scrollIntoView({block:'center',behavior:'instant'});
    player.play().then(()=>player.focus({preventScroll:true})).catch(()=>{watch.hidden=true;});
  });
  player.addEventListener('play',()=>{watch.hidden=true;},{once:true});
  const log = event => {
    if (typeof window.ym==='function' && !window.ncTestVisit)
      window.ym(110333069,'reachGoal','srok_'+event);
  };
  player.addEventListener('playing',()=>log('play'),{once:true});
  player.addEventListener('ended',()=>log('finished'),{once:true});
  document.querySelectorAll('a[data-time]').forEach(a=>a.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    player.scrollIntoView({block:'center',behavior:'instant'});
    player.focus({preventScroll:true});
    const at=Number(a.dataset.time);
    player.currentTime=at;
    player.play().catch(()=>{});
  }));
  const preview=document.getElementById('preview');
  const refs=document.querySelectorAll('.switch a');
  refs.forEach(a=>a.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    if(a.hasAttribute('aria-current'))return;
    refs.forEach(el=>el.removeAttribute('aria-current'));
    a.setAttribute('aria-current','true');
    preview.alt=a.textContent.slice(3);
    preview.classList.remove('changed');
    preview.onload=()=>preview.classList.add('changed');
    preview.src=a.href;
  }));
  const prompt=document.getElementById('lines'), button=document.getElementById('copy'), msg=document.getElementById('copy-state');
  button.hidden=false;
  button.addEventListener('click',async()=>{
    try{
      await navigator.clipboard.writeText(prompt.textContent.trim());
      msg.textContent='Промпт скопирован';
      log('copy');
    }catch{
      const range=document.createRange(),selection=window.getSelection();
      range.selectNodeContents(prompt);
      selection.removeAllRanges();selection.addRange(range);
      msg.textContent='Текст выделен. Выбери «Скопировать» в меню.';
    }
  });
  document.querySelector('[data-demo]').addEventListener('click',()=>log('demo'));
})();
