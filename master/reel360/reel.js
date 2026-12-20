(() => {
  const film = document.getElementById('reel360');
  if (!film || document.documentElement.classList.contains('srok')) return;
  const stage = film.parentElement;
  const control = stage.parentElement.querySelector('.reel-switch');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const hamburger=document.getElementById('navBurger');
  const menu=document.getElementById('navMobile');
  if (hamburger && menu) {
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape' && menu.classList.contains('open')) {
        hamburger.click();hamburger.focus();
      }
    });
  }
  const small = matchMedia('(max-width:760px), (min-width:761px) and (max-width:960px) and (orientation:portrait)');
  let stopped = media.matches;
  let visible = false;
  let drag = null;
  let seekFrame = 0;
  let nextTime = 0;
  const length = 16;
  const step = length / 4;
  const holder = stage.parentElement, hero=film.closest('.vaHero');
  const stages = [...holder.querySelectorAll('.reel-go')], captions = [...holder.querySelectorAll('.reel-caption')];
  let prev=-1, paintId=0;
  function setFormat(){
    if (seekFrame) cancelAnimationFrame(seekFrame);
    seekFrame=0;
    if(film.readyState>0) nextTime=film.currentTime;
    film.poster=small.matches?film.dataset.small:film.dataset.still;
    film.src=small.matches?film.dataset.square:film.dataset.wide;
    if(nextTime>0) film.preload='metadata';
    sync();
  }
  function paint(value=film.currentTime){
    const t=((value+1.04)%length)/step;
    const i=Math.floor(t);
    if(i!==prev){
      stages.forEach((s,j)=>{
        s.setAttribute('aria-current',String(i===j));
        s.classList.toggle('watched',j<i);
        captions[j].setAttribute('aria-hidden',String(i!==j));
      });
      holder.querySelector('.reel-count').textContent='0'+(i+1);
      prev=i;
    }
    const d=t-i;
    const fade=Math.min(d/.088,(1-d)/.061,1);
    const strength=fade*fade*(3-2*fade);
    holder.style.setProperty('--ink-stage',String(.18+.82*strength));
    holder.style.setProperty('--shift-stage',((d<.5?5:-5)*(1-strength))+'px');
    holder.style.setProperty('--pos',d);
    hero.style.setProperty('--sheen',String(.46+.36*Math.cos(value*Math.PI*.25)));
    hero.style.setProperty('--brilliance',(47+45*Math.sin(value*Math.PI*.25-.7))+'%');
  }
  function tick(){
    paintId=0;
    paint();
    if(!film.paused && visible && !document.hidden) paintId=requestAnimationFrame(tick);
  }
  paint();
  film.addEventListener('play',()=>{if(!paintId) tick()});
  film.addEventListener('seeked',()=>paint());
  stages.forEach((s,i)=>s.addEventListener('click',()=>{
    stopSettle(); stopped=true;
    film.pause();setTime(i*step+.8);paint(i*step+.8);
  }));
  function showState() {
    const label = film.paused ? 'Воспроизвести плёнку' : 'Пауза';
    control.classList.toggle('is-paused', film.paused);
    control.title = label;
    control.setAttribute('aria-label', label);
  }
  function sync() {
    if (stopped || drag || !visible || document.hidden) { film.pause(); showState(); return; }
    film.play().catch(showState);
  }
  function toggle() {
    stopSettle();stopped = !film.paused;
    sync();
  }
  function setTime(position) {
    nextTime = ((position % length) + length) % length;
    if (film.readyState < 1) {
      if (film.preload === 'none') { film.preload = 'auto'; film.load(); }
      return;
    }
    if (!seekFrame) seekFrame = requestAnimationFrame(() => { film.currentTime = nextTime; paint(nextTime); seekFrame = 0; });
  }
  let settling=0;
  function settle(from, to){
    const t0=performance.now();
    const slide=now=>{
      const t=media.matches?1:Math.min(1,(now-t0)/195);
      setTime(from+(to-from)*(1-(1-t)**3));
      settling=t<1?requestAnimationFrame(slide):0;
    };
    slide(t0);
  }
  function stopSettle(){
    if(settling) cancelAnimationFrame(settling);
    settling=0;
  }
  function stepOne(dir) {
    stopSettle();stopped = true;
    film.pause();
    const t = seekFrame || !film.readyState ? nextTime : film.currentTime;
    setTime((Math.floor((t+1.04)/step)+dir)*step+.8);
  }
  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0 || drag) return;
    stopSettle(); drag = { id:e.pointerId,x:e.clientX,y:e.clientY, start:film.readyState?film.currentTime:nextTime, moved:false, span:stage.clientWidth };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = drag.x - e.clientX;
    const dy=Math.abs(e.clientY-drag.y);
    if(!drag.moved && dy>7 && dy>Math.abs(dx)) {drag=null;return;}
    if (!drag.moved && Math.abs(dx)<6) return;
    if (!drag.moved) { film.pause(); drag.moved = true; }
    setTime(drag.start+dx/drag.span*8);
  });
  function release(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const moved = drag.moved;
    drag = null;
    if(moved){
      if(stopped && e.type==='pointerup'){
        const delta=nextTime;
        const goal=Math.floor((delta+1.04)/step)*step+.8;
        settle(delta,goal);
      }else sync();
    }
    else if (e.type==='pointerup') toggle();
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>stage.addEventListener(ev,release));
  stage.addEventListener('keydown', e => {
    if ([' ', 'Enter','ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      if (e.key.startsWith('Arrow')) stepOne(e.key==='ArrowRight' ? 1 : -1);
      else if (!e.repeat) toggle();
    }
  });
  control.addEventListener('click',toggle);
  film.addEventListener('loadedmetadata',()=>{ if (nextTime) setTime(nextTime); });
  film.addEventListener('play',showState);
  film.addEventListener('pause',showState);
  film.addEventListener('error',()=>{control.hidden=true;stage.removeAttribute('tabindex');holder.querySelector('.reel-strip').hidden=true;paint(0)});
  setFormat();
  small.addEventListener('change',setFormat);
  holder.querySelector('.reel-strip').hidden = false;
  control.hidden = false;
  control.setAttribute('aria-controls',film.id);
  media.addEventListener('change',()=>{stopped = media.matches;sync()});
  document.addEventListener('visibilitychange',sync);
  if('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting && entry.intersectionRatio>.16;sync()},{threshold:[0,.16,.17]}).observe(stage);
  } else {visible=true;sync();}
})();
