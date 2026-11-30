// Storage Rush /fun/ — Lucky Locker rebuild (T3). Original symbols, reel anticipation, near-miss tease (visual only: the result is drawn
// BEFORE the spin and never changed), earned bonus rounds (Pick-a-Crate, Free Spins with sticky wilds) and a coin jackpot ladder.
// Entries are EARNED only. Nothing here is sold, and nothing here costs real money. Coins are game cash.
import {A} from './audio.js';
import {Music} from './music.js';
const S=76; // symbol cell height (css .sy)
const ink='#3a2312';
const svg=b=>`<svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true" stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${b}</svg>`;
export const SYMS=[
 {k:'lock',name:'Padlock',w:5,svg:svg('<path d="M20 28V20a12 12 0 0 1 24 0v8" fill="none" stroke-width="5"/><rect x="12" y="28" width="40" height="28" rx="6" fill="#e0b13a"/><circle cx="32" cy="40" r="4.5" fill="'+ink+'"/><path d="M32 42v8" stroke-width="4"/>')},
 {k:'key',name:'Key',w:3.4,svg:svg('<circle cx="19" cy="22" r="11" fill="#f2d25f"/><circle cx="19" cy="22" r="4" fill="#fff6e4"/><path d="M27 30l24 24M41 44l6-6M47 50l5-5" fill="none" stroke-width="6"/>')},
 {k:'gavel',name:'Gavel',w:2.4,svg:svg('<rect x="10" y="12" width="30" height="16" rx="4" fill="#b46a34" transform="rotate(35 25 20)"/><path d="M32 30l20 20" stroke-width="6" fill="none"/><rect x="8" y="50" width="30" height="8" rx="3" fill="#d9a066"/>')},
 {k:'tarp',name:'Tarp',w:1.8,svg:svg('<path d="M6 16c10-6 14 6 26 0s16 6 26 0v34c-10 6-14-6-26 0S16 56 6 50z" fill="#4aa7d8"/><circle cx="13" cy="24" r="2.5" fill="#fff6e4"/><circle cx="51" cy="24" r="2.5" fill="#fff6e4"/><circle cx="13" cy="42" r="2.5" fill="#fff6e4"/><circle cx="51" cy="42" r="2.5" fill="#fff6e4"/><path d="M14 33c12 4 24-4 36 0" fill="none" stroke="#fff6e4" stroke-width="2.5"/>')},
 {k:'truck',name:'Truck',w:1.2,svg:svg('<rect x="4" y="14" width="34" height="28" rx="4" fill="#ef7b2c"/><path d="M38 24h10l9 9v9H38z" fill="#f2d25f"/><circle cx="16" cy="46" r="7" fill="#6b5a4c"/><circle cx="46" cy="46" r="7" fill="#6b5a4c"/><circle cx="16" cy="46" r="2.5" fill="#fff6e4" stroke="none"/><circle cx="46" cy="46" r="2.5" fill="#fff6e4" stroke="none"/>')},
 {k:'chest',name:'Crown Chest',w:1,wild:true,svg:svg('<path d="M14 24l5-9 6 6 7-10 7 10 6-6 5 9z" fill="#f2d25f"/><path d="M8 34a24 12 0 0 1 48 0v22H8z" fill="#9a5a2c"/><path d="M8 34h48M8 44h48" fill="none"/><rect x="26" y="38" width="12" height="12" rx="3" fill="#f2d25f"/><circle cx="32" cy="44" r="2" fill="'+ink+'" stroke="none"/>')}
];
const BY={};SYMS.forEach(s=>BY[s.k]=s);
const WT=SYMS.reduce((a,x)=>a+x.w,0);
const pickSym=rnd=>{let r=rnd()*WT;for(const s of SYMS){if((r-=s.w)<0)return s;}return SYMS[0];};
// pure evaluation of one payline: chest is wild. Returns the best result kind.
export function evalLine(a){const wild=a.filter(x=>x.wild).length,rest=a.filter(x=>!x.wild);
 if(wild===3)return {k:'chest',three:true};
 const same=rest.length>0&&rest.every(x=>x.k===rest[0].k);if(same&&rest.length+wild===3)return {k:rest[0].k,three:true};
 const c={};rest.forEach(x=>c[x.k]=(c[x.k]||0)+1);if(Object.values(c).some(n=>n>=2)||(wild>=1&&rest.length))return {k:'pair'};return {k:'none'};}
// would a third matching symbol complete a line? (reels 0 and 1 are "live")
export const live=(a,b)=>{if(a.wild&&b.wild)return true;if(a.wild||b.wild)return true;return a.k===b.k;};
export const RUNGS=[{n:'MINI',x:2,w:55},{n:'MINOR',x:5,w:30},{n:'MAJOR',x:15,w:12},{n:'GRAND',x:0,w:3}];

