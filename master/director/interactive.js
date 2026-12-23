(() => {
  'use strict';
  const $ = (root, selector) => root.querySelector(selector);
  const all = (root, selector) => Array.from(root.querySelectorAll(selector));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const goal = (event, position) => window.courseGoal?.(event, {position});
  // Local examples only load on request. The main film keeps its own controls.
  const movies = all(document,'.dc video');
  for (const video of movies) {
    video.addEventListener('play', () => movies.forEach(v => { if (v !== video) v.pause(); }));
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) movies.forEach(v => v.pause());
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (!entry.isIntersecting) entry.target.pause(); });
    });
    movies.forEach(v => observer.observe(v));
  }

  function support(root) {
    const ring=$(root,'.dc-orbit'), canvas=$(ring,'.dc-rim'),ctx=canvas.getContext('2d');
    const buttons=all(root,'.dc-steps button'),nodes=$(root,'.dc-nodes');
    const tau=Math.PI*2, step=tau/buttons.length;
    const spots=buttons.map((button,i)=>{
      const node=document.createElement('button');
      const text=button.lastChild.textContent.trim();
      node.type='button'; node.textContent=String(i+1).padStart(2,'0');
      node.setAttribute('aria-label',text);
      const paragraph=button.nextElementSibling;
      paragraph.id='dc-tip-'+i;
      for(const b of [node,button]){
        b.setAttribute('aria-controls',paragraph.id);
        b.addEventListener('click',()=>choose(i));
      }
      nodes.append(node);
      return node;
    });
    let selected=0, angle=0, destination=0, raf=0, drag=null, ignoreClick=false;
    const inclination=-.255;
    function project(a,r=427,h=255,inc=inclination){
      const x=Math.cos(a)*r,y=Math.sin(a)*h;
      return [500+x*Math.cos(inc)-y*Math.sin(inc),420+x*Math.sin(inc)+y*Math.cos(inc)];
    }
    function paint(){
      ring.dispatchEvent(new CustomEvent('orbit-turn',{detail:angle}));
      if(ctx){
        ctx.clearRect(0,0,1000,840);
        const shine=ctx.createLinearGradient(98,172,913,675);
        ['#566574','#d3e2efee','#8c9cae55','#edf8ffed','#4b5763'].forEach((c,i)=>shine.addColorStop(i*.25,c));
        ctx.strokeStyle=shine;ctx.lineWidth=2;
        ctx.beginPath();ctx.ellipse(500,420,427,255,inclination,0,tau);ctx.stroke();
        for(let i=0;i<120;i++){
          const a=tau*i/120+angle;
          const [x,y]=project(a,443,271),len=i%6===0?13:5;
          const [u,v]=project(a,443+len,271+len);
          ctx.globalAlpha=i%6===0?.85:.46;
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
        }
        ctx.globalAlpha=1;
      }
      spots.forEach((s,i)=>{
        const [x,y]=project(angle+i*step+.32);
        s.style.left=x/10+'%';s.style.top=y/8.4+'%';
      });
    }
    function frame(){
      const d=destination-angle;
      if(motion.matches || Math.abs(d)<.001 || drag){angle=destination;raf=0}
      else {angle+=d*.145;raf=requestAnimationFrame(frame)}
      paint();
    }
    function schedule(){if(!raf)raf=requestAnimationFrame(frame)}
    function choose(i,report=true) {
      selected=(i%buttons.length+buttons.length)%buttons.length;
      destination= -step*selected + tau*Math.round((angle+step*selected)/tau);
      buttons.forEach((b,j)=>{
        for(const item of [b,spots[j]])item.setAttribute('aria-pressed',String(selected===j));
        b.nextElementSibling.hidden=j!==selected;
      });
      if(report){
        ring.dispatchEvent(new CustomEvent('orbit-step'));
        goal('support_step',String(selected+1));
      }
      schedule();
    }
    function polar(e){
      const b=ring.getBoundingClientRect();
      return Math.atan2((e.clientY-b.top)/b.height-.5,(e.clientX-b.left)/b.width-.5);
    }
    ring.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0) return;
      drag={x:e.clientX,y:e.clientY,last:polar(e),id:e.pointerId,rotating:false};
      ignoreClick=false;
    });
    ring.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId)return;
      if(!drag.rotating && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
      if(!drag.rotating){
        drag.rotating=true;ring.setPointerCapture(e.pointerId);ignoreClick=true;
        drag.straight=Math.abs(drag.y-ring.getBoundingClientRect().top-ring.clientHeight/2)<ring.clientHeight*.2;
        destination=angle;
      }
      const current=polar(e),delta=current-drag.last;
      destination+=drag.straight ? (e.clientX-drag.x)*tau/ring.clientWidth : Math.atan2(Math.sin(delta),Math.cos(delta));
      drag.last=current;drag.x=e.clientX;schedule();
    });
    function drop(e){
      if(!drag||drag.id!==e.pointerId)return;
      const moved=drag.rotating;drag=null;
      if(moved){
        angle=destination;
        choose(e.type==='pointercancel'?selected:Math.round(-angle/step));
      }
    }
    ring.addEventListener('pointerup',drop);
    ring.addEventListener('pointercancel',drop);
    ring.addEventListener('lostpointercapture',drop);
    ring.addEventListener('pointerleave',e=>{if(drag && !drag.rotating)drop(e)});
    ring.addEventListener('click',e=>{if(ignoreClick&&e.detail){e.stopPropagation();ignoreClick=false}},true);
    root.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||!e.target.matches('button'))return;
      e.preventDefault();choose(selected+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1));
      (nodes.contains(e.target)?spots:buttons)[selected].focus({preventScroll:true});
    });
    choose(0,false);root.classList.add('dc-ready');
  }

  function routes(root) {
    const strip=$(root,'.dc-stories');
    const posters=all(strip,'.dc-story');
    const hover=matchMedia('(hover:hover) and (pointer:fine)');
    let active=null;
    function play(item) {
      if (motion.matches) return;
      const video=$(item,'video');
      if(video.ended)video.currentTime=0;
      video.play().catch(()=>{});
    }
    function reset(item) {
      const video=$(item,'video');
      video.pause();
      if(video.currentTime>0)video.load();
    }
    function show(item) {
      active=item;
      strip.classList.toggle('has-choice',!!item);
      for(const entry of posters) {
        const open=entry===active;
        entry.classList.toggle('is-open',open);
        $(entry,'button').setAttribute('aria-expanded',String(open));
        $(entry,'.dc-story-copy').hidden=!open;
        if(!open)reset(entry);
      }
      if(item){
        play(item);
        goal('route_choose',item.dataset.path);
      }
    }
    for(const item of posters){
      const trigger=$(item,'button');
      trigger.addEventListener('click',()=>show(item===active?null:item));
      trigger.addEventListener('keydown',e=>{
        if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
          e.preventDefault();
          const i=posters.indexOf(item);
          const next=posters[(i+(e.key==='ArrowRight'?1:-1)+posters.length)%posters.length];
          show(next);
          $(next,'button').focus({preventScroll:true});
        }
      });
      item.addEventListener('pointerenter',e=>{
        if(e.pointerType==='mouse' && hover.matches && !active)play(item);
      });
      item.addEventListener('pointerleave',()=>{if(item!==active)reset(item)});
      // If the selected poster starts below the fold on a phone, bring its story into view.
      item.addEventListener('transitionend',e=>{
        if(e.target!==item || e.propertyName!=='height' || active!==item)return;
        const bounds=item.getBoundingClientRect();
        if(bounds.bottom>innerHeight-16 || bounds.top<72)
          item.scrollIntoView({block:'center',behavior:motion.matches?'instant':'smooth'});
      });
    }
    root.addEventListener('keydown',e=>{
      if(e.key==='Escape' && active){
        const opener=$(active,'button');show(null);opener.focus({preventScroll:true});
      }
    });
    show(null);
    root.classList.add('dc-ready');
  }
  for (const [id,setup] of Object.entries({outcomes:support, forwho:routes})) {
    const section = document.getElementById(id);
    if (!section) continue;
    try { setup(section); }
    catch (error) {
      console.error('Interactive section', id, error);
      all(section,'video').forEach(video => video.controls = true);
    }
  }
})();
