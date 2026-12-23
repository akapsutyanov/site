/* Об авторе. Портрет 1254 × 1254, проекция рельефа головы и отдельный
   неподвижный слой плеч. Отрисовка только при движении, без библиотек. */
(() => {
  'use strict';
  const root = document.getElementById('author');
  if (!root) return;
  const trigger = root.querySelector('.ap-stage');
  const canvas = trigger.querySelector('canvas');
  const photo = trigger.querySelector('img');
  const cinema = document.getElementById('chromaCinema');
  const trailer = document.getElementById('chromaOpen');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x, a=0, b=1) => Math.min(b, Math.max(a, x));
  const smooth = x => (x=clamp(x), x*x*(3-2*x));
  const S = 1254;
  const targetSize = () => Math.round(clamp(canvas.clientWidth*(devicePixelRatio||1),540,1080));
  const bell = (x,y) => Math.exp(-x*x-y*y);

  // Измерения по портрету: высота среза, полуширина черепа, глубина по центру.
  // Профиль подходит только к этой фотографии.
  const profile = [
    [0,194,61],[60,200,102],[120,214,155],[180,225,203],[245,230,238],
    [315,231,249],[400,230,248],[457,227,240],[520,226,247],[579,224,247],
    [640,221,243],[691,214,232],[749,205,216],[790,198,196],[815,195,181],[850,190,158]
  ];
  function slice(y,field) {
    let i=0;
    while(profile[i+1][0]<y)i++;
    const a=profile[i], b=profile[i+1], p=profile[Math.max(0,i-1)], q=profile[Math.min(profile.length-1,i+2)];
    const h=b[0]-a[0], t=(y-a[0])/h;
    return a[field]+(b[field]-a[field])*smooth(t)+t*(1-t)*h*
      ((1-t)*(b[field]-p[field])/(b[0]-p[0])-t*(q[field]-a[field])/(q[0]-a[0]));
  }

  function buildHead() {
    const xyz=[], uv=[], indices=[];
    let stride=0;
    for(let y=16;y<=832;y+=8) {
      const w=slice(y,1), d=slice(y,2);
      for(let x=256;x<=992;x+=8) {
        const a=x-633, b=Math.abs(a), u=b/w;
        // A rounded profile with bounded slope. Steep edges would stretch the
        // near temple and invert the triangles on the far side of the jaw.
        let z=22+(d-22)*Math.exp(-u*u*(.57+.56*u));
        z+= 25*bell(a/42,(y-505)/83)+31*bell(a/49,(y-551)/44)
           +10*bell(a/73,(y-557)/33)+9*bell(a/93,(y-637)/39)
           +10*bell(a/99,(y-742)/54)+12*bell((b-126)/75,(y-516)/65)
           +8*bell((b-91)/78,(y-402)/38)-7*bell((b-94)/64,(y-449)/33);
        const n=uv.length/2;
        xyz.push(a,y-500,z-22); uv.push(x,y);
        if(y===16)stride++;
        else if(x>256)indices.push(n-stride-1,n-stride,n, n-stride-1,n,n-1);
      }
    }
    return {xyz:new Float32Array(xyz),uv:new Float32Array(uv),indices:new Uint16Array(indices)};
  }

  function materials(img) {
    const buf=document.createElement('canvas');
    buf.width=buf.height=S;
    const c=buf.getContext('2d',{willReadFrequently:true});
    c.drawImage(img,0,0,S,S);
    const rgba=c.getImageData(0,0,S,S).data;
    // Keep the source colours. Only the blue studio backdrop is keyed out.
    // The three planes share the same mesh and the same bilinear coordinates.
    const head=new Uint8ClampedArray(S*S), green=new Uint8ClampedArray(S*S), blue=new Uint8ClampedArray(S*S);
    const coat=new Uint32Array(S*S);
    for(let j=0,i=0;j<head.length;j++,i+=4) {
      const r=rgba[i],g=rgba[i+1],b=rgba[i+2];
      const alpha=1-smooth((b-r-5)/32);
      head[j]=(r-5)*alpha;
      green[j]=(g-5)*alpha;
      blue[j]=(Math.min(b,r+7)-7)*alpha;
    }
    const pack=(r,g,b)=>0xff000000|((b+7)<<16)|((g+5)<<8)|(r+5);
    coat.fill(pack(0,0,0));
    // Complete the hidden neck behind the jaw so the collar stays perfectly still.
    for(let x=0;x<S;x++){
      const side=Math.abs(x-634);
      const jaw=808 - .00365*side*side - .0000045*side*side*side;
      const edge=side>185?674:Math.max(jaw,674);
      const collar=864-108*Math.pow(side/175,2.4);
      const sampleY=Math.floor(Math.min(collar-6,edge+18));
      const radius=clamp(Math.round(collar-sampleY-5),8,42);
      for(let y=565;y<S;y++){
        const i=y*S+x;
        const n=Math.abs(y-sampleY)%(2*radius);
        const sample=(sampleY+Math.min(n,2*radius-n))*S+x;
        const grain=side>=177?0:green[sample];
        const tone=clamp(58-.15*(x-634)+.46*(grain-75),16,121);
        const mix=smooth((y-edge+3)/28);
        const neck=smooth((y-565)/69)*smooth((177-side)/12)*tone*clamp(.15+.76*(y-656)/166,.15,1)*(1-mix);
        coat[i]=pack(Math.round(neck*1.52+head[i]*mix),Math.round(neck+green[i]*mix),Math.round(neck*.79+blue[i]*mix));
        if(side<183&&y<=edge)head[i]=Math.max(3,head[i]);
        if(y>edge)head[i]=green[i]=blue[i]=0;
      }
    }
    buf.width=buf.height=1;
    return {head,green,blue,coat};
  }

  // The irises travel inside fixed eyelid outlines. Sample only the iris from
  // the source eye, extending the sclera as the line of sight changes.
  function eyes(texture,tint=1) {
    const original=texture.slice(420*S,479*S);
    const list=[];
    for(const [cx,cy,dir] of [[539,449,1],[729,447,-1]]) {
      for(let x=cx-32;x<=cx+32;x++) {
        const a=(x-cx)*dir;
        const top=cy-6.6+.0125*(a-3)**2, bottom=cy+13.8-.0058*(a+2)**2;
        for(let y=Math.floor(top)-1;y<bottom+1;y++) {
          const dx=x-cx,dy=y-cy;
          const weight=smooth((y-top+1.1)/3.2)*smooth((bottom-y+.6)/2.5);
          if(weight===0)continue;
          const pos=(y-420)*S+x,sourceTone=original[pos];
          // Recessed lid shadow follows the actual eye contour, even where
          // the iris has moved away from its original position.
          const white=tint*(150+1.3*a)*(1-.32*Math.exp(-((y-top)*.27))-.17*Math.exp(-((bottom-y)*.5)));
          const base=sourceTone+(white-sourceTone)*smooth((21-Math.hypot(dx,dy+1.5))/3.5);
          list.push({pos,dx,dy,sourceTone,base,weight,cx,cy});
        }
      }
    }
    return (gx,gy)=>{
      const tx=10.2*Math.tanh(gx), ty=3.55*Math.tanh(gy);
      const moving=smooth(Math.hypot(tx,ty)/1.8);
      for(let j=0;j<list.length;j++){
        const {pos,dx,dy,sourceTone,base,weight,cx,cy}=list[j];
        const u=dx-tx, v=dy-ty;
        const iris=smooth((18.2-Math.hypot(u,v+1.5))/2.3);
        // Keep the original catchlight. Fade the obscured part of the iris
        // towards the rim instead of mirroring it at a horizontal seam.
        const sx=cx+u, sy=cy-420+clamp(v,-6,11);
        const ix=sx|0, iy=sy|0, p=iy*S+ix,fx=sx-ix,fy=sy-iy;
        const sample=(original[p]*(1-fx)+original[p+1]*fx)*(1-fy)
          +(original[p+S]*(1-fx)+original[p+S+1]*fx)*fy;
        const pigment=sample+(23-sample)*Math.max(smooth((-5-v)/2.6),smooth((v-9)/4));
        texture[420*S+pos]=sourceTone+moving*weight*(base+iris*(pigment-base)-sourceTone);
      }
    };
  }

  // Software triangle rasterizer. Same geometry on low-power Safari and desktop,
  // no dependency on WebGL. Each scan line uses bilinear texture filtering.
  function portrait(canvas,img) {
    const {head,green,blue,coat}=materials(img);
    const aimR=eyes(head,1.10), aimG=eyes(green,.94), aimB=eyes(blue,.88);
    const {xyz,uv,indices}=buildHead();
    const xy=new Float32Array(uv.length);
    const side=canvas.width=canvas.height=targetSize();
    const scale=side/S;
    const ctx=canvas.getContext('2d',{alpha:false});
    const frame=ctx.createImageData(side,side), pixels=new Uint32Array(frame.data.buffer);
    function sample(plane,p,x,y){
      return (plane[p]+x*(plane[p+1]-plane[p]))*(1-y)+(plane[p+S]+x*(plane[p+S+1]-plane[p+S]))*y;
    }
    const step=1/scale;
    for(let y=0;y<side;y++)for(let x=0;x<side;x++){
      pixels[y*side+x]=coat[(y*step|0)*S+(x*step|0)];
    }
    const plate=pixels.slice();

    function triangle(a,b,c) {
      let x0=xy[a],x1=xy[b],x2=xy[c],y0=xy[a+1],y1=xy[b+1],y2=xy[c+1];
      const det=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);
      if(det<=.001)return;
      const du1=uv[b]-uv[a],du2=uv[c]-uv[a],dv1=uv[b+1]-uv[a+1],dv2=uv[c+1]-uv[a+1];
      const ux=(du1*(y2-y0)-du2*(y1-y0))/det,uy=(du2*(x1-x0)-du1*(x2-x0))/det;
      const vx=(dv1*(y2-y0)-dv2*(y1-y0))/det,vy=(dv2*(x1-x0)-dv1*(x2-x0))/det;
      const u0=uv[a]-x0*ux-y0*uy,v0=uv[a+1]-x0*vx-y0*vy;
      let tmp;
      if(y0>y1){tmp=y0;y0=y1;y1=tmp;tmp=x0;x0=x1;x1=tmp}
      if(y1>y2){tmp=y1;y1=y2;y2=tmp;tmp=x1;x1=x2;x2=tmp}
      if(y0>y1){tmp=y0;y0=y1;y1=tmp;tmp=x0;x0=x1;x1=tmp}
      const ab=(x1-x0)/(y1-y0),bc=(x2-x1)/(y2-y1),ac=(x2-x0)/(y2-y0);
      for(let y=Math.max(0,Math.ceil(y0));y<y2;y++){
        const from=x0+(y-y0)*ac, to=y<y1?x0+(y-y0)*ab:x1+(y-y1)*bc;
        const x=Math.ceil(Math.min(from,to)),end=Math.ceil(Math.max(from,to));
        let u=u0+x*ux+y*uy,v=v0+x*vx+y*vy;
        for(let i=y*side+x,last=y*side+end;i<last;i++,u+=ux,v+=vx){
          const k=u|0,l=v|0,p=l*S+k;
          const fu=u-k,fv=v-l;
          const r=sample(head,p,fu,fv);
          if(r>1) {
            const g=sample(green,p,fu,fv), b=sample(blue,p,fu,fv);
            pixels[i]=0xff000000|((b+7)<<16)|((g+5)<<8)|((r+5)|0);
          }
        }
      }
    }

    return (horizontal,vertical,gx,gy)=>{
      aimR(gx,gy);aimG(gx,gy);aimB(gx,gy);
      // The gaze keeps tracking after the neck eases to a stop. A diagonal
      // gesture shares the turn between both axes instead of summing two maxima.
      const h=Math.tanh(horizontal*1.52), v=Math.tanh(vertical*1.48);
      const limit=1/Math.sqrt(1+.48*h*h*v*v);
      const yaw=.16*h*limit, pitch=.087*v*limit, roll=.012*h*limit;
      const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
      const cr=Math.cos(roll),sr=Math.sin(roll);
      for(let i=0,j=0;i<xyz.length;i+=3,j+=2){
        const x=xyz[i]*cy+xyz[i+2]*sy;
        const z=xyz[i+2]*cy-xyz[i]*sy;
        const y=xyz[i+1]*cp+z*sp;
        xy[j]=(633+x*cr-y*sr)*scale;
        xy[j+1]=(500+y*cr+x*sr)*scale;
      }
      pixels.set(plate);
      for(let i=0;i<indices.length;i+=3)triangle(indices[i]*2,indices[i+1]*2,indices[i+2]*2);
      ctx.putImageData(frame,0,0);
    };
  }

  let paint,visible=false,raf=0,last=0;
  let greeted=false;
  // A single, small turn from the name towards the viewer on entry.
  function greet(){
    if(greeted||!paint||!visible||motion.matches||document.hidden)return;
    greeted=true;
    x=-.50;y=-.12;gx=-.52;gy=-.08;
    schedule();
  }
  let x=0,y=0,tx=0,ty=0,gx=0,gy=0;
  function update(time){
    raf=0;
    if(!paint||!visible||document.hidden||cinema?.open)return;
    const dt=clamp(time-last,5,45);
    last=time;
    const follow=(v,t,lag)=>Math.abs(v-t)<.001?t:v+(t-v)*(1-Math.exp(-dt/lag));
    gx=follow(gx,tx,45);gy=follow(gy,ty,45);
    x=follow(x,tx,115);y=follow(y,ty,115);
    paint(x,y,gx,gy);
    if(x!==tx||y!==ty||gx!==tx||gy!==ty)schedule();
  }
  function schedule(){
    if(!raf&&visible&&paint&&!document.hidden&&!cinema?.open)raf=requestAnimationFrame(update);
  }
  function neutral(){
    tx=ty=0;schedule();
  }
  function point(e){
    if(!paint||motion.matches||!e.isPrimary||!visible)return;
    const rect=canvas.getBoundingClientRect();
    tx=clamp((e.clientX-rect.left-rect.width*.504)/(rect.width*.43),-2,2);
    ty=clamp((e.clientY-rect.top-rect.height*.358)/(rect.height*.37),-2,2);
    schedule();
  }
  function init(){
    if(!visible||!photo.naturalWidth||(paint&&targetSize()<=canvas.width*1.18))return;
    try{
      paint=portrait(canvas,photo);
      paint(0,0,0,0);
      trigger.classList.add('is-live');
      greet();
    }catch(error){console.warn('Автор: статичный портрет',error)}
  }
  photo.addEventListener('load',init);
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(visible){init();schedule()}
      else{tx=ty=x=y=gx=gy=0}
    }).observe(root);
  }else{visible=true;init()}
  if('ResizeObserver' in window)new ResizeObserver(init).observe(canvas);
  document.addEventListener('visibilitychange',neutral);
  cinema?.addEventListener('close',neutral);
  motion.addEventListener('change',()=>{
    tx=ty=x=y=gx=gy=0;schedule();
  });
  let drag=null, ignoreTap=false;
  // A press on a stationary portrait and a normal click share the hero player.
  let hold;
  function openCinema(){
    if(cinema.open)return;
    trailer.click();
    if(!cinema.open)location.assign(trigger.href);
  }
  root.addEventListener('pointermove',e=>{
    if(drag&&drag.id===e.pointerId){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8){
        ignoreTap=true;
        clearTimeout(hold);
      }
    }
    if(e.pointerType==='mouse'||drag)point(e);
  },{passive:true});
  root.addEventListener('pointerleave',()=>{if(!drag)neutral()});
  trigger.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey){
      clearTimeout(hold);
      return;
    }
    ignoreTap=false;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,touch:e.pointerType==='touch'};
    trigger.setPointerCapture(e.pointerId);
    if(trailer&&cinema?.showModal){
      clearTimeout(hold);
      hold=setTimeout(()=>{
        if(!drag||ignoreTap||document.hidden||!visible)return;
        ignoreTap=true;
        openCinema();
      },620);
    }
    point(e);
  });
  trigger.addEventListener('dragstart',e=>e.preventDefault());
  trigger.addEventListener('contextmenu',e=>{if(drag&&drag.touch)e.preventDefault()});
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    trigger.addEventListener(name,e=>{
      if(!drag||drag.id!==e.pointerId)return;
      clearTimeout(hold);
      const pressed=drag;
      drag=null;
      if(name==='pointercancel'||Math.hypot(e.clientX-pressed.x,e.clientY-pressed.y)>8)ignoreTap=true;
      if(e.pointerType!=='mouse'||name!=='pointerup')neutral();
    });
  }
  trigger.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Escape'].includes(e.key)||motion.matches)return;
    e.preventDefault();
    tx=e.key==='ArrowRight' ? .9 : e.key==='ArrowLeft' ? -.9 : 0;
    ty=e.key==='ArrowDown' ? .85 : e.key==='ArrowUp' ? -.85 : 0;
    schedule();
  });
  trigger.addEventListener('blur',neutral);
  trigger.addEventListener('click',e=>{
    if(e.detail&&ignoreTap){ignoreTap=false;e.preventDefault();return}
    if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||!cinema?.showModal||!trailer)return;
    e.preventDefault();
    openCinema();
  });
})();