export function mountSlots(c){
 const {G,$,modal,closeModal,handlers,rnd,raw,EC,PE,fmt,hud,save,sfx,S3,IT,itemOf,addToTruck,MAX_ROLLS,label,toast,DEV}=c;
 const sl=()=>(G.slot=G.slot||{pool:0,pips:0,bonuses:0,jackpots:0,best:0,spins:0});
 const unit=()=>EC.nice(PE.slot.coin*raw());
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const cell=s=>`<div class="sy">${s.svg}</div>`;
 const strip=(a,b,fill)=>`<div class="rs">${[a,b,fill].map(cell).join('')}</div>`;
 const pay=()=>{const u=unit();return [['lock','3x',fmt(Math.max(1,EC.nice(PE.slot.coin*raw())))],['key','3x',fmt(EC.nice(PE.slot.cash*raw()))],['gavel','3x','+1 roll & coins'],['tarp','3x','FREE SPINS'],['truck','3x','PICK-A-CRATE'],['chest','3x','JACKPOT LADDER']];};
 const payHtml=()=>`<div class="pays">${pay().map(([k,x,t])=>`<span><i>${BY[k].svg.replace('width="60" height="60"','width="22" height="22"')}</i>${x} ${t}</span>`).join('')}<span class="small">Crown Chest is wild. A pair pays a little. 5 chests seen = a free ladder climb.</span></div>`;
 const forced=c._force={v:null};
 let reels=[SYMS[0],SYMS[1],SYMS[2]].map(s=>[SYMS[2],s,SYMS[3]]);let spinning=false,log=[],freeLeft=0,sticky=[false,false,false],busyBonus=false;
 const frame=()=>`<div class="reelbox" id="reelbox">${[0,1,2].map(i=>`<div class="rv" id="rv${i}"><div class="rs" id="rs${i}">${reels[i].map(cell).join('')}</div></div>`).join('')}<div class="payline"></div></div>`;
 const head=(msg)=>`<div class="eyebrow">LUCKY LOCKER · ${freeLeft?'FREE SPIN '+freeLeft+' LEFT':G.tickets+' EARNED SPIN'+(G.tickets===1?'':'S')} · POOL ${fmt(sl().pool+unit()*40)}</div><h2 id="slotMsg">${msg||'Pull for a prize'}</h2>`;
 const body=(msg,extra)=>{$('modalBody').innerHTML=head(msg)+`<div class="slotm">${frame()}</div>${payHtml()}${log.length?`<p class="note">Won: ${log.join(' · ')}</p>`:''}${extra||''}<div class="row"><button class="primary" data-act="spin" ${(G.tickets>0||freeLeft)&&!spinning&&!busyBonus?'':'disabled'}>${freeLeft?'FREE SPIN':G.tickets>0?'SPIN · USES 1 EARNED SPIN':'NO SPINS LEFT'}</button><button class="secondary" data-act="closeModal" ${spinning||busyBonus||freeLeft?'disabled':''}>Done</button></div><p class="note">Spins come from the LUCKY space, case pairs, and sealed or rival lockers. They are never sold, and nothing here costs real money.</p>`;};
 const setMsg=t=>{const e=$('slotMsg');if(e)e.textContent=t;};
 // draw one result. (dev: forced outcomes only exist in the ?dev=1 build)
 function draw(){const f=DEV?forced.v:null;forced.v=null;const o=[0,1,2].map(i=>sticky[i]?BY.chest:pickSym(rnd));
  if(f==='ladder')return [BY.chest,BY.chest,BY.chest];if(f==='truck')return [BY.truck,BY.truck,BY.truck];if(f==='tarp')return [BY.tarp,BY.tarp,BY.tarp];
  if(f==='near')return [BY.truck,BY.truck,BY.key];if(f==='pair')return [BY.key,BY.key,BY.lock];if(f==='lock')return [BY.lock,BY.lock,BY.lock];return o;}
 async function animate(out){const rv=[0,1,2].map(i=>$('rv'+i)),rs=[0,1,2].map(i=>$('rs'+i));if(!rv[0])return;
  const tense=live(out[0],out[1]);const will=evalLine(out).k!=='none'&&evalLine(out).three;
  const tickT=[900,1350,tense?3600:1800];const n=[14,20,tense?46:26];
  const strips=out.map((s,i)=>{const prev=reels[i][1],above=(tense&&i===2&&!will)?out[0]:SYMS[Math.floor(rnd()*SYMS.length)],below=SYMS[Math.floor(rnd()*SYMS.length)];
    const fin=[above,s,below];const fill=[];for(let j=0;j<n[i];j++)fill.push(SYMS[Math.floor(rnd()*SYMS.length)]);const last=reels[i];fill[n[i]-3]=last[0];fill[n[i]-2]=last[1];fill[n[i]-1]=last[2];
    return {fin,all:fin.concat(fill)};});
  rs.forEach((e,i)=>{e.innerHTML=strips[i].all.map(cell).join('');e.style.transform='translateY('+(-n[i]*S)+'px)';});
  document.getElementById('reelbox').classList.add('spinning');
  const t0=performance.now(),done=[false,false,false];let lastTick=0;
  await new Promise(res=>{const tick=()=>{const t=performance.now()-t0;let all=true;
   for(let i=0;i<3;i++){if(done[i])continue;const T=tickT[i],p=Math.min(1,t/T),e=(tense&&i===2)?1-Math.pow(1-p,5):1-Math.pow(1-p,3);rs[i].style.transform='translateY('+(-n[i]*S*(1-e))+'px)';
     if(p>=1){done[i]=true;rs[i].style.transform='translateY(0px)';rv[i].classList.add('land');A.slotStop(i);if(i===1&&tense){document.getElementById('reelbox').classList.add('tense');}}else all=false;}
   if(tense&&done[1]&&!done[2]&&t-lastTick>(120+(t-1350)/12)){lastTick=t;A.slotTense(Math.min(12,Math.floor((t-1350)/180)));}
   else if(!tense&&t-lastTick>90&&!done[2]){lastTick=t;A.slotTick();}
   if(all)res();else requestAnimationFrame(tick);};tick();});
  document.getElementById('reelbox').classList.remove('spinning','tense');reels=strips.map(s=>s.fin);await sleep(120);}
 const award=(v,tag)=>{G.cash+=v;G.earned+=v;log.push(tag+' '+fmt(v));hud();};
 async function ladder(reason){busyBonus=true;const u=unit();const R=RUNGS;let r=rnd()*100,pick=0,acc=0;for(let i=0;i<R.length;i++){acc+=R[i].w;if(r<acc){pick=i;break;}}
  const vals=R.map(x=>x.x?u*x.x:sl().pool+u*40);
  $('modalBody').innerHTML=`<div class="eyebrow">${reason||'CROWN CHEST'} · JACKPOT LADDER</div><h2 id="slotMsg">Climb the ladder…</h2><div class="ladder">${R.map((x,i)=>`<div class="rung" id="rung${i}"><b>${x.n}</b><span>${fmt(vals[i])}</span></div>`).reverse().join('')}</div><p class="note">The marker climbs one rung at a time. Coins only, never sold.</p>`;
  await sleep(500);for(let i=0;i<=pick;i++){const e=$('rung'+i);if(e)e.classList.add('lit');A.ladderStep(i);
   let hold=260+i*70;if(i===pick)hold=500;else if(i===pick-1&&pick>=2){hold=1100;A.slotTense(8);setMsg(i===2?'So close to the GRAND…':'Higher…');}await sleep(hold);}
  if(pick<R.length-1){const nx=$('rung'+(pick+1));if(nx){nx.classList.add('near');setTimeout(()=>nx.classList.remove('near'),900);}}
  const v=vals[pick];G.cash+=v;G.earned+=v;log.push(R[pick].n+' '+fmt(v));if(pick===3){sl().pool=0;sl().jackpots++;}sl().best=Math.max(sl().best,v);hud();save();
  A.slotWin(pick>=2?3:2);if(pick>=2)Music.hit(6500);S3.pirateBurst&&S3.pirateBurst();setMsg(R[pick].n+'! '+fmt(v));const e=$('rung'+pick);if(e)e.classList.add('hit');await sleep(1700);busyBonus=false;sl().bonuses++;}
 async function crates(){busyBonus=true;const u=unit();const prizes=[1,1,2,2,3,5,0.5,1,2].sort(()=>rnd()-.5);let picks=0,sum=0;
  await new Promise(res=>{const paint=(msg)=>{$('modalBody').innerHTML=`<div class="eyebrow">TRUCK BONUS · PICK-A-CRATE</div><h2 id="slotMsg">${msg}</h2><div class="crates">${prizes.map((p,i)=>`<button class="crate ${p.open?'open':''}" data-act="crate" data-i="${i}" ${p.open?'disabled':''}>${p.open?fmt(Math.round(u*p.v)):'?'}</button>`).join('')}</div><p class="note">Pick 3 crates. Each one holds coins. Prizes were packed before you picked.</p>`;};
   const P=prizes.map(v=>({v,open:false}));prizes.length=0;P.forEach(x=>prizes.push(x));paint('Pick a crate · 3 left');
   handlers.crate=d=>{const i=+d.i,p=prizes[i];if(p.open||picks>=3)return;p.open=true;picks++;sum+=Math.round(u*p.v);A.crateOpen(p.v);paint(picks>=3?'Done!':'Pick a crate · '+(3-picks)+' left');if(picks>=3){setTimeout(()=>{prizes.forEach(x=>x.open=true);paint('Total '+fmt(sum));res();},800);}};});
  award(sum,'Crates');A.slotWin(2);S3.pirateBurst&&S3.pirateBurst();await sleep(1500);busyBonus=false;sl().bonuses++;}
 async function evaluate(out,fromFree){const r=evalLine(out),u=unit();const chests=out.filter(x=>x.wild).length;let pips=sl().pips+chests;let free=false;
  document.querySelectorAll('.rv').forEach(e=>e.classList.add('settle'));
  let msg='No luck this time.',tier=0;
  if(r.three){document.getElementById('reelbox').classList.add('win');tier=r.k==='chest'||r.k==='truck'||r.k==='tarp'?3:2;}
  if(r.k==='chest'){msg='THREE CROWN CHESTS!';A.slotWin(3);await sleep(900);await ladder('THREE CROWNS');}
  else if(r.k==='truck'&&r.three){msg='TRUCK BONUS!';A.slotWin(3);setMsg(msg);await sleep(1200);await crates();}
  else if(r.k==='tarp'&&r.three){msg='FREE SPINS!';A.slotWin(3);setMsg(msg);await sleep(1200);freeLeft=Math.max(freeLeft,0)+4;sticky=[false,false,false];log.push('4 free spins');free=true;sl().bonuses++;}
  else if(r.k==='key'&&r.three){A.slotWin(2);award(EC.nice(PE.slot.cash*raw()),'Keys');msg='Three keys!';}
  else if(r.k==='lock'&&r.three){A.slotWin(2);award(Math.max(1,EC.nice(PE.slot.coin*raw())*2),'Padlocks');msg='Three padlocks!';}
  else if(r.k==='gavel'&&r.three){A.slotWin(2);if(G.rolls<MAX_ROLLS)G.rolls++;award(unit(),'Gavels +1 roll');msg='Gavels! Free roll.';}
  else if(r.k==='pair'){award(Math.max(1,EC.nice(PE.slot.pair*raw())),'Pair');A.slotWin(1);msg='A pair. Small win.';}
  else{sfx('bad');}
  if(freeLeft&&fromFree){/* sticky: chests stay for the next free spin */out.forEach((s,i)=>{if(s.wild)sticky[i]=true;});}
  sl().pips=pips;if(sl().pips>=5&&!busyBonus){sl().pips-=5;toast('5 Crown Chests seen: free ladder climb!',1800);await sleep(500);await ladder('5 CROWNS COLLECTED');}
  sl().spins++;if(r.k!=='none')G.slotStats.won++;hud();save();return msg;}
 handlers.spin=async()=>{if(spinning||busyBonus)return;const free=freeLeft>0;if(!free&&G.tickets<=0)return;spinning=true;if(free){freeLeft--;}else{G.tickets--;G.slotStats.plays++;sl().pool+=Math.max(1,Math.round(unit()*.15));}hud();
  const out=draw();document.querySelectorAll('.reelbox .payline').forEach(e=>e.classList.add('on'));setMsg(free?'Free spin… chests stay put':'Spinning…');const btn=document.querySelector('[data-act=spin]');if(btn)btn.disabled=true;
  await animate(out);const msg=await evaluate(out,free);spinning=false;if(!freeLeft)sticky=[false,false,false];body(msg);if(freeLeft){setTimeout(()=>{if(freeLeft&&!spinning&&!busyBonus)handlers.spin();},900);}};
 async function slotGame(o){o=o||{};label('BONUS GAME','Lucky Locker','Earned spins only. Match three. Chests are wild.');reels=[0,1,2].map(i=>[SYMS[(i+1)%6],SYMS[i],SYMS[(i+3)%6]]);log=[];freeLeft=0;sticky=[false,false,false];spinning=false;busyBonus=false;if(o.give&&DEV)G.tickets+=o.give;if(o.force&&DEV)forced.v=o.force;
  const pr=modal('',false);body(G.tickets?'':'No spins yet');if(o.autospin&&DEV)setTimeout(()=>handlers.spin(),400);await pr;}
 return {slotGame,sl};
}
