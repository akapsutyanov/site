(() => {
  'use strict';
  const root = document.querySelector('#scene .wh-field');
  if (!root) return;
  const mode = 'light';
  const shot = {
    title:['Где кончается','океан?'],
    result:['Океан','на столе.'],
    tip:'Мы совместили два кадра по глазу кита и силуэту девушки. Сначала меняется свет, и только потом камера отъезжает.',
    action:'Проведи по воде,\nзатем нажми на кадр',
    icon:'M24 13v5 M24 30v5 M13 24h5 M30 24h5 M24 20a4 4 0 1 1 0 8a4 4 0 1 1 0-8',
    description:'Живой кит превращается в голограмму над клавиатурой.',
  };
  const find = selector => root.querySelector(selector);
  const title = find('h2'), tip = find('.wh-tip'), button = find('.wh-touch');
  const media = find('.wh-media'), film = find('video'), final = find('.wh-final'), lens = find('.wh-portal');
  const line = find('.wh-action'), icon = find('.wh-icon'), backup = find('.wh-backup');
  const clamp = f => Math.min(1,Math.max(0,f));
  let state, gesture, skipClick=false;
  // A registered ocean plate masks the exact first hologram frame. The
  // camera starts moving after 18 frames. Read video time so buffering,
  // tab switching and pausing freeze the light in the correct place.
  let sweepFrame=0;
  function paintSweep(){
    if(sweepFrame)cancelAnimationFrame(sweepFrame);
    sweepFrame=0;
    const t=state==='start'?0:state==='done'?2:film.currentTime;
    const opening=clamp(t/.68);
    const pan=clamp((t-.72)/1.22);
    const ease=f=>f*f*(3-2*f);
    lens.hidden=opening>=1;
    media.style.setProperty('--spread',ease(opening));
    media.style.setProperty('--pan',ease(pan));
    if(state==='playing' && !film.paused && t<1.96){
      sweepFrame=requestAnimationFrame(paintSweep);
    }
  }
  function show(){
    film.src = 'director/worlds.mp4';
    final.src = 'director/worlds-end.jpg';
    lens.src = 'director/worlds-start.jpg';
    media.setAttribute('aria-label',shot.description);
    paint('start');
    button.hidden = false;
    backup.hidden = true;
  }
  function paint(next){
    if (state === next) return;
    state = next;
    const done = state==='done', playing = state==='playing', start = state==='start';
    root.classList.toggle('is-done',done);
    root.classList.toggle('in-motion',playing);
    const words = done ? shot.result : shot.title;
    const em = document.createElement('em');
    em.textContent = words[1];
    title.replaceChildren(words[0]+' ',em);
    tip.hidden = !done;
    tip.textContent = done ? shot.tip : '';
    final.hidden = !done;
    paintSweep();
    line.textContent = done ? 'К началу' : playing ? 'Пауза' : start ? shot.action : 'Продолжить';
    button.setAttribute('aria-label',start ? 'Превратить кита в голограмму' : line.textContent);
    icon.setAttribute('d',done ? 'M15 23a10 10 0 1 1 2 7 M15 15v8h8' : playing ? 'M20 17v14 M28 17v14' : start ? shot.icon : 'M19 15l14 9-14 9Z');
    if(start||done) progress(done?1:0);
  }
  function progress(fraction){root.style.setProperty('--progress',clamp(fraction))}
  function finish(){
    if(state==='done')return;
    film.pause();
    paint('done');
    window.courseGoal?.('scene_end',{position:mode});
  }
  function reset(){
    film.pause();
    film.load();
    paint('start');
  }
  function play(){
    if (state==='done') { reset(); return; }
    if (!film.paused) { film.pause();return; }
    if(state==='start')window.courseGoal?.('scene_open',{position:mode});
    film.play().catch(e=>{if(e.name!=='AbortError')fallback()});
  }
  function fallback(){
    if(sweepFrame)cancelAnimationFrame(sweepFrame);
    sweepFrame=0;
    button.hidden = true;
    backup.hidden = false;
    lens.hidden=true;
    root.classList.remove('in-motion');
  }
  const pos = () => film.duration ? clamp(film.currentTime/(film.duration-1/24)) : 0;
  film.addEventListener('timeupdate',()=>{if(state==='playing')progress(pos())});
  film.addEventListener('play',()=>paint('playing'));
  film.addEventListener('pause',()=>{if(state==='playing'&&!film.ended)paint('paused')});
  film.addEventListener('ended',finish);
  film.addEventListener('error',fallback);
  final.addEventListener('error',()=>{final.removeAttribute('src');final.style.display='none'});
  lens.addEventListener('error',()=>{lens.style.display='none'});
  button.addEventListener('click',e=>{
    if(skipClick&&e.detail){skipClick=false;return}
    play();
  });
  button.addEventListener('keydown',e=>{
    if(e.key==='Escape'){reset();return;}
  });
  function light(e){
    if(state!=='start')return;
    const rect=media.getBoundingClientRect();
    if(!rect.width || !rect.height || e.clientY<rect.top || e.clientY>rect.bottom)return;
    media.style.setProperty('--x',100*clamp((e.clientX-rect.left)/rect.width)+'%');
    media.style.setProperty('--y',100*clamp((e.clientY-rect.top)/rect.height)+'%');
  }
  button.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0)return;
    skipClick=false;
    light(e);
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dragging:false};
  });
  button.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'&&!gesture)light(e);
    if(!gesture || gesture.id!==e.pointerId)return;
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
    if(!gesture.dragging){
      if(Math.abs(dy)>7&&Math.abs(dy)>Math.abs(dx)){gesture=null;return}
      if(Math.abs(dx)<7)return;
      gesture.dragging=skipClick=true;
      button.setPointerCapture(e.pointerId);
      window.courseGoal?.('scene_drag',{position:mode});
    }
    light(e);
  });
  function release(e){
    if(!gesture||gesture.id!==e.pointerId)return;
    gesture=null;
  }
  for(const event of ['pointerup','lostpointercapture','pointercancel'])button.addEventListener(event,release);
  button.addEventListener('pointerleave',e=>{
    if(!gesture?.dragging)gesture=null;
    if(state==='start'&&e.pointerType==='mouse'&&!gesture){
      media.style.removeProperty('--x');
      media.style.removeProperty('--y');
    }
  });
  if(location.hash==='#cut')root.scrollIntoView({behavior:'instant'});
  media.setAttribute('role','img');
  media.removeAttribute('aria-hidden');
  show();
})();
