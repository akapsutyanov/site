(() => {
 'use strict';
 const $=s=>document.querySelector(s);
 const gift=$('#ny-gift'), open=$('.ny-make'), modal=$('#ny-view'),
       image=$('#ny-image'),save=$('.ny-save'),next=$('.ny-next'),share=$('.ny-share'),
       status=$('.ny-message'), close=$('#ny-view .ny-x'), small=matchMedia('(max-width:760px), (min-width:761px) and (max-width:960px) and (orientation:portrait)'),
       motion=matchMedia('(prefers-reduced-motion: reduce)'), mode=new URLSearchParams(location.search).get('gift');
 if(!gift || !modal || !modal.showModal) return;
 const cinemaPhone=matchMedia('(max-width:760px) and (orientation:portrait)');
 const ring=$('#outcomes .dc-orbit');
 function light(x,y){
  ring.style.setProperty('--x',x+'%');
  ring.style.setProperty('--y',y+'%');
 }
 ring.addEventListener('pointermove',ev=>{
   if(motion.matches)return;
   const r=ring.getBoundingClientRect();
   light(10+80*(ev.clientX-r.left)/r.width,10+80*(ev.clientY-r.top)/r.height);
 },{passive:true});
 ring.addEventListener('orbit-turn',e=>{
   if(!motion.matches)light(50+37*Math.sin(e.detail+.2),50-37*Math.cos(e.detail+.2));
 });
 ring.addEventListener('pointerleave',()=>light(58,37));
 const images=[
  {id:'whale',title:'Серебряный кит над заснеженным лесом',lines:[
   ['Пусть в новом году сбудется то,','что пока трудно даже представить.'],
   ['Пусть однажды ты посмотришь вокруг','и узнаешь картинку из своей мечты.'],
   ['Пусть в новом году у тебя будет время','на ту самую большую мечту.']
  ]},
  {id:'film',title:'Новогодняя ёлка из киноплёнки',lines:[
   ['Пусть в новом году будет больше дней,','которые захочется пересмотреть.'],
   ['Пусть в кадре почаще оказываются те,','кого хочется обнять.'],
   ['Пусть в этом году ты наконец снимешь','историю, которую давно носишь в себе.']
  ]},
  {id:'rabbit',title:'Стеклянный заяц на еловой ветке',lines:[
   ['Пусть и через много лет мы будем ждать','эту ночь так же, как в детстве.'],
   ['Пусть чаще звучит «я уже у двери»,','когда так хочется увидеться.'],
   ['Пусть дома горит тёплый свет','и за столом собираются все свои.']
  ]}
 ];
 const pick=n=>Math.floor(Math.random()*n);
 // Сначала показываем три разных сюжета. Между сериями дублей тоже нет.
 let last, deck=[],choices=new Map(),seq=0,file=null,objectURL='',dismissed=false;
 function draw(){
  if(!deck.length){
   deck=images.slice();
   for(let i=deck.length-1;i>0;i--){const j=pick(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}
   if(deck[deck.length-1]===last)deck.push(deck.shift());
  }
  const art=deck.pop();last=art;
  let available=choices.get(art.id);
  if(!available?.length){available=art.lines.slice();choices.set(art.id,available)}
  const [lines]=available.splice(pick(available.length),1);
  return {art,lines};
 }
 const serif='"Cormorant Garamond", Georgia, serif', sans='Montserrat, sans-serif';
 async function makeFile(art,lines,greeting){
  const photo=new Image();
  photo.src='/master/winter/'+art.id+'.webp';
  await Promise.all([photo.decode(),document.fonts.load('italic 400 112px '+serif,greeting),
    document.fonts.load('500 34px '+sans,'Пусть в новом году'),
    document.fonts.load('500 36px '+serif,'2027')]);
  const c=document.createElement('canvas');
  c.width=1080;c.height=1350;
  const ctx=c.getContext('2d',{alpha:false});
  ctx.drawImage(photo,0,0,c.width,c.height);
  const bg=ctx.createLinearGradient(0,825,0,1350);
  bg.addColorStop(0,'rgba(1,4,10,0)');bg.addColorStop(.64,'rgba(3,6,11,.33)');bg.addColorStop(1,'rgba(3,5,10,.5)');
  ctx.fillStyle=bg;ctx.fillRect(0,825,1080,525);
  const ink=ctx.createLinearGradient(100,984,955,1100);
  ['#c2c7d0','#fdfbf5','#e1e3e7','#fffffc','#c4ccd7'].forEach((col,i)=>ink.addColorStop(i/4,col));
  ctx.textAlign='center';ctx.fillStyle=ink;
  const y=art.id==='film'?954:939;
  ctx.font='500 43px '+serif;
  [...'2027'].forEach((d,i)=>ctx.fillText(d,540+(i-1.5)*34,y));
  for (const dir of [-1,1]){
   const line=ctx.createLinearGradient(540+dir*94,0,540+dir*213,0);
   line.addColorStop(0,'#e6e9f4b0');line.addColorStop(1,'#e6e9f400');
   ctx.fillStyle=line;ctx.fillRect(540+dir*94,y-12,dir*119,1.6);
  }
  ctx.fillStyle=ink;ctx.font='italic 400 112px '+serif;
  ctx.fillText(greeting,540,y+128,950);
  ctx.fillStyle='#e2e4e9';
  let fs=35;
  do{ctx.font='500 '+fs+'px '+sans;fs--}while(fs>25&&lines.some(l=>ctx.measureText(l).width>926));
  lines.forEach((s,i)=>ctx.fillText(s,540,y+213+i*51));
  ctx.save();ctx.translate(540,1278);ctx.rotate(-.29);ctx.lineWidth=1.6;ctx.strokeStyle='#c9d2dcd9';
  for(let i=0;i<2;i++){ctx.beginPath();ctx.ellipse(0,0,35,12,i*.58,0,2*Math.PI);ctx.stroke()}
  ctx.beginPath();ctx.arc(-24,9,4,0,Math.PI*2);ctx.fill();ctx.restore();
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));
  if(!blob)throw new Error('PNG');
  return new File([blob],'New-Year-2027-'+art.id+'.png',{type:'image/png'});
 }
 function forget(){
  if(objectURL)URL.revokeObjectURL(objectURL);
  objectURL='';file=null;save.removeAttribute('href');
 }
 async function generate(){
  const rev=++seq,{art,lines}=draw();
  modal.classList.remove('reveal');modal.classList.add('waiting');
  status.textContent='Собираю открытку…';next.disabled=true;share.disabled=true;
  save.removeAttribute('href');
  try{
   const greeting=new Date().getFullYear()>=2027?'С Новым годом!':'С наступающим!';
   const fresh=await makeFile(art,lines,greeting);
   if(rev!==seq)return;
   const url=URL.createObjectURL(fresh);
   image.src=url;
   try{await image.decode()}catch(e){URL.revokeObjectURL(url);throw e}
   if(rev!==seq){URL.revokeObjectURL(url);return}
   forget();file=fresh;objectURL=url;
   save.href=url;save.download=file.name;
   image.hidden=false;
   share.hidden=!(navigator.share && navigator.canShare?.({files:[file]}));
   image.alt=art.title+'. 2027. '+greeting+' '+lines.join(' ');
   status.textContent='';modal.classList.add('reveal');
  }catch(e){
   if(rev!==seq)return;
   forget();image.hidden=true;
   status.textContent='Не удалось собрать открытку. Нажми «Ещё одну».';
  }finally{
   if(rev===seq){next.disabled=false;share.disabled=false;modal.classList.remove('waiting')}
  }
 }
 function showCard(){
   if(modal.open||document.querySelector('dialog[open],.review-lightbox.open,#navMobile.open'))return;
   modal.showModal();close.focus({preventScroll:true});generate();
 }
 function collapse(){
  dismissed=true;gift.classList.add('compact');place();
 }
 const nav=$('nav[data-area]'),burger=$('.nav-burger'),scene=$('#scene'),float=$('#floatingCta');
 function measure(){
  const r=nav.getBoundingClientRect();
  gift.style.setProperty('--nav-bottom',r.bottom+'px');
  if(small.matches){
   const b=burger.getBoundingClientRect();
   gift.style.setProperty('--nav-x',Math.max(14,innerWidth-b.left+2)+'px');
   gift.style.setProperty('--nav-y',(r.top+r.height/2-22)+'px');
  }
  place();
 }
 function place(){
  const narrow=small.matches||innerHeight<=670||innerWidth<=960;
  const r=scene.getBoundingClientRect();
  const compact=cinemaPhone.matches && !document.documentElement.classList.contains("srok") || dismissed || (narrow ? scrollY>84 : scrollY>innerHeight*.85);
  const busy=float.classList.contains('show')||(r.top<innerHeight-65 && r.bottom>innerHeight-150);
  gift.classList.toggle('compact',compact);
  gift.classList.toggle('obscured',busy&&!small.matches);
 }
 let pending=false;
 function queuePlace(){
  if(pending||gift.hidden)return;
  pending=true;requestAnimationFrame(()=>{pending=false;place()});
 }
 function invite(){
  gift.hidden=false;measure();
  if(mode==='open')showCard();
 }
 addEventListener('scroll',queuePlace,{passive:true});
 addEventListener('resize',measure);
 if(window.ResizeObserver)new ResizeObserver(measure).observe(nav);
 new MutationObserver(queuePlace).observe(float,{attributes:true,attributeFilter:['class']});
 $('.ny-make').addEventListener('click',showCard);
 $('#ny-gift .ny-x').addEventListener('click',()=>{collapse();open.focus({preventScroll:true})});
 close.addEventListener('click',()=>modal.close());
 modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
 modal.addEventListener('close',()=>{
  seq++;collapse();image.hidden=true;image.removeAttribute('src');forget();
  open.focus({preventScroll:true})
 });
 next.addEventListener('click',generate);
 share.addEventListener('click',async()=>{
   if(!file)return;
   try{await navigator.share({files:[file]})}
   catch(e){if(e.name!=='AbortError')save.click()}
 });
 if(mode==='open'||mode==='show')invite();else setTimeout(invite,6000);
})();
