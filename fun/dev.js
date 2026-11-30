// Storage Rush /fun/ — DEV TEST MENU. Only loaded with ?dev=1. Uses its own save (storageRush.fun.v1.dev), so a real save is never touched.
// Every jump uses the real game code. Nothing here sells chances: the menu only sets up state and calls the normal handlers.
import {Music} from './music.js';
import {A,SFX_LIST} from './audio.js';
const M=()=>Music,A2=()=>A,SFXN=SFX_LIST;
export function mount(c){
  const {G,save,hud,S3,P,IT,fmt,wait,QS}=c,$=id=>document.getElementById(id);
  const RAR=['common','uncommon','rare','epic','legendary'];
  const byRar=r=>{const l=IT.CAT.filter(i=>i.rarity===r&&i.set);return l.length?l[Math.floor(Math.random()*l.length)].id:null;};
  const ready=()=>{const first=!G.started;G.started=true;document.body.classList.remove('titleOn');if(first&&!c.isBusy()){S3.followPirate();S3.snapCam();c.boardPanel();}};
  const stock=()=>{ready();if(G.cash<2000)G.cash=2000;while(G.truck.length<4){const id=byRar('common')||IT.CAT[0].id;G.truck.push(id);}hud();};
  const board=async i=>{ready();G.pos=i;S3.placePirate(i);S3.followPirate();S3.snapCam();await c.land();c.boardPanel();};
  const unit=async(kind,n,title)=>{ready();G.unit=n;G.L=Math.max(G.L,n+1);S3.followPirate();S3.snapCam();await P.cleanout({kind,price:0,title});c.boardPanel();};
  const reveal=async r=>{ready();const id=byRar(r);if(id)await(r==='common'||r==='uncommon'?P.debugReveal(id):P.debugReveal(id));};
  const market=(set,kind,m,left)=>()=>{ready();P.startMarket(set,kind,m,left);};
  const J=[
    ['MINI-GAMES',[
      ['12-Case Match',async()=>{ready();await c.cases();c.boardPanel();}],
      ['Safe Cracker',async()=>{ready();G.safes=Math.max(G.safes,1);await P.safeCrack();c.boardPanel();}],
      ['Pawn bargaining',async()=>{stock();while(!G.truck.some(id=>c.shopFor(id)==='pawn'))G.truck.push(byRar('rare')||byRar('common'));await c.pawn();c.boardPanel();}],
      ['Flea market',async()=>{stock();await c.fleaMarket();c.boardPanel();}]]],
    ['EVENTS',[
      ['Sealed-bid auction',async()=>{stock();G.rivalN=1;await P.rival(c.earlOld);c.boardPanel();}],
      ['Big Earl rival auction',async()=>{stock();G.rivalN=0;await P.rival(c.earlOld);c.boardPanel();}],
      ['Cup prize banner (+30 pts)',()=>{ready();P.cupAdd(30);}],
      ['Cup finale (final standings)',async()=>{ready();G.cup.units=G.cup.len;await P.cupEnd();c.boardPanel();}],
      ['Crew chest opens',async()=>{ready();G.crew.n=G.crew.goal;await P.crewRoll();c.boardPanel();}],
      ['Market: price surge (toys)',market('toys','surge',1.6,6)],
      ['Market: slump (tools)',market('tools','glut',.7,4)],
      ['Market: collector weekend',market('*rare','weekend',2,4)],
      ['Milestone banner (next one)',()=>{ready();P.msFire();}],
      ['Collection complete (tools)',async()=>{ready();await P.collectionDone('tools');c.boardPanel();}]]],
    ['TREASURE REVEALS (3D cinematic)',RAR.map(r=>[r[0].toUpperCase()+r.slice(1)+' find',async()=>{await reveal(r);}])],
    ['MOMENT DIRECTOR',[2,3,4].map(t=>['Tier '+t+' demo ('+['','','nice','big','jackpot'][t]+')',async()=>{const M=await import('./moment.js');ready();M.begin(t);if(t>=3)c.S3.camShake(.3);setTimeout(()=>M.end(),2600);}]).concat([['Big haul callout (12 pieces)',()=>{ready();P.banner('BIG HAUL!','demo',1200);}]])],
    ['RUSH METER',[
      ['Unit 1 with meter FULL (tap GO!)',()=>{ready();P.debugRush(100);return unit('small',0,'RUSH READY · UNIT');}],
      ['Unit with Rush ALREADY FIRED',()=>{ready();P.devRush=1;return unit('small',G.unit,'RUSH UNIT');}],
      ['Unit with meter empty',()=>{ready();P.debugRush(0);return unit('small',0,'PLAIN UNIT');}],
      ['Reset Rush records',()=>{G.rec=Object.assign(G.rec||{},{rush:0});G.rush={m:0,on:false,left:0,fires:0,best:0};c.save();}]]],
    ['LUCKY LOCKER (slot rebuild)',[['Open slot (+3 earned spins)',{}],['Auto: 3 Crown Chests (jackpot ladder)',{force:'ladder'}],['Auto: 3 Trucks (Pick-a-Crate bonus)',{force:'truck'}],['Auto: 3 Tarps (free spins, sticky wilds)',{force:'tarp'}],['Auto: near-miss tease (2 trucks, then a key)',{force:'near'}],['Auto: a pair',{force:'pair'}],['Auto: 3 Padlocks',{force:'lock'}]].map(([t,o])=>[t,async()=>{ready();await c.slotGame({give:3,...o,autospin:!!o.force});c.boardPanel();}])],
    ['OPENING MINI-GAMES (T4)',[['Lock Cutter (timing)','lock'],['Flashlight Peek (search)','flash'],['Tarp Lift (pace)','tarp']].map(([t,k])=>[t,async()=>{ready();const r=await P.minis.play(k,{force:true,noAuto:true});P.banner('GRADE '+r.grade+' of 3',r.skipped?'skipped':'demo',1400);}]).concat(
      [['Unit 2 opening: lock cutter','lock'],['Unit 2 opening: flashlight','flash'],['Unit 2 opening: tarp lift','tarp']].map(([t,k])=>[t,async()=>{ready();P.devMini=k;await unit('small',1,'OPENING + UNLOAD');}]),
      [['Set 3 plays each (SKIP shows)',()=>{const s=P.minis.state();s.plays={lock:3,flash:3,tarp:3};c.save();}],['Set perfect streak = 3 (next auto-passes)',()=>{P.minis.state().streak=3;c.save();}],['Reset opening stats',()=>{G.mini=null;c.save();}]])],
    ['SOUND LAB (T5: music layers + sound effects)',[['Music: board (calm)',()=>{M().mode('board');}],['Music: safe (calm + soft dig)',()=>{M().mode('safe');}],['Music: unit (calm + dig)',()=>{M().mode('unit');}],['Music: RUSH (all layers, tempo climbs)',()=>{M().mode('rush');let i=0;const t=setInterval(()=>{M().rushLevel(++i);if(i>8)clearInterval(t);},1200);}],['Music: JACKPOT hit (6s)',()=>{M().hit(6000);}],['Music: off',()=>{M().off();}],['SFX: play ALL in order (slow)',async()=>{const m=await import('./audio.js');for(const k of m.SFX_LIST){try{m.A[k](1);}catch(e){console.warn('sfx',k,e);}await wait(420);}}]].concat([...SFXN].map(k=>['SFX '+k,()=>{try{A2()[k](1);}catch(e){console.warn(e);}}]))],
    ['LIVE AUCTION DUEL (T7)',[['vs Big Earl',0],['vs Rusty Rita (bluffs)',1],['vs Gavel Gang (aggressive)',2],['vs White Chocolate (timid)',3],['vs The Scrappers (noisy tells)',4]].map(([t,i])=>[t,async()=>{ready();if(G.cash<2000)G.cash=2000;hud();const m=await import('./duel.js');await c.earlOld({pers:m.PERS[i]});c.boardPanel();}]).concat([['Easy rival (low limit)',async()=>{ready();if(G.cash<2000)G.cash=2000;hud();await c.earlOld({limMul:.5,V:2.2});c.boardPanel();}],['Tough rival (high limit)',async()=>{ready();if(G.cash<2000)G.cash=2000;hud();await c.earlOld({limMul:1.5,V:1.4});c.boardPanel();}]])],
    ['LOCKER TYPES',[
      ['Curb pile (free)',()=>unit('curb',0,'THE CURB PILE · FREE')],
      ['Small garage unit',()=>unit('small',G.unit,'DUSTY GARAGE UNIT')],
      ['Big sealed estate',()=>unit('big',G.unit,'SEALED ESTATE UNIT')],
      ['Sealed-bid prize unit',()=>unit('sealed',G.unit,'SEALED ESTATE')],
      ['Rival auction unit',()=>unit('rival',G.unit,'RIVAL UNIT')],
      ...[1,2,3,4,5].map(n=>['Unit '+n,()=>unit('small',n-1,'UNIT '+n)]),
      ['Unit 6 · BOSS (Sealed Estate)',()=>unit('small',5,'BOSS UNIT')],
      ['Unit 7 (generated)',()=>unit('small',6,'UNIT 7')],
      ['Unit 8 (generated)',()=>unit('small',7,'UNIT 8')]]],
    ['UPGRADES',[
      ['Loading Dock (gives parts)',async()=>{ready();G.parts=Math.max(G.parts,3);hud();await P.upgrade();c.boardPanel();}],
      ['Truck (gives cash)',async()=>{ready();G.cash=Math.max(G.cash,60000);hud();await P.upgrade();c.boardPanel();}],
      ['Flea stall (gives cash)',async()=>{ready();G.cash=Math.max(G.cash,60000);hud();await P.upgrade();c.boardPanel();}]]],
    ['BOARD SPACES',c.BOARD.map((s,i)=>[i+1+'. '+(c.NAMES[s]||s),()=>board(i)])],
    ['SAVE',[
      ['Rich: $50k, 3 safes, 5 rolls',()=>{ready();G.cash=50000;G.safes=3;G.rolls=5;G.parts=3;hud();P.tray();c.boardPanel();}],
      ['Mid-game: unit 5, truck 1',()=>{ready();G.unit=4;G.L=5;G.clean=4;G.cash=5000;G.truckLv=1;G.cap=10;hud();save();const u=new URL(location.href);u.searchParams.delete('fresh');location.href=u.toString();}],
      ['Reset dev save',()=>{G.__reset=1;try{localStorage.removeItem(c.KEY);}catch(e){}location.search='?dev=1&fresh=1';}]]]
  ];
  // build UI (classes live in fun.css; no inline style attributes)
  const btn=document.createElement('button');btn.id='devBtn';btn.textContent='DEV';btn.setAttribute('aria-label','Open dev test menu');document.body.appendChild(btn);
  const m=document.createElement('div');m.id='devMenu';m.className='hidden';
  m.innerHTML='<div class="dev-head"><b>DEV TEST MENU</b><button id="devX" aria-label="Close">X</button></div><p class="dev-note">Own dev save. Jumps run the real game code. Nothing here is for sale.</p>';
  const body=document.createElement('div');body.className='dev-body';m.appendChild(body);document.body.appendChild(m);
  const reg=[];
  const idle=()=>!c.isBusy()&&$('modal').classList.contains('hidden')&&$('reveal').classList.contains('hidden')&&$('cleanout').classList.contains('hidden');
  const open=v=>m.classList.toggle('hidden',!v);
  // run now if the game is idle, otherwise reload to the board first and run after (so a jump works from any screen)
  function run(key,fn){open(false);
    if(idle()){Promise.resolve().then(fn).catch(e=>console.warn('dev jump failed',e));return;}
    G.active=null;save();try{sessionStorage.setItem('funDevJump',key);}catch(e){}
    const u=new URL(location.href);u.searchParams.delete('fresh');location.href=u.toString();}
  J.forEach(([g,list])=>{const h=document.createElement('h4');h.textContent=g;body.appendChild(h);const row=document.createElement('div');row.className='dev-row';body.appendChild(row);
    list.forEach(([t,fn])=>{const b=document.createElement('button');const key=g+':'+t;b.textContent=t;b.dataset.dev=key;b.__fn=fn;b.onclick=()=>run(key,fn);row.appendChild(b);reg.push(b);});});
  btn.onclick=()=>open(m.classList.contains('hidden'));$('devX').onclick=()=>open(false);
  // resume a pending jump after reload
  let pk=null;try{pk=sessionStorage.getItem('funDevJump');sessionStorage.removeItem('funDevJump');}catch(e){}
  if(pk){const b=reg.find(x=>x.dataset.dev===pk);if(b)(async()=>{for(let t=0;t<60&&!idle();t++)await wait(250);await wait(600);G.active=null;b.__fn();})();}
  window.BP.dev={jump:key=>{const b=reg.find(x=>x.dataset.dev===key||x.textContent===key);if(!b)return false;b.click();return true;},list:()=>reg.map(b=>b.dataset.dev),open};
}
