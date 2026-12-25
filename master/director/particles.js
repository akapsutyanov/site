/* Световое облако. Исходный кадр задаёт форму и плотность точек. */
(() => {
  'use strict';
  const orbit = document.querySelector('#outcomes .dc-orbit');
  if (!orbit) return;
  if ('IntersectionObserver' in window) {
    const prepare = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      prepare.disconnect();
      start();
    }, {rootMargin:'150px 0px'});
    prepare.observe(orbit);
  } else start();

  function start() {
  const canvas = orbit.querySelector('.dc-dust');
  const ctx = canvas.getContext('2d',{alpha:true});
  if (!ctx || !window.Path2D) return;

  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  let seed = 30249;
  function random() {
    seed = Math.imul(1664525, seed) + 1013904223 >>> 0;
    return seed / 4294967296;
  }
  const silhouette = new Path2D(orbit.querySelector('#dc-body path').getAttribute('d'));
  const shape = document.createElement('canvas');
  shape.width = 220; shape.height = 310;
  const pen = shape.getContext('2d',{willReadFrequently:true});
  if (!pen) return;

  const body = [], vapor = [], field = [], flow = [];
  const pointer = {x:-200,y:-200,power:0,target:0};
  let raf = 0, visible = false, previous = 0, time = 0, flash = -10, turn = 0, loaded = false;
  function sample(image) {
    if (loaded) return;
    loaded = true;
    pen.translate(-290,-180);
    pen.clip(silhouette);
    if(image) pen.drawImage(image,0,0,960,540);
    else {pen.fillStyle='#8099ad';pen.fillRect(290,180,220,310)}
    const pixels = pen.getImageData(0,0,220,310).data;
    // Stratified sampling keeps the silhouette readable without a grid pattern.
    for(let y=9;y<284;y+=1.67) for(let x=10;x<198;x+=1.67){
      const X=x+random()*1.64,Y=y+random()*1.64;
      const k=(Math.floor(Y)*220+Math.floor(X))*4;
      if(pixels[k+3]<120) continue;
      const value = (pixels[k]*.32+pixels[k+1]*.54+pixels[k+2]*.14)/255;
      const edge = pixels[k+3-1760]<128 || pixels[k+3+1760]<128 || pixels[k+3+8]<128 || pixels[k+3-8]<128;
      const contrast = Math.abs(pixels[k+1]-pixels[k+9])/255;
      const light = Math.min(1,.145+.99*Math.pow(value,.78)+.54*contrast+(edge ? .46 : 0));
      if(random()>.67+light*.51) continue;
      const xx=(X-106)*1.62,yy=(Y-148)*1.62;
      const phase=random()*tau;
      const spot={x:xx,y:yy,depth:random()-.5,phase,light,
        size:.78+light*1.55+random()*.97,free:edge ? 2.8 : .8+random()*1.5,
        dx:cos(phase)*(.2+random()),dy:sin(phase)*(.2+random())};
      body.push(spot);
      if(edge && random()<.48 || random()<.015)
        vapor.push({x:xx,y:yy,phase,speed:.19+random()*.37,spread:.4+random(),size:1+random()*2.2});
    }
    orbit.classList.add('has-particles');
    render();
    schedule();
  }
  const img = new Image();
  img.onload=()=>sample(img);
  img.onerror=()=>sample(null);

  // Sparse rotating shell, with depth and a little variation along each latitude.
  for(let i=0;i<2000;i++){
    const u=random()*2-1;
    const r=338+(random()-.5)**3*174;
    field.push({u:u*r,r:r*Math.sqrt(1-u*u),phase:random()*tau,speed:.11+random()*.09,size:.65+random()*1.8});
  }
  // Two groups of particle streams curl around the shoulders and feet.
  for(let i=0;i<1970;i++){
    const band=i%2, layer=(i%11)/10;
    flow.push({band,layer,phase:random()*tau,speed:.33+random()*.20,
      height:(random()-.5)**3*210,size:.72+random()*1.98,shine:random()});
  }
  function dot(x,y,size,alpha){
    ctx.globalAlpha=Math.min(1,Math.max(0,alpha));
    ctx.fillRect(x-size*.5,y-size*.5,size,size);
  }
  function render(){
    const t=media.matches?0:time, dt=t-flash;
    const burst=dt>=0 && dt<1.12 && !media.matches ? sin(dt*2.805)*Math.exp(-1.6*dt) : 0;
    const roll=turn*.22;
    const lift=sin(t*1.27)*9, sway=sin(t*.72)*5;
    ctx.clearRect(0,0,1000,840);
    ctx.globalCompositeOperation='lighter';
    ctx.fillStyle='#b8d5f7';
    for (const p of field){
      const a=p.phase+t*p.speed+roll;
      const x=p.r*cos(a),z=p.r*sin(a);
      const y=p.u*.945+z*.327;
      const depth=(z*.945-p.u*.327)/355;
      const rim=1-Math.abs(depth);
      const alpha=(.025+.37*rim**3+.08*(depth+1))*(.74+.26*sin(t*2.5+p.phase*13));
      dot(500+x,420+y,p.size*(1+depth*.28),alpha);
    }
    for(let band=0;band<2;band++){
      ctx.fillStyle=band?'#f4f9ff':'#a9d1ff';
      for (let i=band;i<flow.length;i+=2){
        const p=flow[i],l=p.layer-.5;
        const a=p.phase+t*p.speed+roll;
        const z=sin(a),side=cos(a);
        const wav=sin(3*a-t*(band?1.33:.94)+4.2*l);
        const r=332+76*l+23*wav+burst*94;
        const x=side*r;
        const y=(band?132:-116) + (band?-.34:.26)*x + (band?91:87)*z + (29+14*l)*wav + p.height + l*55;
        const alpha=(.195+.79*(.5+.5*wav)**3)*(.5+.5*p.shine)*(.77+.23*z);
        dot(500+x,420+y,p.size*(1.09+.25*z),alpha);
      }
    }
    ctx.fillStyle='#c9e6ff';
    for(const p of vapor){
      const u=(t*p.speed+p.phase)%1;
      const x=p.x+sway-u*(53+p.spread*88)+u*18*sin(t*1.9+p.phase);
      const y=p.y+lift-u*u*98*p.spread+u*24*cos(p.phase+u*5+t);
      dot(500+x,412+y,p.size*(1-u*.42),.72*(1-u)**1.4);
    }
    ctx.fillStyle='#f0f7ff';
    const mx=pointer.x-500,my=pointer.y-412, pull=pointer.power, incline=sin(t*.8)*.026;
    for(const p of body){
      const a=t*1.84+p.phase, wave=sin(a+p.y*.017), spark=sin(t*3.2+p.phase*11);
      let x=p.x+sway+wave*p.free+sin(t*.72+p.y*.013)*p.depth*9-p.y*incline;
      let y=p.y+lift+cos(a)*p.free+p.x*incline;
      if (burst) {
        const power=burst*(.65+.35*sin(p.phase*5))*146;
        x+=p.dx*power; y+=p.dy*power;
      }
      if(pull>.01){
        const dx=x-mx,dy=y-my,d=dx*dx+dy*dy;
        if(d<15625){
          const f=(1-d/15625)**3*pull;
          x+=f*(dx*.85+dy*.66+p.dx*25);
          y+=f*(dy*.85-dx*.66+p.dy*25);
        }
      }
      const alpha=(.18+.91*p.light)*(.82+.18*spark);
      const radius=p.size*(.92+.11*wave);
      dot(500+x,412+y,radius,alpha);
      if(spark>.93 && p.light>.62)dot(500+x,412+y,radius*2,.11);
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
  }
  function loop(now){
    raf=0;
    if(!visible || document.hidden || !loaded) return;
    if(!previous || now-previous>=1000/36){
      time+=previous?Math.min((now-previous)/1000,.065):0;
      previous=now;
      pointer.power+=(pointer.target-pointer.power)*.23;
      render();
    }
    schedule();
  }
  function schedule(){
    if(!raf && visible && loaded && !media.matches && !document.hidden) raf=requestAnimationFrame(loop);
  }
  function refresh(){
    if(raf)cancelAnimationFrame(raf);
    raf=0;previous=0;
    if(media.matches){pointer.power=0;if(loaded)render()}
    schedule();
  }
  if('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;refresh();
    }).observe(orbit);
  } else {visible=true;refresh();}
  orbit.addEventListener('pointermove',e=>{
    if(media.matches || e.target.closest('button')){pointer.target=0;return;}
    const b=orbit.getBoundingClientRect();
    pointer.x=1000*(e.clientX-b.left)/b.width;
    pointer.y=840*(e.clientY-b.top)/b.height;pointer.target=1;
  });
  for (const ev of ['pointerleave','pointerup','pointercancel']) orbit.addEventListener(ev,()=>pointer.target=0);
  orbit.addEventListener('orbit-step',()=>{flash=time;});
  orbit.addEventListener('orbit-turn',e=>{turn=e.detail;});
  img.src=orbit.querySelector('.dc-figure image').getAttribute('href');
  media.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);
  }
})();
