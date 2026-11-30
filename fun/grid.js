// Storage Rush /fun/ — 2D match-3 renderer + animation director for the Locker engine.
// Engine state is the truth; sprites ease toward it (gravity falls with bounce, springy swaps). Juice scales with the chain.
import {R,C,EXTRA_MOVE_CHAIN} from './engine.js';
import {A} from './audio.js';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const INK='#3a2210',DISP='"Luckiest Guy","Arial Black",system-ui,sans-serif';
const PAL=['#d6a35f','#c47a3a','#ffd36b','#5fb4ff','#ff7a8a','#8fe07a'];
const WORDS=['','','NICE!','HOT STREAK!','ON FIRE!','SOLD!','SOLD, SOLD, SOLD!'];
const COMBO={'truck+truck':'DOUBLE HAUL!','crow+truck':'BIG CROSS!','crow+crow':'DEMOLITION!','moving-day':'MOVING DAY!','fork+truck':'TRUCK CONVOY!','fork+crow':'CROWBAR CREW!'};
const rr=(c,x,y,w,h,r)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();};
export class Grid{
  constructor(cv,img,hooks){this.cv=cv;this.x=cv.getContext('2d');this.img=img;this.h=hooks||{};this.spr=new Map();this.dying=[];this.fx=[];this.parts=[];this.floats=[];
    this.cell=40;this.gW=280;this.busy=false;this.sel=null;this.hint=null;this.shakeAmp=0;this.last=performance.now();this.wob=new Map();this.L=null;this.bad=null;this.flash=0;this.finaleT=0;this.hot=null;
    this.attach();}
  layout(){const r=this.cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);this.gW=r.width;this.cv.width=Math.round(r.width*d);this.cv.height=Math.round(r.width*d);this.x.setTransform(d,0,0,d,0,0);this.cell=this.gW/C;}
  load(L,o={}){this.L=L;this.spr.clear();this.dying.length=0;this.fx.length=0;this.parts.length=0;this.floats.length=0;this.sel=null;this.busy=false;this.hint=o.hint||null;this.hot=L.def.hot;this.finaleT=0;this.layout();}
  attach(){const cv=this.cv;let down=null;
    const cellOf=ev=>{const r=cv.getBoundingClientRect(),c=Math.floor((ev.clientX-r.left)/this.cell),q=Math.floor((ev.clientY-r.top)/this.cell);return c>=0&&c<C&&q>=0&&q<R?[q,c]:null;};
    cv.addEventListener('pointerdown',ev=>{A.unlock();if(this.busy||!this.L)return;const p=cellOf(ev);if(!p)return;down={p,x:ev.clientX,y:ev.clientY};cv.setPointerCapture(ev.pointerId);
      if(this.sel&&Math.abs(this.sel[0]-p[0])+Math.abs(this.sel[1]-p[1])===1){const a=this.sel;this.sel=null;down=null;this.swap(a,p);return;}this.sel=p;});
    cv.addEventListener('pointermove',ev=>{if(!down||this.busy)return;const dx=ev.clientX-down.x,dy=ev.clientY-down.y;if(Math.hypot(dx,dy)<this.cell*.35)return;const a=down.p,b=Math.abs(dx)>Math.abs(dy)?[a[0],a[1]+Math.sign(dx)]:[a[0]+Math.sign(dy),a[1]];down=null;this.sel=null;if(b[0]>=0&&b[0]<R&&b[1]>=0&&b[1]<C)this.swap(a,b);});
    cv.addEventListener('pointerup',()=>{down=null;});}
  // ---------- animation helpers ----------
  addFx(dur,fn,delay=0){this.fx.push({t0:performance.now()+delay,dur,fn});}
  burst(x,y,n,cols,sp=1,size=1){for(let i=0;i<n&&this.parts.length<260;i++){const a=Math.random()*6.283,v=(.5+Math.random())*sp*this.cell*3;this.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-this.cell*1.2,life:.45+Math.random()*.4,age:0,col:cols[i%cols.length],s:(3+Math.random()*4)*size,rot:Math.random()*6});}}
  float(text,x,y,size,col='#fff3d6',dur=900){this.floats.push({text,x,y,t0:performance.now(),dur,size,col});}
  doShake(a){this.shakeAmp=Math.max(this.shakeAmp,a);}
  centre(i){return {x:(i[1]+.5)*this.cell,y:(i[0]+.5)*this.cell};}
  settled(max=1400){return new Promise(res=>{const t0=performance.now();const tick=()=>{let rest=true;this.spr.forEach(s=>{if(Math.abs(s.x-s.tc)>.03||Math.abs(s.y-s.tr)>.03||Math.abs(s.vy)>.6)rest=false;});if(rest||performance.now()-t0>max)res();else setTimeout(tick,28);};tick();});}
  // ---------- one player move ----------
  async swap(a,b){if(this.busy||!this.L)return;this.busy=true;const L=this.L;this.hint=null;const r=L.swap(a,b);
    if(!r.ok){A.bad();this.bad={a,b,t:performance.now()};await wait(240);this.busy=false;return;}
    A.swap();if(this.h.moved)this.h.moved(r);
    if(r.kind==='combo'){const nm=COMBO[r.combo]||'COMBO!';A.combo();this.flash=1;this.doShake(14);this.float(nm,this.gW/2,this.gW*.45,this.cell*.95,'#ffd36b',1500);L.stats.comboName=nm;await wait(160);}
    else await wait(110);
    const out=await this.resolve();this.busy=false;if(this.h.after)this.h.after(out);return out;}
  async resolve(){const L=this.L;let chain=0;
    for(let g=0;g<60;g++){const ev=L.step();if(!ev)break;chain++;await this.animStep(ev,chain);const gr=L.gravity();if(gr.spawns.length||gr.moves.length)await this.settled();else await wait(30);}
    if(chain>=EXTRA_MOVE_CHAIN&&L.extra<3){L.extra++;L.moves++;this.float('+1 MOVE!',this.gW/2,this.gW*.62,this.cell*.7,'#9be27f',1100);A.coin();}
    L.stats.maxChain=Math.max(L.stats.maxChain,chain);let stuck=false,shook=false;
    if(!L.goalsMet()&&L.moves>0&&!L.hasMove()){if(L.shake()){shook=true;A.shake();this.doShake(8);this.float('SHAKE THE SHELVES',this.gW/2,this.gW*.5,this.cell*.55,'#fff3d6',1100);this.spr.forEach(s=>{s.vy=-4;});await wait(520);}else stuck=true;}
    if(this.h.progress)this.h.progress();return {chain,stuck,shook};}
  async animStep(ev,chain){const L=this.L,now=performance.now(),cs=this.cell;const dt=Math.max(110,240-chain*22);
    const reveals=[];let cx=0,cy=0;
    // spawned specials flash first (they stay on the board)
    ev.spawned.forEach(s=>{A.make(s.sp);const p=this.centre([s.r,s.c]);this.ring(p.x,p.y,cs*1.3,'#ffffff');this.burst(p.x,p.y,10,['#fff3d6','#ffd36b'],.9);const sp=this.spr.get(s.tile.id);if(sp)sp.pop=1;this.float(s.sp==='truck'?'HAND TRUCK':s.sp==='crow'?'CROWBAR':'FORKLIFT',p.x,p.y-cs*.5,cs*.36,'#fff3d6',900);});
    // specials firing: the show
    ev.fired.forEach((f,i)=>{this.fireFx(f,ev,i);});
    // cleared pieces pop
    const big=ev.cleared.length>=6;
    ev.cleared.forEach(c=>{const s=this.spr.get(c.tile.id);const x=s?s.x:c.c,y=s?s.y:c.r;this.dying.push({t:c.tile.t,x,y,t0:now+(c.src==='blast'?30:0),sp:c.tile.sp,k:c.tile.k});this.spr.delete(c.tile.id);
      const p={x:(x+.5)*cs,y:(y+.5)*cs};this.burst(p.x,p.y,chain>=3?6:3,[PAL[c.tile.t]||'#fff',"#fff3d6"],.6+chain*.1,.8);cx+=p.x;cy+=p.y;});
    if(this.h.fly)this.h.fly(ev.cleared.map(c=>{const s=this.dying.find(d=>d&&0);return {t:c.tile.t,x:c.c,y:c.r};}));
    if(this.h.stepped)this.h.stepped(ev,chain);
    if(ev.cleared.length){const mult=Math.min(chain,5);L.salvage+=ev.cleared.reduce((s,c)=>s+(c.tile.t===L.def.hot?3:1),0)*mult;}
    ev.webs.forEach(w=>{A.web();const p=this.centre([w.r,w.c]);this.burst(p.x,p.y,8,['#ffffff','#dfe8ee'],.6);this.ring(p.x,p.y,cs*.8,'#ffffff');});
    ev.hits.forEach(h=>{this.wob.set(h.tile.id,performance.now());if(h.kind==='crate')A.crate(h.hp);else A.tape();const p=this.centre([h.r,h.c]);this.burst(p.x,p.y,5,h.kind==='crate'?['#6b3f1e','#2b2623']:['#cf9a5d','#f1e2b0'],.7);});
    ev.broken.forEach(b=>{if(b.kind==='crate')A.crate(0);else A.tape();const p=this.centre([b.r,b.c]);this.burst(p.x,p.y,14,b.kind==='crate'?['#6b3f1e','#2b2623','#ffcf5a']:['#cf9a5d','#f1e2b0'],1.1,1.2);this.ring(p.x,p.y,cs*1.1,'#ffcf5a');this.spr.delete(b.tile.id);if(b.find)reveals.push({find:b.find,kind:b.kind,r:b.r,c:b.c});});
    ev.digs.forEach(d=>{const p=this.centre([d.r,d.c]);A.dust();this.burst(p.x,p.y,d.revealed?12:5,['#f3e6c4','#e0cfa2','#ffffff'],.7);if(d.revealed&&d.find)reveals.push({find:d.find,kind:'dust',r:d.r,c:d.c});});
    // sound + chain feedback: ordinary stays quiet, chains escalate
    A.pop(chain,ev.cleared.length);if(chain>=2){A.chainWord(chain);const w=WORDS[Math.min(chain,WORDS.length-1)];this.float(w,this.gW/2,this.gW*(.38+Math.min(chain,6)*.02),cs*(.5+Math.min(chain,6)*.1),chain>=5?'#ffd36b':'#fff3d6',1100);this.doShake(chain>=3?2+chain*1.3:0);if(chain>=5){this.flash=.7;if(this.h.bigChain)this.h.bigChain(chain);}}
    if(ev.fired.length)this.doShake(5+ev.fired.length*2);
    if(this.h.progress)this.h.progress();
    await wait(dt+(ev.fired.length?150:0));
    for(const rv of reveals){this.spotlight=rv;if(this.h.reveal)await this.h.reveal(rv);this.spotlight=null;}}
  ring(x,y,r,col){this.addFx(380,(k,c)=>{c.strokeStyle=col;c.globalAlpha=1-k;c.lineWidth=5*(1-k)+1;c.beginPath();c.arc(x,y,r*(.2+k*.9),0,7);c.stroke();c.globalAlpha=1;});}
  fireFx(f,ev,i){const cs=this.cell,p=this.centre([f.r,f.c]);A.fire(f.sp);this.burst(p.x,p.y,16,['#fff3d6','#ffd36b','#ff8a2a'],1.3,1.2);
    if(f.sp==='truck'){const h=f.dir==='h';this.addFx(420,(k,c)=>{const e=k;c.save();c.globalAlpha=1-k*.7;c.fillStyle='rgba(255,243,214,.85)';if(h)c.fillRect(0,p.y-cs*.4,this.gW,cs*.8);else c.fillRect(p.x-cs*.4,0,cs*.8,this.gW);c.restore();
        const px=h?(e*1.2-.1)*this.gW:p.x,py=h?p.y:(e*1.2-.1)*this.gW;this.drawIcon(c,'truck',px,py,cs*1.1,h?0:1);});}
    else if(f.sp==='crow'){this.doShake(10);this.addFx(480,(k,c)=>{c.save();c.globalAlpha=1-k*.8;c.fillStyle='rgba(255,120,90,.85)';const w=cs*.9*(1-k*.4);c.fillRect(0,p.y-w/2,this.gW,w);c.fillRect(p.x-w/2,0,w,this.gW);c.restore();});this.ring(p.x,p.y,cs*3,'#ff7a5a');}
    else if(f.sp==='fork'){this.flash=Math.max(this.flash,.55);const tg=ev.cleared.filter(c=>c.tile.t===f.target||f.target==null).slice(0,30);this.addFx(520,(k,c)=>{c.save();c.strokeStyle='rgba(255,230,120,'+(1-k)+')';c.lineWidth=4*(1-k)+1;tg.forEach(t=>{const q=this.centre([t.r,t.c]);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x+(q.x-p.x)*Math.min(1,k*3),p.y+(q.y-p.y)*Math.min(1,k*3));c.stroke();});c.restore();});this.ring(p.x,p.y,cs*4,'#ffd36b');}}
  // ---------- finale ----------
  async finale(){const L=this.L,cs=this.cell;this.busy=true;A.finale();this.flash=1;this.finaleT=performance.now();this.float('UNIT SOLD OUT!',this.gW/2,this.gW*.42,cs*1.05,'#ffd36b',1900);this.doShake(10);
    await wait(700);let spare=Math.min(L.moves,7),n=0,bonus=0;
    while(spare>0){const cand=[];L.each((t,r,c)=>{if(t.k==='item'&&!t.sp&&!t.web)cand.push([r,c,t]);});if(!cand.length)break;
      const [r,c,t]=cand[Math.floor(Math.random()*cand.length)];t.sp=n%2?'crow':'truck';t.dir=Math.random()<.5?'h':'v';t.fired=false;const sp=this.spr.get(t.id);if(sp)sp.pop=1;A.make(t.sp);
      this.ring((c+.5)*cs,(r+.5)*cs,cs*1.2,'#fff3d6');L.moves--;spare--;n++;if(this.h.progress)this.h.progress();await wait(210);
      L.armed=[r*C+c];const before=L.salvage;let chain=n;const ev=L.step();if(ev){await this.animStep(ev,Math.min(6,n+1));const gr=L.gravity();if(gr.spawns.length||gr.moves.length)await this.settled(800);}bonus+=L.salvage-before;}
    // the crew sweeps whatever is left, row by row
    const dug0=L.finds.length;const left=L.sweepAll();const now=performance.now();left.forEach((o,i)=>{const s=this.spr.get(o.tile.id);const x=s?s.x:o.c,y=s?s.y:o.r;this.dying.push({t:o.tile.t,x,y,t0:now+i*28,sp:o.tile.sp,k:'item'});this.spr.delete(o.tile.id);setTimeout(()=>{this.burst((x+.5)*cs,(y+.5)*cs,3,[PAL[o.tile.t]||'#fff','#fff3d6'],.6,.8);},i*28);});
    L.salvage+=left.length;if(left.length)A.finale();await wait(Math.min(1200,300+left.length*28));
    const newFinds=L.finds.slice(dug0);for(const f of newFinds){if(this.h.reveal)await this.h.reveal({find:f,kind:'dust',r:3,c:3});}
    this.confetti();await wait(900);this.busy=false;return {bonus,swept:left.length};}
  confetti(){const cs=this.cell;for(let i=0;i<110;i++)this.parts.push({x:Math.random()*this.gW,y:-10-Math.random()*this.gW*.4,vx:(Math.random()-.5)*cs*3,vy:cs*(1+Math.random()*2.5),life:2.2,age:0,col:['#ffd36b','#e8691a','#4fb04a','#3d8de0','#ff7a8a','#fff3d6'][i%6],s:4+Math.random()*5,rot:Math.random()*6,conf:1});}
  // ---------- drawing ----------
  drawIcon(c,kind,x,y,s,vert){c.save();c.translate(x,y);if(vert)c.rotate(Math.PI/2);
    if(kind==='truck'){const im=this.img.dolly;if(im&&im.complete)c.drawImage(im,-s/2,-s/2,s,s);else{c.fillStyle='#4a6a8a';c.fillRect(-s*.3,-s*.1,s*.6,s*.2);}}
    else if(kind==='crow'){c.rotate(-.7);c.lineCap='round';c.lineJoin='round';c.strokeStyle=INK;c.lineWidth=s*.2;c.beginPath();c.moveTo(-s*.32,s*.12);c.lineTo(s*.28,s*.12);c.quadraticCurveTo(s*.42,s*.12,s*.4,-s*.05);c.stroke();c.strokeStyle='#e0382a';c.lineWidth=s*.11;c.stroke();c.strokeStyle='#ff8a7a';c.lineWidth=s*.03;c.beginPath();c.moveTo(-s*.28,s*.09);c.lineTo(s*.2,s*.09);c.stroke();}
    else if(kind==='fork'){c.lineJoin='round';c.lineCap='round';c.strokeStyle=INK;c.lineWidth=s*.07;c.fillStyle='#ffc21a';rr(c,-s*.34,-s*.06,s*.46,s*.3,s*.05);c.fill();c.stroke();c.fillStyle='#ffe27a';rr(c,-s*.26,-s*.28,s*.24,s*.24,s*.04);c.fill();c.stroke();
      c.strokeStyle=INK;c.lineWidth=s*.09;c.beginPath();c.moveTo(s*.2,-s*.34);c.lineTo(s*.2,s*.28);c.stroke();c.strokeStyle='#d8dde2';c.lineWidth=s*.05;c.stroke();c.strokeStyle=INK;c.lineWidth=s*.08;c.beginPath();c.moveTo(s*.2,s*.2);c.lineTo(s*.46,s*.2);c.moveTo(s*.2,s*.08);c.lineTo(s*.46,s*.08);c.stroke();
      c.fillStyle='#2b2623';[-.22,.04].forEach(wx=>{c.beginPath();c.arc(s*wx,s*.27,s*.09,0,7);c.fill();});}
    c.restore();}
  drawTile(c,t,x,y,s,now,r,col){const px=x*s,py=y*s;const k=t.k;
    if(k==='tape'){c.save();c.translate(px+s/2,py+s/2);const w=s*.8;c.fillStyle='#cf9a5d';c.strokeStyle=INK;c.lineWidth=3;rr(c,-w/2,-w/2,w,w,6);c.fill();c.stroke();c.fillStyle='rgba(0,0,0,.12)';c.fillRect(-w/2+3,w*.1,w-6,w*.38-3);c.fillStyle='#f3e4b2';c.strokeStyle='rgba(58,34,16,.5)';c.lineWidth=1.5;c.fillRect(-w*.09,-w/2,w*.18,w);c.strokeRect(-w*.09,-w/2,w*.18,w);c.fillRect(-w/2,-w*.09,w,w*.18);c.strokeRect(-w/2,-w*.09,w,w*.18);if(t.find)this.glint(c,-w*.3,-w*.3,s*.12,now);c.restore();return;}
    if(k==='crate'){c.save();c.translate(px+s/2,py+s/2);const w=s*.86;c.fillStyle='#6b3f1e';c.strokeStyle=INK;c.lineWidth=3.5;rr(c,-w/2,-w/2,w,w,6);c.fill();c.stroke();c.strokeStyle='#4a2a12';c.lineWidth=2;for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(-w/2+3,i*w*.3);c.lineTo(w/2-3,i*w*.3);c.stroke();}
      c.fillStyle='#2b2623';c.fillRect(-w/2,-w*.42,w,w*.12);c.fillRect(-w/2,w*.3,w,w*.12);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{c.fillStyle='#8a8f96';c.beginPath();c.arc(a*w*.4,b*w*.36,s*.04,0,7);c.fill();});
      c.save();if(t.hp<2)c.rotate(.35);c.fillStyle='#ffcf5a';c.strokeStyle=INK;c.lineWidth=2.5;rr(c,-s*.14,-s*.06,s*.28,s*.24,4);c.fill();c.stroke();c.beginPath();c.arc(0,-s*.06,s*.1,Math.PI,0);c.lineWidth=3.5;c.stroke();c.fillStyle=INK;c.beginPath();c.arc(0,s*.05,s*.035,0,7);c.fill();c.restore();
      if(t.hp<2){c.strokeStyle='#ffd9a0';c.lineWidth=2;c.beginPath();c.moveTo(-w*.1,-w/2);c.lineTo(w*.02,-w*.15);c.lineTo(-w*.12,w*.1);c.lineTo(w*.05,w/2);c.stroke();}
      if(t.find)this.glint(c,-w*.32,-w*.32,s*.12,now);c.restore();return;}
    // item
    const im=this.img[t.t<0?0:t.t];const sc=.92;c.save();c.translate(px+s/2,py+s/2);
    if(t.sp){const g=.5+.5*Math.sin(now/180+t.id);const colr=t.sp==='crow'?'255,90,60':t.sp==='fork'?'255,210,60':'110,190,255';c.fillStyle='rgba('+colr+','+(.28+g*.25)+')';c.beginPath();c.arc(0,0,s*(.5+g*.05),0,7);c.fill();c.strokeStyle='rgba('+colr+',.95)';c.lineWidth=3;c.stroke();}
    if(t.sp!=='fork'&&im&&im.complete)c.drawImage(im,-s*sc/2,-s*sc/2,s*sc,s*sc);
    if(t.sp){this.drawIcon(c,t.sp,0,s*.02,s*.74,t.sp==='truck'&&t.dir==='v');if(t.sp==='truck'){c.fillStyle='#fff';c.strokeStyle=INK;c.lineWidth=2;const v=t.dir==='v';[-1,1].forEach(q=>{c.beginPath();if(v){c.moveTo(0,q*s*.44);c.lineTo(-s*.1,q*s*.34);c.lineTo(s*.1,q*s*.34);}else{c.moveTo(q*s*.44,0);c.lineTo(q*s*.34,-s*.1);c.lineTo(q*s*.34,s*.1);}c.closePath();c.fill();c.stroke();});}}
    if(L_hot(this,t)){c.fillStyle='#ffcf5a';c.strokeStyle=INK;c.lineWidth=2;c.beginPath();c.arc(s*.3,-s*.3,s*.16,0,7);c.fill();c.stroke();c.fillStyle=INK;c.font=(s*.2)+'px '+DISP;c.textAlign='center';c.textBaseline='middle';c.fillText('x3',s*.3,-s*.29);}
    if(t.web){c.strokeStyle='rgba(255,255,255,.95)';c.lineWidth=1.6;const w=s*.46;for(let i=0;i<8;i++){const a=i/8*6.283;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*w,Math.sin(a)*w);c.stroke();}[.28,.5,.75].forEach(q=>{c.beginPath();for(let i=0;i<=8;i++){const a=i/8*6.283,rd=w*q*(i%2?.88:1);c.lineTo(Math.cos(a)*rd,Math.sin(a)*rd);}c.closePath();c.stroke();});c.strokeStyle='rgba(58,34,16,.45)';c.lineWidth=.8;c.beginPath();c.arc(0,0,w*.5,0,7);c.stroke();}
    c.restore();}
  glint(c,x,y,r,now){const a=.55+.45*Math.sin(now/230+x);c.save();c.translate(x,y);c.rotate(now/900);c.fillStyle='rgba(255,226,110,'+a+')';c.strokeStyle='rgba(58,34,16,.6)';c.lineWidth=1;c.beginPath();for(let i=0;i<8;i++){const rd=i%2?r*.38:r;const an=i/8*6.283;c.lineTo(Math.cos(an)*rd,Math.sin(an)*rd);}c.closePath();c.fill();c.stroke();c.restore();}
  draw(now){const L=this.L;if(!L)return;const c=this.x,s=this.cell,dt=Math.min(.1,(now-this.last)/1000);this.last=now;
    // sync sprites to engine
    const newN=new Array(C).fill(0);for(let r=0;r<R;r++)for(let q=0;q<C;q++){const t=L.g[r][q];if(!t)continue;let sp=this.spr.get(t.id);if(!sp){sp={x:q,y:-1.3-newN[q]++*.9,vy:0,tr:r,tc:q,pop:0,t};this.spr.set(t.id,sp);}sp.t=t;sp.tr=r;sp.tc=q;}
    this.spr.forEach((sp,id)=>{let found=false;const t=sp.t;if(L.g[sp.tr]&&L.g[sp.tr][sp.tc]===t)found=true;if(!found)this.spr.delete(id);});
    this.spr.forEach(sp=>{sp.x+=(sp.tc-sp.x)*Math.min(1,16*dt);const dy=sp.tr-sp.y;if(dy>.002){sp.vy+=62*dt;sp.y+=sp.vy*dt;if(sp.y>=sp.tr){sp.y=sp.tr;if(sp.vy>7){sp.vy=-sp.vy*.2;}else sp.vy=0;}}else{sp.y+=dy*Math.min(1,18*dt);sp.vy=0;}sp.pop=Math.max(0,sp.pop-dt*3.2);});
    // shake
    this.shakeAmp*=Math.pow(.02,dt);if(this.shakeAmp<.2)this.shakeAmp=0;this.cv.style.transform=this.shakeAmp?`translate(${(Math.random()-.5)*this.shakeAmp}px,${(Math.random()-.5)*this.shakeAmp}px)`:'';
    c.clearRect(0,0,this.gW,this.gW);
    for(let r=0;r<R;r++)for(let q=0;q<C;q++){if(L.hole[r][q]){c.fillStyle='#24160b';c.fillRect(q*s,r*s,s,s);c.fillStyle='rgba(0,0,0,.35)';c.fillRect(q*s,r*s,s,s*.18);continue;}c.fillStyle=(r+q)%2?'#7a5230':'#6d4829';c.fillRect(q*s,r*s,s,s);
      const d=L.dust[r][q];if(d){c.save();c.fillStyle=d.hp>1?'#e2d0a4':'#f4e8c8';c.strokeStyle='rgba(58,34,16,.55)';c.lineWidth=2;rr(c,q*s+2,r*s+2,s-4,s-4,7);c.fill();c.stroke();c.strokeStyle='rgba(120,90,50,.28)';c.lineWidth=1.5;c.beginPath();c.moveTo(q*s+6,r*s+s*.3);c.lineTo(q*s+s*.55,r*s+6);c.moveTo(q*s+s*.4,r*s+s-6);c.lineTo(q*s+s-6,r*s+s*.45);c.stroke();
        if(d.hp>1){c.strokeStyle='rgba(120,90,50,.5)';c.setLineDash([4,3]);rr(c,q*s+6,r*s+6,s-12,s-12,5);c.stroke();c.setLineDash([]);}c.restore();}}
    // hint
    if(this.hint&&!this.busy){const a=.5+.5*Math.sin(now/200);c.save();c.strokeStyle=`rgba(255,226,110,${.4+a*.6})`;c.lineWidth=4;[this.hint.a,this.hint.b].forEach(p=>rr(c,p[1]*s+3,p[0]*s+3,s-6,s-6,8)&&c.stroke());c.restore();}
    // sprites
    this.spr.forEach(sp=>{const t=sp.t;let ox=0,oy=0,sc=1+sp.pop*.35;
      if(this.bad&&now-this.bad.t<240){const k=Math.sin((now-this.bad.t)/240*Math.PI)*.2;if(t===L.at(...this.bad.a)){ox=(this.bad.b[1]-this.bad.a[1])*k;oy=(this.bad.b[0]-this.bad.a[0])*k;}if(t===L.at(...this.bad.b)){ox=(this.bad.a[1]-this.bad.b[1])*k;oy=(this.bad.a[0]-this.bad.b[0])*k;}}
      const w=this.wob.get(t.id);if(w&&now-w<260){ox+=Math.sin((now-w)/22)*.06;}
      if(this.sel&&this.sel[0]===sp.tr&&this.sel[1]===sp.tc){sc*=1.1;c.fillStyle='rgba(255,243,196,.4)';rr(c,sp.x*s+2,sp.y*s+2,s-4,s-4,8);c.fill();}
      c.save();c.translate((sp.x+ox+.5)*s,(sp.y+oy+.5)*s);c.scale(sc,sc);c.translate(-(sp.x+ox+.5)*s,-(sp.y+oy+.5)*s);this.drawTile(c,t,sp.x+ox,sp.y+oy,s,now);c.restore();});
    // treasure glints sit on top so you can see what hides under the dust
    for(let r=0;r<R;r++)for(let q=0;q<C;q++){const d=L.dust[r][q];if(d&&d.find)this.glint(c,(q+.8)*s,(r+.2)*s,s*.16,now);}
    if(this.hint&&!this.busy){const A_=this.centre(this.hint.a),B_=this.centre(this.hint.b);c.save();c.fillStyle='#fff3d6';c.strokeStyle=INK;c.lineWidth=4;c.lineJoin='round';const mx=(A_.x+B_.x)/2,my=(A_.y+B_.y)/2+Math.sin(now/180)*3;c.font=(s*.5)+'px '+DISP;c.textAlign='center';c.textBaseline='middle';c.strokeText('SWAP',mx,my);c.fillText('SWAP',mx,my);c.restore();}
    // dying pieces
    for(let i=this.dying.length-1;i>=0;i--){const d=this.dying[i],k=(now-d.t0)/230;if(k>1){this.dying.splice(i,1);continue;}if(k<0)continue;const im=this.img[d.t<0?0:d.t];c.save();c.globalAlpha=1-k;c.translate((d.x+.5)*s,(d.y+.5)*s);c.scale(1+k*.35,1+k*.35);c.rotate(k*.5);if(im&&im.complete)c.drawImage(im,-s*.46,-s*.46,s*.92,s*.92);c.restore();}
    // fx
    for(let i=this.fx.length-1;i>=0;i--){const f=this.fx[i],k=(now-f.t0)/f.dur;if(k>1){this.fx.splice(i,1);continue;}if(k<0)continue;f.fn(k,c);}
    // particles
    for(let i=this.parts.length-1;i>=0;i--){const p=this.parts[i];p.age+=dt;if(p.age>p.life){this.parts.splice(i,1);continue;}p.vy+=this.cell*(p.conf?1.2:9)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=dt*8;c.save();c.globalAlpha=Math.min(1,(p.life-p.age)*3);c.translate(p.x,p.y);c.rotate(p.rot);c.fillStyle=p.col;c.strokeStyle=INK;c.lineWidth=1;c.fillRect(-p.s/2,-p.s/2,p.s,p.s*(p.conf?.6:1));c.restore();}
    // floaters
    for(let i=this.floats.length-1;i>=0;i--){const f=this.floats[i],k=(now-f.t0)/f.dur;if(k>1){this.floats.splice(i,1);continue;}const pop=k<.18?(.5+(k/.18)*.65):k<.3?1.15-((k-.18)/.12)*.15:1;c.save();c.globalAlpha=k>.7?(1-k)/.3:1;c.translate(f.x,f.y-k*s*.6);c.scale(pop,pop);c.font=f.size+'px '+DISP;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.strokeStyle=INK;c.lineWidth=Math.max(4,f.size*.18);c.strokeText(f.text,0,0);c.fillStyle=f.col;c.fillText(f.text,0,0);c.restore();}
    if(this.flash>0){c.fillStyle=`rgba(255,246,214,${this.flash*.55})`;c.fillRect(0,0,this.gW,this.gW);this.flash=Math.max(0,this.flash-dt*2.6);}
  }
}
function L_hot(g,t){return g.hot!=null&&t.k==='item'&&!t.sp&&t.t===g.hot;}
