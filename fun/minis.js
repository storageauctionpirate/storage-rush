// Storage Rush /fun/ — T4 opening mini-games. Real interaction, three different skills:
//   LOCK CUTTER  : timing (a sweeping needle, a shrinking green zone, the needle reverses after each cut)
//   FLASHLIGHT   : searching (drag the beam through a dark locker and find three hidden tags before the battery dies)
//   TARP LIFT    : pace control (drag up at a steady speed; too fast strains the tarp and rips it)
// A result is a GRADE 0..3. It only ever gives a small earned bonus; failing never blocks the unit. Experienced players can SKIP
// after 3 plays of a kind, and 3 perfects in a row auto-pass the next opening. No real money, no purchases, no random entries.
import {A} from './audio.js';
export const KINDS=['lock','flash','tarp'];
export const INFO={lock:{name:'LOCK CUTTER',tip:'Tap CUT when the needle is in the green zone.'},flash:{name:'FLASHLIGHT PEEK',tip:'Drag the light. Find 3 hidden tags before the battery dies.'},tarp:{name:'TARP LIFT',tip:'Drag UP at a steady pace. Too fast and the tarp rips.'}};
export const BONUS=['No bonus','+0 moves','+1 move','+2 moves and a Rush boost'];
const W=320,Hh=320;
export function mountMinis(c){
 const {G,$,save,toast}=c;
 const st=()=>(G.mini=G.mini||{plays:{lock:0,flash:0,tarp:0},streak:0,perfects:0,skips:0,best:{}});
 let root=null,cv=null,g=null,raf=0,live=null;
 const el=(t,cls,txt)=>{const e=document.createElement(t);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
 function build(){if(root)return;root=el('section','hidden');root.id='mini';const h=el('div','mhead');h.append(el('b','','OPENING'),el('span','',''));const info=el('p','mtip','');const cvs=el('canvas');cvs.id='miniCv';cvs.width=W;cvs.height=Hh;
  const bar=el('div','mbar');bar.append(el('i'));const foot=el('div','mfoot');const cut=el('button','primary','CUT!');cut.id='miniCut';const skip=el('button','secondary','Skip (you know this one)');skip.id='miniSkip';foot.append(cut,skip);
  root.append(h,info,cvs,bar,foot);document.body.appendChild(root);cv=cvs;g=cvs.getContext('2d');}
 const pos=e=>{const r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*Hh/r.height};};
 const rr=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();};
 const ink='#3a2312';
 function lockBody(cx,cy,s,open){g.save();g.translate(cx,cy);g.scale(s,s);g.lineWidth=6;g.strokeStyle=ink;g.lineJoin='round';
  g.beginPath();g.arc(0,-30,34,Math.PI,0);g.lineTo(34,open?-20:-8);g.moveTo(-34,-30);g.lineTo(-34,-8);g.stroke();
  g.fillStyle='#e0b13a';rr(-52,-8,104,80,12);g.fill();g.stroke();g.fillStyle=ink;g.beginPath();g.arc(0,28,9,0,7);g.fill();g.fillRect(-3,32,6,22);g.restore();}
 // ---- game objects: each has update(dt), draw(), done(), grade() ----
 function lockGame(lv){const s={cuts:0,slips:0,tries:0,a:0,dir:1,w:.9,spd:2.2,zone:Math.random()*6.28,flash:0,msg:'',cutFx:0};
  const reset=()=>{s.zone=Math.random()*6.28;};
  s.tap=()=>{s.tries++;const T=Math.PI*2,hit=Math.abs((((s.a-s.zone+Math.PI)%T)+T)%T-Math.PI)<s.w/2;
   if(hit){s.cuts++;s.cutFx=1;s.dir*=-1;s.w=Math.max(.34,s.w-.22);s.spd+=.55;reset();A.lockCut();s.msg='SNIP!';}else{s.slips++;s.flash=1;A.wrong();s.msg='SLIP';}};
  s.update=dt=>{s.a=(s.a+s.dir*s.spd*dt)%(Math.PI*2);s.flash=Math.max(0,s.flash-dt*3);s.cutFx=Math.max(0,s.cutFx-dt*3);};
  s.draw=()=>{g.clearRect(0,0,W,Hh);g.fillStyle='#2b1a10';g.fillRect(0,0,W,Hh);const cx=160,cy=165;
   g.lineWidth=14;g.strokeStyle='#5a3a22';g.beginPath();g.arc(cx,cy,118,0,7);g.stroke();
   g.strokeStyle='#5fe07a';g.lineWidth=14;g.beginPath();g.arc(cx,cy,118,s.zone-s.w/2,s.zone+s.w/2);g.stroke();
   g.save();g.translate(cx,cy);g.rotate(s.a);g.fillStyle=s.flash>0?'#ff4a2a':'#fff6e4';g.strokeStyle=ink;g.lineWidth=3;g.beginPath();g.moveTo(104,-9);g.lineTo(134,0);g.lineTo(104,9);g.closePath();g.fill();g.stroke();g.restore();
   lockBody(cx,cy+8,s.cuts>=3?.9:1,s.cuts>=3);
   for(let i=0;i<3;i++){g.fillStyle=i<s.cuts?'#ffd36b':'#5a3a22';g.strokeStyle=ink;g.lineWidth=3;g.beginPath();g.arc(100+i*60,300,10,0,7);g.fill();g.stroke();}
   if(s.cutFx>0){g.fillStyle='rgba(255,230,140,'+s.cutFx+')';g.font='28px system-ui';g.textAlign='center';g.fillText(s.msg,cx,60);}
   else if(s.msg==='SLIP'&&s.flash>0){g.fillStyle='rgba(255,100,80,'+s.flash+')';g.font='24px system-ui';g.textAlign='center';g.fillText('SLIP',cx,60);}};
  s.progress=()=>s.cuts/3;s.over=()=>s.cuts>=3||s.tries>=9;s.grade=()=>s.cuts<3?0:s.slips===0?3:s.slips===1?2:s.slips<=2?1:0;s.needsCut=true;return s;}
 function flashGame(lv){const s={x:160,y:160,t:0,limit:14,tags:[],lit:0,dragging:false};
  for(let i=0;i<3;i++){let p;do{p={x:40+Math.random()*240,y:50+Math.random()*220};}while(s.tags.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<80));s.tags.push({...p,f:0,k:i});}
  s.down=p=>{s.dragging=true;s.x=p.x;s.y=p.y;A.flashClick();};s.move=p=>{if(s.dragging){s.x=p.x;s.y=p.y;}};s.up=()=>{s.dragging=false;};
  s.update=dt=>{s.t+=dt;if(s.t>=s.limit)return;for(const q of s.tags){if(q.f>=1)continue;const d=Math.hypot(q.x-s.x,q.y-s.y);if(d<46){q.f=Math.min(1,q.f+dt/.35);if(q.f>=1){A.tagFound(q.k);s.lit++;}}else q.f=Math.max(0,q.f-dt*.8);}};
  s.draw=()=>{g.fillStyle='#120b07';g.fillRect(0,0,W,Hh);
   // the unit's back wall: shelf and boxes
   g.fillStyle='#2d1c11';for(let i=0;i<4;i++){rr(14+i*76,40+((i*37)%90),64,70+((i*53)%60),6);g.fill();}
   for(const q of s.tags){const a=q.f;g.save();g.translate(q.x,q.y);g.fillStyle=a>=1?'#ffd36b':'#3d2a1b';g.strokeStyle=a>=1?ink:'#2a1a10';g.lineWidth=3;g.beginPath();g.moveTo(-16,-10);g.lineTo(10,-10);g.lineTo(18,0);g.lineTo(10,10);g.lineTo(-16,10);g.closePath();g.fill();g.stroke();g.fillStyle=a>=1?ink:'#2a1a10';g.beginPath();g.arc(8,0,2.5,0,7);g.fill();g.restore();}
   // darkness with a light cone
   g.save();g.globalCompositeOperation='destination-over';g.restore();
   const gr=g.createRadialGradient(s.x,s.y,6,s.x,s.y,70);gr.addColorStop(0,'rgba(255,240,170,.55)');gr.addColorStop(.6,'rgba(255,220,120,.18)');gr.addColorStop(1,'rgba(255,220,120,0)');g.fillStyle=gr;g.beginPath();g.arc(s.x,s.y,70,0,7);g.fill();
   // reveal items inside beam: redraw tags brighter
   for(const q of s.tags){const d=Math.hypot(q.x-s.x,q.y-s.y);if(d<70||q.f>=1){g.save();g.translate(q.x,q.y);g.globalAlpha=q.f>=1?1:Math.max(0,1-d/70);g.fillStyle='#ffd36b';g.strokeStyle=ink;g.lineWidth=3;g.beginPath();g.moveTo(-16,-10);g.lineTo(10,-10);g.lineTo(18,0);g.lineTo(10,10);g.lineTo(-16,10);g.closePath();g.fill();g.stroke();if(q.f>0&&q.f<1){g.globalAlpha=1;g.strokeStyle='#fff';g.beginPath();g.arc(0,0,22,-1.57,-1.57+6.28*q.f);g.stroke();}g.restore();}}
   g.fillStyle='rgba(0,0,0,.0)';};
  s.progress=()=>1-Math.min(1,s.t/s.limit);s.over=()=>s.lit>=3||s.t>=s.limit;s.grade=()=>s.lit>=3?(s.t<9?3:2):s.lit>=2?1:0;s.needsCut=false;return s;}
 function tarpGame(lv){const s={p:0,speed:0,strain:0,rips:0,t:0,drag:false,lastY:0,lastT:0,rip:0,msg:''};
  s.down=p=>{s.drag=true;s.lastY=p.y;s.lastT=performance.now();};s.up=()=>{s.drag=false;s.speed*=.2;};
  s.move=p=>{if(!s.drag)return;const now=performance.now(),dy=s.lastY-p.y,dt=Math.max(.008,(now-s.lastT)/1000);if(dy>0){s.speed=s.speed*.6+(dy/dt)*.4;s.p=Math.min(1,s.p+dy/230);if(Math.random()<.5)A.tarpPull(Math.min(1,s.speed/450));}s.lastY=p.y;s.lastT=now;};
  s.update=dt=>{s.t+=dt;if(!s.drag)s.speed*=.9;if(s.speed>330){s.strain+=dt*(s.speed-300)/70;}else s.strain=Math.max(0,s.strain-dt*.6);
   if(s.strain>=1){s.strain=0;s.rips++;s.rip=1;s.p=Math.max(0,s.p-.18);s.drag=false;A.tarpRip();}s.rip=Math.max(0,s.rip-dt*2);};
  s.draw=()=>{g.fillStyle='#2b1a10';g.fillRect(0,0,W,Hh);const top=40+s.p*230;
   // the pile under the tarp
   const items=[['#ef7b2c',30,200,70,70],['#4aa7d8',108,215,80,55],['#e0b13a',200,190,70,80],['#9a5a2c',60,150,60,50],['#c9a227',160,150,80,60]];
   for(const [col,x,y,w,h] of items){g.fillStyle=col;g.strokeStyle=ink;g.lineWidth=3;rr(x,y,w,h,8);g.fill();g.stroke();}
   g.fillStyle='#fff6e4';g.beginPath();g.arc(190,172,9,0,7);g.fill();g.stroke();
   // the tarp, peeled upward: its lower edge is at 'top'
   const shake=s.strain*5;g.save();g.translate(Math.sin(s.t*40)*shake,0);g.fillStyle=s.strain>.6?'#d9604a':'#4aa7d8';g.strokeStyle=ink;g.lineWidth=4;g.beginPath();g.moveTo(10,0);g.lineTo(310,0);g.lineTo(310,top);for(let i=0;i<=6;i++)g.lineTo(310-i*50,top+(i%2?10:-4)*(1+s.strain));g.lineTo(10,top);g.closePath();g.fill();g.stroke();
   g.strokeStyle='rgba(255,246,228,.5)';g.lineWidth=2;for(let i=0;i<4;i++){g.beginPath();g.moveTo(30+i*80,6);g.quadraticCurveTo(50+i*80,top/2,30+i*80,top-6);g.stroke();}g.restore();
   // pace gauge
   g.fillStyle='#120b07';rr(20,292,280,16,8);g.fill();const gp=Math.min(1,s.speed/520);g.fillStyle='#5fe07a';g.fillRect(24+280*(90/520),294,280*(210/520),12);g.fillStyle='#ff6a3a';g.fillRect(24+280*(330/520),294,280*(190/520)-8,12);g.fillStyle='#fff6e4';g.fillRect(22+gp*276,290,5,20);
   if(s.rip>0){g.fillStyle='rgba(255,120,90,'+s.rip+')';g.font='26px system-ui';g.textAlign='center';g.fillText('RIP!',160,150);}};
  s.progress=()=>s.p;s.over=()=>s.p>=1;s.grade=()=>s.rips===0?(s.t<7?3:2):s.rips===1?1:0;s.needsCut=false;return s;}
 const MAKE={lock:lockGame,flash:flashGame,tarp:tarpGame};
 const canSkip=k=>st().plays[k]>=3;
 const autoPass=()=>st().streak>=3;
 // play(kind) resolves {grade,skipped,auto}
 function play(kind,o={}){build();const S=st();
  if(navigator.webdriver&&!/minis=1/.test(location.search)&&!o.force)return Promise.resolve({grade:1,skipped:true,kind,auto:true});
  if(autoPass()&&!o.noAuto){S.streak=0;S.skips++;save();if(toast)toast('Perfect streak: opening auto-passed',2000);return Promise.resolve({grade:2,auto:true,kind});}
  return new Promise(res=>{const gm=MAKE[kind](o.level||1);live=gm;root.classList.remove('hidden');root.querySelector('.mhead b').textContent=INFO[kind].name;root.querySelector('.mhead span').textContent='Good: +1 move. Perfect: +2 moves and a Rush boost. Never blocks the unit.';root.querySelector('.mtip').textContent=INFO[kind].tip;
   const cut=$('miniCut'),skip=$('miniSkip');cut.classList.toggle('hidden',!gm.needsCut);skip.classList.toggle('hidden',!canSkip(kind));
   const fill=root.querySelector('.mbar i');let last=performance.now(),ended=false;
   const finish=(sk)=>{if(ended)return;ended=true;cancelAnimationFrame(raf);cleanup();const gr=sk?1:gm.grade();const S2=st();if(!sk){S2.plays[kind]++;if(gr===3){S2.streak++;S2.perfects++;}else S2.streak=0;S2.best[kind]=Math.max(S2.best[kind]||0,gr);}else S2.skips++;save();
     if(!sk){gm.draw();}setTimeout(()=>{root.classList.add('hidden');res({grade:gr,skipped:!!sk,kind});},sk?0:900);};
   const loop=now=>{const dt=Math.min(.05,(now-last)/1000);last=now;if(!ended){gm.update(dt);gm.draw();fill.style.width=Math.round(gm.progress()*100)+'%';if(gm.over())return finish(false);}raf=requestAnimationFrame(loop);};
   const pd=e=>{e.preventDefault();gm.down&&gm.down(pos(e));cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);},pm=e=>{gm.move&&gm.move(pos(e));},pu=()=>{gm.up&&gm.up();};
   const onCut=()=>gm.tap&&gm.tap(),onSkip=()=>finish(true);
   const cleanup=()=>{cv.removeEventListener('pointerdown',pd);cv.removeEventListener('pointermove',pm);cv.removeEventListener('pointerup',pu);cv.removeEventListener('pointercancel',pu);cv.removeEventListener('pointerdown',onCut);cut.removeEventListener('click',onCut);skip.removeEventListener('click',onSkip);};
   cv.addEventListener('pointerdown',pd);cv.addEventListener('pointermove',pm);cv.addEventListener('pointerup',pu);cv.addEventListener('pointercancel',pu);cut.addEventListener('click',onCut);skip.addEventListener('click',onSkip);
   if(kind==='lock')cv.addEventListener('pointerdown',onCut);
   raf=requestAnimationFrame(loop);window.__miniAbort=()=>finish(true);});}
 return {play,canSkip,autoPass,kinds:KINDS,state:st,live:()=>live};
}
