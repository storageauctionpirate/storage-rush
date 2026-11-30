// Storage Auction Rush — Board Adventure (isolated playtest). Own save key; never touches the live game's storageRush.v3.
import * as S3 from './scene.js';
import {setup as setupPlay} from './play.js';
import {mountSlots} from './slots.js';
import {mountDuel} from './duel.js';
import {A as FA,setOn as faOn,audioCtx,sfxBus,vol as getVol,setVol,SFX_LIST} from './audio.js';
import {Music as MU} from './music.js';
const EC=window.ECON,IT=window.ITEMS,LV=window.LEVELS,Engine=window.Engine;
const QS=new URLSearchParams(location.search),DEVM=QS.get('dev')==='1',KEY='storageRush.fun.v1'+(DEVM?'.dev':''),DEBUG=QS.get('debug')==='1'||DEVM;
const T0=performance.now();
const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms));
const fmt=n=>EC.fmt(Math.round(n));
// 16-space loop: auctions to fill the truck, shops to empty it, a bonus or rival every few spaces
const BOARD=['payday','auction','off','pawn','bonus','auction','flea','upgrade','rival','off','auction','pawn','slot','flea','upgrade','auction'];
const NAMES={payday:'Payday',auction:'Storage Auction',off:'Day Off',pawn:"Pawn Shop",bonus:'Bonus: 12-Case Match',slot:'Lucky Locker Slot',flea:'Flea Market',upgrade:'Business Upgrade',rival:"Rival Auction · Big Earl"};
const PAWN_SETS=['tools','radio','music','jewelry','garage','games','designer','history'];
const FLEA_SETS=['kitchen','toys','reading','sports','shelf',null];
const MAX_ROLLS=5;
// ---- play-test economy (tuned with test/play-econ-sim.js; all in multiples of the current locker price) ----
const PE={itemK:.3,payday:.5,salvage:.006,pawn:.62,pawnGood:.75,flea:.85,fleaStep:.08,curb:.25,big:3,flUp:[4,8],trUp:[5,9],cases:[.5,1,2],slot:{coin:.5,cash:1.5,bag:3,pair:.2}};
// which shop buys what: every item has exactly ONE right shop. The other shop will not take it.
const PAWN_SETS2=['tools','radio','music','jewelry','garage','games','history','shelf'];
const shopFor=id=>PAWN_SETS2.includes(itemOf(id).set)?'pawn':'flea';
// free regenerating rolls (pacing test): defaults here, live-tunable in the Pacing panel
const REGEN0={on:true,every:3*60000,cap:5};
function fresh(){return {v:1,cash:10,rolls:0,pos:0,truck:[],cap:6,flea:0,truckLv:0,L:1,lap:0,clean:0,earned:0,sold:0,earl:{beat:0,lost:0},seed:(Date.now()%100000)+7,started:false,checkpoint:false,perk:{moves:0},seen:{},active:null,tickets:0,regen:{...REGEN0,last:Date.now()},slotStats:{plays:0,won:0}};}
let G=load();
function load(){if(QS.get('fresh')==='1'){try{localStorage.removeItem(KEY);}catch(e){}return fresh();}try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.v===1){const g=Object.assign(fresh(),s);g.regen=Object.assign({...REGEN0,last:Date.now()},s.regen||{});return g;}}catch(e){}return fresh();}
function save(){try{localStorage.setItem(KEY,JSON.stringify(G));}catch(e){}}
let rs=G.seed;const rnd=()=>{rs=(rs*1664525+1013904223)>>>0;return rs/4294967296;};

// ---------- sound (synthesized) ----------
let AC=null,soundOn=true;
function sfx(k){if(!soundOn)return;try{AC=audioCtx();}catch(e){return;}if(!AC)return;const t=AC.currentTime;
  const tone=(f,d,type='triangle',v=.12,at=0,slide)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t+at);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+at+d);g.gain.setValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.001,t+at+d);o.connect(g).connect(sfxBus());o.start(t+at);o.stop(t+at+d+.02);};
  ({pop:()=>tone(520+Math.random()*200,.09,'sine',.09),chain:()=>tone(700,.12,'triangle',.1,0,1100),coin:()=>{tone(1320,.08,'square',.05);tone(1760,.12,'square',.05,.07);},roll:()=>{for(let i=0;i<6;i++)tone(180+Math.random()*120,.04,'square',.04,i*.07);},
    hop:()=>tone(330,.07,'sine',.07,0,520),door:()=>tone(90,.6,'sawtooth',.06,0,160),win:()=>[523,659,784,1046].forEach((f,i)=>tone(f,.18,'triangle',.1,i*.1)),bad:()=>tone(220,.25,'sawtooth',.06,0,140),
    clack:()=>{tone(1200+Math.random()*500,.03,'square',.05);tone(300+Math.random()*120,.05,'triangle',.06);},reel:()=>tone(640+Math.random()*80,.03,'square',.035),
    up:()=>[392,523,659,784,1046].forEach((f,i)=>tone(f,.2,'triangle',.11,i*.08)),flip:()=>tone(880,.05,'sine',.06)})[k]?.();}

// ---------- HUD ----------
function hud(){$('cash').textContent=fmt(G.cash);$('rolls').textContent=G.rolls+(G.rolls>=MAX_ROLLS?' MAX':'');regenLabel();$('capacity').textContent=G.truck.length+' / '+G.cap;S3.setTruckLoad(G.truck.length,G.cap);save();}
function label(ch,place,sub){$('chapter').textContent=ch;$('place').textContent=place;$('subtitle').textContent=sub||'';}
let toastT;function toast(msg,ms=1700){const t=$('toast');t.innerHTML=msg;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),ms);}
function bubble(msg,ms=1500){const b=$('bubble'),p=S3.pirateScreen();b.style.top=Math.max(60,p.y-50)+'px';b.style.left=p.x+'px';b.innerHTML=msg;b.classList.add('show');setTimeout(()=>b.classList.remove('show'),ms);}
function panel(html){document.body.classList.remove('titleOn');const p=$('panel');p.innerHTML=html;p.classList.remove('hidden');}
function hidePanel(){$('panel').classList.add('hidden');}
let modalDone=null;
function modal(html,closable=true){$('modalBody').innerHTML=html;$('modal').classList.remove('hidden');$('close').classList.toggle('hidden',!closable);return new Promise(r=>{modalDone=r;});}
function closeModal(v){$('modal').classList.add('hidden');const d=modalDone;modalDone=null;if(d)d(v);}
$('close').onclick=()=>closeModal(null);
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&!b.disabled){e.preventDefault();act(b.dataset.act,b.dataset);}});
const handlers={};function act(a,d){if(handlers[a])handlers[a](d);}

// ---------- items ----------
const itemOf=id=>IT.get(id)||{name:id,emoji:'📦',set:null,rarity:'common'};
const valueOf=id=>Math.max(1,Math.round(IT.value(id,G.L,EC)*PE.itemK*(P?P.mk(id):1)));
function pawnRate(id){return ['jewelry','shelf','history'].includes(itemOf(id).set)?PE.pawnGood:PE.pawn;}
function fleaRate(id){return PE.flea*(1+PE.fleaStep*G.flea);}
const fleaSlots=()=>3+G.flea;
const curbPrice=id=>Math.max(1,Math.round(valueOf(id)*PE.curb));
function addToTruck(id,quiet){if(G.truck.length<G.cap){G.truck.push(id);return {truck:true};}const curb=curbPrice(id);G.cash+=curb;G.earned+=curb;if(!quiet)toast('Truck full: '+itemOf(id).emoji+' sold at the curb for '+fmt(curb));return {truck:false,curb};}
function rarityTag(id){const r=itemOf(id).rarity;return r==='common'?'':'<span class="badge">'+r.toUpperCase()+'</span>';}

// ---------- upgrade prices on the money curve ----------
const raw=()=>EC.raw(G.L);
const cost={flea:()=>G.flea>=2?null:EC.nice(PE.flUp[G.flea]*raw()),truck:()=>G.truckLv>=2?null:EC.nice(PE.trUp[G.truckLv]*raw())};

// ---------- board loop ----------
function boardPanel(){const sp=BOARD[G.pos];S3.highlight(-1);if(P)P.tray();
  label('SUNNYVALE · LAP '+(G.lap+1),NAMES[sp],G.rolls?'Roll to travel. Shops buy what is in your truck.':'Unload a locker to earn your next roll.');
  const roll=G.rolls>0?`<button class="primary" data-act="roll">ROLL THE DIE · ${G.rolls} EARNED</button>`:`<button class="primary" data-act="curb">UNLOAD THE CURB PILE · FREE</button><p class="note">No rolls left. A free roll comes back on its own (${$('regen').textContent.toLowerCase()}), or unload the free Curb Pile for one now.</p>`;
  const safeBtn=G.safes>0?`<button class="primary glow" data-act="goal" data-k="album">CRACK THE SAFE · ${G.safes} KEY${G.safes>1?'S':''}</button>`:'';
  const here=(sp==='auction'||sp==='rival')&&!G.usedHere?`<div class="row"><button class="secondary" data-act="land">${sp==='rival'?'Bid against Big Earl':'Look at the lockers here'}</button></div>`:'';
  panel(`<div class="eyebrow">YOU ARE ON · ${NAMES[sp].toUpperCase()}</div>${safeBtn}${roll}${here}<div class="row"><button class="secondary" data-act="truckview">Truck · ${G.truck.length}/${G.cap}</button><button class="secondary" data-act="menu">Playtest menu</button></div>`);}
handlers.roll=async()=>{if(G.rolls<=0||busy)return;busy=true;hidePanel();G.rolls--;hud();sfx('roll');S3.followPirate();const v=await S3.rollDice(rnd);G.lastRoll=v;
  bubble('Rolled a <b>'+v+'</b>!');const from=G.pos;await S3.movePirate(from,v,i=>{sfx('hop');if(i===0)payday(true);});G.pos=(from+v)%BOARD.length;G.usedHere=false;hud();busy=false;await P.afterRoll();await land();};
handlers.land=()=>land();
function payday(passing){const cash=EC.nice(PE.payday*raw());G.cash+=cash;G.earned+=cash;G.lap++;const r=G.rolls<MAX_ROLLS;if(r)G.rolls++;sfx('coin');S3.pirateBurst();
  toast((passing?'Passed ':'')+'PAYDAY! +'+fmt(cash)+(r?' and a milestone bonus roll':''));hud();}
async function land(){const sp=BOARD[G.pos];S3.highlight(G.pos);
  if(sp==='payday'){if(!G.passedThisTurn)/* landing exactly: payday already paid on the hop */;}
  if(sp==='auction')await auction();
  else if(sp==='pawn')await pawn();
  else if(sp==='flea')await fleaMarket();
  else if(sp==='upgrade')await upgrade();
  else if(sp==='rival')await rival();
  else if(sp==='bonus')await cases();
  else if(sp==='slot')await slotSpace();
  else if(sp==='off'){bubble('Day off. Nothing happens today. ☕',1600);await wait(900);}   // Mike: Day Off does nothing at all
  checkpoint();boardPanel();}
function checkpoint(){if(G.checkpoint||(G.clean<4&&G.lap<1))return;G.checkpoint=true;save();
  modal(`<div class="eyebrow">PLAYTEST CHECKPOINT</div><h2>Your storage business is growing.</h2><div class="loot"><span class="emoji">🏚️</span><span class="desc">Lockers unloaded<small>each earned a roll</small></span><b>${G.clean}</b></div><div class="loot"><span class="emoji">💵</span><span class="desc">Cash earned<small>sales, salvage, Payday</small></span><b>${fmt(G.earned)}</b></div><div class="loot"><span class="emoji">🏷️</span><span class="desc">Items sold</span><b>${G.sold}</b></div><div class="loot"><span class="emoji">🏪</span><span class="desc">Flea stall</span><b>${['Yard sale','Market stall','Pirate Flea shop'][G.flea]}</b></div><p>Keep playing as long as you like. Mike: would you roll again?</p><button class="primary" data-act="closeModal">KEEP ROLLING</button>`);}
handlers.closeModal=()=>closeModal(true);

// ---------- auctions ----------
async function auction(){const small=EC.locker(G.L),big=EC.nice(PE.big*raw());const can=v=>G.cash>=v;
  label('STORAGE AUCTION','Two doors. One bid.','Bids are paid once. Retries are always free.');
  const pick=await modal(`<div class="eyebrow">STORAGE AUCTION · LOCKER LEVEL ${G.L}</div><h2>Which locker do you bid on?</h2>
    <div class="loot"><span class="emoji">🚪</span><span class="desc">Dusty garage unit<small>household stuff, maybe a surprise</small></span><button class="secondary" data-act="pickL" data-k="small" ${can(small)?'':'disabled'}>${fmt(small)}</button></div>
    <div class="loot"><span class="emoji">🔐</span><span class="desc">Sealed estate unit<small>better finds, harder to unload</small></span><button class="secondary" data-act="pickL" data-k="big" ${can(big)?'':'disabled'}>${fmt(big)}</button></div>
    ${!can(small)?'<p class="note">Short on cash? Unload the free Curb Pile from the board.</p>':''}<p class="note">You have ${fmt(G.cash)}.</p>`);
  if(!pick)return;const price=pick==='big'?big:small;G.cash-=price;hud();sfx('coin');toast('SOLD for '+fmt(price)+'! The door is yours.');
  await cleanout({kind:pick,price,title:pick==='big'?'SEALED ESTATE UNIT':'DUSTY GARAGE UNIT'});}
handlers.pickL=d=>closeModal(d.k);
handlers.curb=async()=>{if(busy)return;await cleanout({kind:'curb',price:0,title:'THE CURB PILE · FREE'});boardPanel();};

// ---------- Big Earl ----------
async function earlOldLegacy(){const base=EC.nice(3*raw());if(G.cash<base){S3.earlFocus();bubble('Big Earl: "Come back when you have '+fmt(base)+', rookie."',2400);await wait(1500);S3.followPirate();return;}
  S3.earlFocus();label('RIVAL AUCTION','Big Earl wants this one.','Raise or fold. He folds at a secret limit.');
  const limit=base*(1.25+rnd()*1.2);let bid=base;const step=Math.max(1,EC.nice(base*.5));
  for(;;){const earlRaises=bid<=limit;const mood=bid<limit*.7?'😏 Big Earl smirks.':bid<limit?'😤 Big Earl is sweating.':'';
    if(!earlRaises){sfx('win');S3.coinBurst(S3.fleaPos(),0);G.earl.beat++;P.earlWin();G.cash-=bid;hud();await modal(`<div class="eyebrow">RIVAL AUCTION</div><h2>Big Earl folds!</h2><p>"Fine. Take the sealed unit, pirate." You win it for <b>${fmt(bid)}</b>. Wins against Earl: ${G.earl.beat}.</p><button class="primary" data-act="closeModal">UNLOAD IT</button>`,false);
      S3.followPirate();await cleanout({kind:'rival',price:bid,title:'BIG EARL\'S LOST LOCKER'});return;}
    const ans=await modal(`<div class="eyebrow">RIVAL AUCTION · BIG EARL</div><h2>${mood||'Big Earl raises.'}</h2><p>Earl bids <b>${fmt(bid)}</b>. Raise to ${fmt(bid+step)}? You have ${fmt(G.cash)}.</p><div class="row"><button class="primary" data-act="earl" data-a="raise" ${G.cash>=bid+step?'':'disabled'}>RAISE ${fmt(bid+step)}</button><button class="secondary" data-act="earl" data-a="fold">Fold</button></div>`,false);
    if(ans!=='raise'){G.earl.lost++;hud();bubble('Big Earl: "Better luck next lap!"',1800);S3.followPirate();return;}bid+=step;sfx('flip');}}
handlers.earl=d=>closeModal(d.a);
let DUEL=null;
async function earlOld(o){if(!DUEL)DUEL=mountDuel({G,$,modal,closeModal,handlers,rnd,raw,EC,fmt,hud,save,sfx,S3,IT,itemOf,valueOf,rarityTag,bubble,wait,label});
  const r=await DUEL.duel(o);if(!r||!r.won)return;G.earl.beat++;P.earlWin();hud();S3.followPirate();await cleanout({kind:'rival',price:r.price,title:r.rival.n.toUpperCase()+"'S LOST LOCKER"});}

const rival=()=>P.rival(earlOld);
// ---------- pawn: take it or push ----------
async function pawn(){if(!G.truck.length){bubble('Pawn shop: "Bring me something to sell."',1800);await wait(1000);return;}
  label('PAWN SHOP','Fast cash. Haggle if you dare.','Pawn buys tools, radios, music gear, games, garage stuff, jewelry and collectibles. Nothing else.');
  const list=G.truck.map((id,i)=>({id,i,v:valueOf(id)})).filter(o=>shopFor(o.id)==='pawn').sort((a,b)=>b.v*pawnRate(b.id)-a.v*pawnRate(a.id));
  const no=G.truck.filter(id=>shopFor(id)!=='pawn');
  if(!list.length){await modal(`<div class="eyebrow">PAWN SHOP</div><h2>"Not my kind of stuff."</h2><p>The pawn shop won't take anything in your truck. ${no.map(id=>itemOf(id).emoji).join(' ')} sells at the <b>Flea Market</b>.</p><button class="primary" data-act="closeModal">OK</button>`,false);return;}
  const pickI=await modal(`<div class="eyebrow">PAWN SHOP</div><h2>What are you selling?</h2>${list.slice(0,6).map(o=>`<div class="loot"><span class="emoji">${itemOf(o.id).emoji}</span><span class="desc">${itemOf(o.id).name} ${rarityTag(o.id)}<small>worth about ${fmt(o.v)} · pawn starts near ${Math.round(pawnRate(o.id)*100)}%</small></span><button class="secondary" data-act="pawnPick" data-i="${o.i}">Offer</button></div>`).join('')}${no.length?`<p class="note">Won't buy here: ${no.map(id=>itemOf(id).emoji).join(' ')} (Flea Market only).</p>`:''}`);
  if(pickI==null)return;const id=G.truck[+pickI],v=valueOf(id);let offer=Math.max(1,Math.round(v*pawnRate(id))),push=0,dropped=false;
  for(;;){const odds=push===0?75:50;
    const a=await modal(`<div class="eyebrow">PAWN SHOP · NEGOTIATE</div><h2>${itemOf(id).emoji} ${itemOf(id).name}</h2><div class="big-value">${fmt(offer)}</div><p>${dropped?'"That is my final offer." ':push?'"Hmm… alright."':'"I can do this."'} It's worth about ${fmt(v)}.</p>
      <div class="row"><button class="primary" data-act="pawnA" data-a="take">TAKE ${fmt(offer)}</button>${push<2&&!dropped?`<button class="secondary" data-act="pawnA" data-a="push">PUSH FOR ${fmt(offer+Math.max(1,Math.round(v*.15)))}<br><small>${odds}% he says yes</small></button>`:''}</div><p class="note">If he says no, he lowers his offer once, or walks. You never lose the item.</p>`,false);
    if(a==='take'){sellItem(+pickI,offer,'pawn');await modal(`<div class="eyebrow">SOLD</div><h2>+${fmt(offer)}</h2><p>${itemOf(id).name} sold at the pawn shop.</p><button class="primary" data-act="closeModal">NICE</button>`,false);return;}
    push++;const yes=rnd()*100<odds;if(yes){offer+=Math.max(1,Math.round(v*.15));sfx('chain');continue;}
    sfx('bad');if(push>=2||dropped){await modal(`<div class="eyebrow">PAWN SHOP</div><h2>He walked away.</h2><p>"Too rich for me." The ${itemOf(id).name} stays in your truck. Try the flea market.</p><button class="primary" data-act="closeModal">OK</button>`,false);return;}
    offer=Math.max(1,offer-Math.max(1,Math.round(v*.1)));dropped=true;}}
handlers.pawnPick=d=>closeModal(d.i);handlers.pawnA=d=>closeModal(d.a);
function sellItem(i,price,where){const id=G.truck.splice(i,1)[0];G.cash+=price;G.earned+=price;G.sold++;sfx('coin');S3.pirateBurst();hud();if(P)P.msCheck();return id;}

// ---------- flea market ----------
async function fleaMarket(){if(!G.truck.length){bubble('Flea market: nothing to sell yet.',1600);await wait(900);return;}
  if(!G.truck.some(id=>shopFor(id)==='flea')){await modal(`<div class="eyebrow">FLEA MARKET</div><h2>"We don't sell that here."</h2><p>Flea shoppers want everyday stuff. ${G.truck.map(id=>itemOf(id).emoji).join(' ')} goes to a <b>Pawn Shop</b>.</p><button class="primary" data-act="closeModal">OK</button>`,false);return;}
  S3.focus(S3.fleaPos(),{dist:8.5,h:5.5});label('FLEA MARKET','Full price for everyday stuff.',`Sells up to ${fleaSlots()} items per visit. Your stall adds ${G.flea*8}%.`);
  let left=fleaSlots();for(;;){const list=G.truck.map((id,i)=>({id,i,p:Math.max(1,Math.round(valueOf(id)*fleaRate(id)))})).filter(o=>shopFor(o.id)==='flea').sort((a,b)=>b.p-a.p);const no=G.truck.filter(id=>shopFor(id)!=='flea');
    if(!list.length||!left)break;
    const a=await modal(`<div class="eyebrow">FLEA MARKET · ${left} SALES LEFT</div><h2>Sell from your truck</h2>${list.map(o=>`<div class="loot"><span class="emoji">${itemOf(o.id).emoji}</span><span class="desc">${itemOf(o.id).name} ${rarityTag(o.id)}<small>${Math.round(fleaRate(o.id)*100)}% of ${fmt(valueOf(o.id))}</small></span><button class="secondary" data-act="fleaSell" data-i="${o.i}">${fmt(o.p)}</button></div>`).join('')}${no.length?`<p class="note">Not sold here: ${no.map(id=>itemOf(id).emoji).join(' ')} (Pawn Shop only).</p>`:''}<button class="primary" data-act="fleaSell" data-i="best">SELL THE BEST ${Math.min(left,list.length)}</button>`);
    if(a==null)break;if(a==='best'){const n=Math.min(left,list.length);const picks=list.slice(0,n).map(o=>o.i).sort((x,y)=>y-x);let tot=0;picks.forEach(i=>{const id=G.truck[i];const p=Math.max(1,Math.round(valueOf(id)*fleaRate(id)));sellItem(i,p,'flea');tot+=p;});left-=n;toast('Flea market sales: +'+fmt(tot));break;}
    const i=+a,id=G.truck[i],p=Math.max(1,Math.round(valueOf(id)*fleaRate(id)));sellItem(i,p,'flea');left--;toast(itemOf(id).emoji+' sold for '+fmt(p));}
  closeModal(null);S3.followPirate();}
handlers.fleaSell=d=>closeModal(d.i);

// ---------- upgrades: the flea building transforms ----------
async function upgradeOld(){const fp=S3.fleaPos();fp.y+=1.4;const port=innerWidth<innerHeight;S3.focus(fp,{dist:port?15:11,h:port?8:6.5});label('BUSINESS UPGRADE','Build your empire.','Upgrades change what you can do.');
  const f=cost.flea(),t=cost.truck();const names=['Yard sale table','Market stall','Pirate Flea shop'];
  const a=await modal(`<div class="eyebrow">BUSINESS UPGRADE · YOU HAVE ${fmt(G.cash)}</div><h2>Grow the business</h2>
    <div class="loot"><span class="emoji">🏪</span><span class="desc">${f?names[G.flea+1]:'Pirate Flea shop'}<small>${f?(G.flea===0?'+1 flea sale, +8% prices · regulars tip you what hides under the tarps':'+1 flea sale per visit, +8% flea prices'):'fully built'}</small></span>${f?`<button class="secondary" data-act="upPick" data-k="flea" ${G.cash>=f?'':'disabled'}>${fmt(f)}</button>`:'<b>✓</b>'}</div>
    <div class="loot"><span class="emoji">🛻</span><span class="desc">${t?S3.truckName(G.truckLv+1):'Truck maxed'}<small>${t?'carry '+(G.cap+4)+' items · +1 move in every locker':'carries '+G.cap+' · +'+G.truckLv+' moves per locker'}</small></span>${t?`<button class="secondary" data-act="upPick" data-k="truck" ${G.cash>=t?'':'disabled'}>${fmt(t)}</button>`:'<b>✓</b>'}</div><p class="note">Prices grow with your locker level, on the same money curve as the main game.</p>`);
  if(a==='flea'){G.cash-=f;G.flea++;hud();sfx('up');await S3.upgradeFlea(G.flea);toast('🏪 '+names[G.flea]+' built!',2200);await wait(1800);}
  S3.followPirate();
  if(a==='truck'){G.cash-=t;G.truckLv++;G.cap+=4;hud();sfx('up');await S3.setTruckLevel(G.truckLv,true);toast('🛻 New '+S3.truckName(G.truckLv)+': carries '+G.cap+' items and +1 move in every locker',2400);S3.followPirate();}}
handlers.upPick=d=>closeModal(d.k);

const upgrade=()=>P.upgrade();
// ---------- 12-case match bonus (earned by landing) ----------
let caseDeck=null;
async function cases(){label('BONUS GAME','Case Match','Flip two cases. A pair wins what is inside. 6 tries.');
  const cXS=Math.max(1,EC.nice(PE.cases[0]*raw())),cS=Math.max(2,EC.nice(PE.cases[1]*raw())),cM=Math.max(3,EC.nice(PE.cases[2]*raw())),item=IT.pick('u',G.L,rnd,{});
  // six DIFFERENT prizes; each pair shares the exact same icon and label, so what looks the same always matches
  const prizes=[{k:'cash',v:cXS,e:'🪙',l:fmt(cXS)},{k:'cash',v:cS,e:'💵',l:fmt(cS)},{k:'cash',v:cM,e:'💰',l:fmt(cM)},{k:'item',id:item,e:itemOf(item).emoji,l:itemOf(item).name.split(' ')[0]},{k:'roll',e:'🎲',l:'+1 roll'},{k:'ticket',e:'🎟️',l:'slot spin'}];
  let deck=[];prizes.forEach((p,i)=>{deck.push({...p,pair:i},{...p,pair:i});});for(let i=deck.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
  caseDeck=deck;  let tries=6,open=[],won=[],busyC=false,total=0,lastFlip=-1,lastWin=-1;
  const draw=()=>{$('modalBody').innerHTML=`<div class="eyebrow">BONUS · CASE MATCH · ${tries} TRIES LEFT</div><h2>Find the pairs</h2><div class="cases">${deck.map((c,i)=>`<button class="case ${c.open||c.won?'open':''} ${c.won?'won':''} ${i===lastFlip?'flip':''} ${c.won&&c.pair===lastWin?'pop':''}" data-act="case" data-i="${i}" ${c.won||c.open?'disabled':''} aria-label="case ${i+1}">${c.open||c.won?c.e+'<small class="case-l">'+c.l+'</small>':'🧳'}</button>`).join('')}</div><p class="note">Won so far: ${won.length?won.join(', '):'nothing yet'}. Earned only, never sold.</p>${tries<=0?'<button class="primary" data-act="closeModal">COLLECT</button>':''}`;};
  handlers.case=async d=>{if(busyC||tries<=0)return;const c=deck[+d.i];if(c.open||c.won)return;c.open=true;open.push(c);lastFlip=+d.i;lastWin=-1;sfx('flip');draw();
    if(open.length<2)return;busyC=true;tries--;await wait(650);const [a,b]=open;open=[];
    lastFlip=-1;if(a.e===b.e&&a.l===b.l){a.won=b.won=true;a.open=b.open=false;lastWin=a.pair;sfx('win');S3.pirateBurst();let t='';if(a.k==='cash'){G.cash+=a.v;G.earned+=a.v;total+=a.v;t=fmt(a.v);}else if(a.k==='item'){addToTruck(a.id);t=itemOf(a.id).name;}else if(a.k==='ticket'){G.tickets++;t='+1 Lucky Slot spin';}else{if(G.rolls<MAX_ROLLS)G.rolls++;t='+1 roll';}won.push(a.e+' '+t);hud();}
    else{a.open=b.open=false;sfx('bad');}busyC=false;draw();};
  const pr=modal('',false);draw();await pr;}

// ---------- Lucky Locker slot: entries are EARNED only (slot space, case pairs, sealed/rival lockers). Never sold. ----------
const REEL=[{e:'🪙',k:'coin',w:5},{e:'💵',k:'cash',w:3},{e:'💰',k:'bag',w:1.2},{e:'🎲',k:'roll',w:1.4},{e:'📦',k:'item',w:1.6},{e:'🦜',k:'wild',w:.8}];
function reelPick(){let t=REEL.reduce((a,x)=>a+x.w,0),r=rnd()*t;for(const x of REEL){if((r-=x.w)<0)return x;}return REEL[0];}
function slotResult(a){const w=a.filter(x=>x.k==='wild').length,rest=a.filter(x=>x.k!=='wild');
  if(w===3)return {k:'jackpot'};const same=rest.length&&rest.every(x=>x.k===rest[0].k);if(same&&rest.length+w===3)return {k:rest[0].k,three:true};
  const c={};a.forEach(x=>c[x.k]=(c[x.k]||0)+1);if(Object.values(c).some(n=>n===2)||w>=1)return {k:'pair'};return {k:'none'};}
let SLOTS=null;
async function slotGame(o){if(!SLOTS)SLOTS=mountSlots({G,$,modal,closeModal,handlers,rnd,raw,EC,PE,fmt,hud,save,sfx,S3,IT,itemOf,addToTruck,MAX_ROLLS,label,toast,DEV:DEVM});return SLOTS.slotGame(o);}
async function slotSpace(){G.tickets++;hud();toast('🎟️ +1 Lucky Slot spin (earned by landing here)',1800);await slotGame();}
async function slotGameOld(){label('BONUS GAME','Lucky Locker Slot','Earned spins only. Three of a kind wins big.');
  let reels=[REEL[0],REEL[1],REEL[2]],spinning=false,log=[];
  const draw=(msg)=>{$('modalBody').innerHTML=`<div class="eyebrow">LUCKY LOCKER SLOT · ${G.tickets} EARNED SPIN${G.tickets===1?'':'S'}</div><h2>${msg||'Pull for a prize'}</h2>
    <div class="slot"><div class="reels">${reels.map((r,i)=>`<span class="reel" id="reel${i}">${r.e}</span>`).join('')}</div></div>
    <div class="paytable"><span>🪙🪙🪙 ${fmt(EC.nice(PE.slot.coin*raw()))}</span><span>💵💵💵 ${fmt(EC.nice(PE.slot.cash*raw()))}</span><span>💰💰💰 ${fmt(EC.nice(PE.slot.bag*raw()))}</span><span>🎲🎲🎲 +1 roll</span><span>📦📦📦 a find</span><span>🦜 = wild</span><span>any pair ${fmt(Math.max(1,EC.nice(PE.slot.pair*raw())))}</span></div>
    ${log.length?`<p class="note">Won: ${log.join(' · ')}</p>`:''}
    <div class="row"><button class="primary" data-act="spin" ${G.tickets>0&&!spinning?'':'disabled'}>${G.tickets>0?'SPIN · USES 1 EARNED SPIN':'NO SPINS LEFT'}</button><button class="secondary" data-act="closeModal" ${spinning?'disabled':''}>Done</button></div>
    <p class="note">Spins come from the LUCKY space, case pairs, and sealed or rival lockers. They are never sold.</p>`;};
  handlers.spin=async()=>{if(spinning||G.tickets<=0)return;spinning=true;G.tickets--;G.slotStats.plays++;hud();const out=[reelPick(),reelPick(),reelPick()];draw('Spinning…');
    const t0=performance.now(),stopAt=[700,1150,1600];await new Promise(res=>{const tick=()=>{const t=performance.now()-t0;let all=true;
      for(let i=0;i<3;i++){const el=$('reel'+i);if(!el)continue;if(t<stopAt[i]){all=false;el.textContent=REEL[Math.floor(Math.random()*REEL.length)].e;el.classList.add('blur');if(Math.random()<.3)sfx('reel');}else if(!el.dataset.stop){el.dataset.stop=1;el.textContent=out[i].e;el.classList.remove('blur');el.classList.add('land');sfx('flip');}}
      if(all||t>2600)res();else requestAnimationFrame(tick);};tick();});
    reels=out;const r=slotResult(out);let msg='No luck this time.',got='';
    if(r.k==='jackpot'||r.k==='bag'){const v=EC.nice(PE.slot.bag*raw()*(r.k==='jackpot'?2:1));G.cash+=v;G.earned+=v;got='💰 '+fmt(v);msg=r.k==='jackpot'?'PARROT JACKPOT!':'Big bag!';}
    else if(r.k==='cash'){const v=EC.nice(PE.slot.cash*raw());G.cash+=v;G.earned+=v;got='💵 '+fmt(v);msg='Three stacks!';}
    else if(r.k==='coin'){const v=EC.nice(PE.slot.coin*raw());G.cash+=v;G.earned+=v;got='🪙 '+fmt(v);msg='Coins!';}
    else if(r.k==='roll'){if(G.rolls<MAX_ROLLS)G.rolls++;got='🎲 +1 roll';msg='Free roll!';}
    else if(r.k==='item'){const id=IT.pick('u',G.L,rnd,{});addToTruck(id);got=itemOf(id).emoji+' '+itemOf(id).name;msg='A find!';}
    else if(r.k==='pair'){const v=Math.max(1,EC.nice(PE.slot.pair*raw()));G.cash+=v;G.earned+=v;got='🪙 '+fmt(v);msg='A pair. Small win.';}
    if(got){log.push(got);G.slotStats.won++;sfx(r.k==='pair'?'coin':'win');if(r.k!=='pair')S3.pirateBurst();}else sfx('bad');
    hud();spinning=false;draw(msg);};
  const pr=modal('',false);draw(G.tickets?'':'No spins yet');await pr;}

// ---------- free regenerating rolls (pacing test) ----------
function regenTick(){const R=G.regen;if(!R.on){R.last=Date.now();return;}const now=Date.now();
  if(G.rolls>=Math.min(R.cap,MAX_ROLLS)){R.last=now;return;}const n=Math.floor((now-R.last)/R.every);
  if(n>0){const add=Math.min(n,Math.min(R.cap,MAX_ROLLS)-G.rolls);G.rolls+=add;R.last+=n*R.every;if(G.rolls>=Math.min(R.cap,MAX_ROLLS))R.last=now;G.regenGot=(G.regenGot||0)+add;
    if(add>0){toast('🎲 +'+add+' free roll'+(add>1?'s':'')+' (they refill over time)',1800);sfx('coin');hud();if(!busy&&!inClean()&&$('modal').classList.contains('hidden')&&G.started)boardPanel();}}}
function regenLabel(){const el=$('regen');if(!el)return;const R=G.regen,full=G.rolls>=Math.min(R.cap,MAX_ROLLS);
  if(!R.on){el.textContent='REFILL OFF';return;}if(full){el.textContent='ROLLS FULL';return;}const ms=Math.max(0,R.every-(Date.now()-R.last)),m=Math.floor(ms/60000),sec=Math.floor(ms/1000)%60;el.textContent='+1 IN '+m+':'+String(sec).padStart(2,'0');}
setInterval(()=>{regenTick();regenLabel();},1000);
const PACE=[[30e3,'30 sec'],[60e3,'1 min'],[180e3,'3 min'],[300e3,'5 min'],[600e3,'10 min'],[1800e3,'30 min']];
handlers.pace=()=>{const R=G.regen;modal(`<div class="eyebrow">PACING PANEL · TEST ONLY</div><h2>Free roll refill</h2>
  <p>One free roll comes back every <b>${PACE.find(p=>p[0]===R.every)?.[1]||Math.round(R.every/1000)+' sec'}</b>, up to <b>${R.cap}</b>. Never sold, no paid refills.</p>
  <div class="eyebrow">REFILL TIMER</div><div class="row wrap">${PACE.map(([ms,l])=>`<button class="secondary ${R.every===ms?'on':''}" data-act="paceSet" data-k="every" data-v="${ms}">${l}</button>`).join('')}</div>
  <div class="eyebrow">REFILL CAP</div><div class="row wrap">${[2,3,5].map(c=>`<button class="secondary ${R.cap===c?'on':''}" data-act="paceSet" data-k="cap" data-v="${c}">${c} rolls</button>`).join('')}</div>
  <div class="row wrap"><button class="secondary" data-act="paceSet" data-k="on" data-v="${R.on?0:1}">Refill ${R.on?'ON · turn off':'OFF · turn on'}</button><button class="secondary" data-act="paceSet" data-k="ff" data-v="1">Skip ahead one refill</button></div>
  <p class="note">Session so far: ${G.clean} lockers, ${G.lap} laps, ${G.regenGot||0} free refills, ${G.slotStats.plays} slot spins. Rolls cap at ${MAX_ROLLS}.</p>`);};
handlers.paceSet=d=>{const R=G.regen;if(d.k==='every'){R.every=+d.v;R.last=Date.now();}else if(d.k==='cap')R.cap=+d.v;else if(d.k==='on'){R.on=d.v==='1';R.last=Date.now();}else if(d.k==='ff'){R.last-=R.every;regenTick();}
  save();regenLabel();handlers.pace();};

// ---------- truck view + menu ----------
handlers.truckview=()=>modal(`<div class="eyebrow">YOUR TRUCK · ${G.truck.length}/${G.cap}</div><h2>${S3.truckName(G.truckLv)}</h2>${G.truck.length?G.truck.map(id=>`<div class="loot"><span class="emoji">${itemOf(id).emoji}</span><span class="desc">${itemOf(id).name} ${rarityTag(id)}<small>sells at the ${shopFor(id)==='pawn'?'PAWN SHOP':'FLEA MARKET'} only</small></span><b>${fmt(valueOf(id))}</b></div>`).join(''):'<p>Empty. Win a locker at an auction space.</p>'}<p class="note">Every item has one right shop. You can't sell it anywhere else.</p>`);
handlers.menu=()=>modal(`<div class="eyebrow">PLAYTEST MENU</div><h2>Board Adventure test</h2><p>This page has its own save. It never touches the main game or its save.</p><div class="row"><button class="secondary" data-act="sound">Sound ${soundOn?'on':'off'}</button><button class="secondary" data-act="reset">Start over</button></div><div class="row"><button class="secondary" data-act="pace">Pacing panel</button><button class="secondary" data-act="slotOpen">Lucky Slot · ${G.tickets}</button></div><div class="row"><a class="secondary alink" href="../">Open the original game</a></div><div class="vols"><label>Music <input type="range" min="0" max="100" value="${Math.round(getVol().music*100)}" data-vol="music"></label><label>Sound effects <input type="range" min="0" max="100" value="${Math.round(getVol().sfx*100)}" data-vol="sfx"></label></div><p class="note">Graphics: ${S3.getQuality()} detail.</p>`);
handlers.slotOpen=()=>{closeModal(null);setTimeout(()=>slotGame(),50);};
handlers.reset=()=>{localStorage.removeItem(KEY);location.search='';};
handlers.sound=()=>{soundOn=!soundOn;faOn(soundOn);if(soundOn)MU.mode(inClean()?'unit':'board');else MU.off();closeModal(null);toast('Sound '+(soundOn?'on':'off'));};
$('sound').onclick=()=>handlers.sound();$('truck').onclick=()=>handlers.truckview();

// ---------- the cleanout lives in play.js (new match-3 + gameplay layer) ----------
const IMG={};['box','crate','lamp','tote','toy','treasure'].forEach((k,i)=>{const m=new Image();m.src='../assets/pieces/'+k+'.png';IMG[i]=m;});
const SPI={dolly:'../assets/specials/dolly.png',gavel:'../assets/specials/gavel.png'};Object.keys(SPI).forEach(k=>{const m=new Image();m.src=SPI[k];IMG[k]=m;});
let busy=false,P=null;
const inClean=()=>document.body.classList.contains('clean');
P=setupPlay({G,$,wait,modal,closeModal,toast,hud,save,fmt,itemOf,valueOf,addToTruck,rarityTag,S3,EC,IT,raw,rnd,label,hidePanel,handlers,MAX_ROLLS,PE,bubble,IMG,cost,sfx,
  setBusy:v=>{busy=v;},getBusy:()=>busy,boardPanel:()=>boardPanel()});
const cleanout=(o,r)=>P.cleanout(o,r);
function drawGrid(){const g=P&&P.state().grid;if(g&&!$('cleanout').classList.contains('hidden'))g.draw(performance.now());}
// ---------- start ----------
function intro(){label('SUNNYVALE · FIRST FORTUNE','From $10 to an empire.','You have $10, a rusty pickup and a dream. The first locker is up for auction.');
  document.body.classList.add('titleOn');$('panel').classList.add('hidden');return;
  panel(`<div class="eyebrow">SUNNYVALE</div><h2>Ten bucks. One rusty truck.</h2><p>Unload lockers with match-3 to earn rolls. Travel the board to sell, haggle and build your flea market into an empire.</p><button class="primary" data-act="start">START · BID $1 ON YOUR FIRST LOCKER</button><p class="note">Rolls are earned or refill free over time. Nothing is sold. Separate test save.</p>`);}
handlers.start=async()=>{if(busy)return;document.body.classList.remove('titleOn');G.started=true;save();S3.followPirate();await wait(700);G.cash-=EC.locker(G.L);hud();sfx('coin');toast('SOLD! First locker for $1');await cleanout({kind:'small',price:1,title:'THE $1 LOCKER'});boardPanel();};

// ---------- perf / QA hooks ----------
const LAT=[];document.addEventListener('pointerdown',ev=>{const t=ev.timeStamp;requestAnimationFrame(()=>{LAT.push(performance.now()-t);if(LAT.length>200)LAT.shift();});},{capture:true});
let readyAt=null,qualityChecked=false;
try{await Promise.race([document.fonts.load('32px "Luckiest Guy"'),new Promise(r=>setTimeout(r,2500))]);}catch(e){}
S3.init($('world'),{spaces:BOARD,maxDpr:QS.get('dpr')?+QS.get('dpr'):2});if(QS.get('q')==='low')S3.setQuality('low');
S3.setFrameHook(()=>{drawGrid();if(!readyAt){readyAt=performance.now();}
  if(!qualityChecked&&readyAt&&performance.now()-readyAt>2000){qualityChecked=true;const n=Math.min(S3.perf.n-1,90);let t=0;for(let i=1;i<=n;i++)t+=S3.perf.frames[(S3.perf.fi-i+600)%600];if(n>0&&t/n>25&&QS.get('q')!=='high')S3.setQuality('low');}});
S3.placePirate(G.pos);S3.setTruckLevel(G.truckLv,false);S3.setHitHook(k=>sfx('clack'));$('pace').onclick=()=>handlers.pace();regenTick();hud();
if(G.active&&G.active.eng){const A=G.active;S3.followPirate();S3.snapCam();cleanout(A.o,A).then(()=>{checkpoint();boardPanel();});}
else if(G.started){S3.followPirate();S3.snapCam();boardPanel();}else{S3.overview();S3.snapCam();intro();}
window.BP={state:()=>{const st=P.state(),L=st.L;return {G:JSON.parse(JSON.stringify(G)),busy,clean:!!L,moves:L&&L.moves,left:L&&Math.max(0,L.need.pull-L.pulled),pulled:L&&L.pulled,need:L&&L.need,finds:L&&L.finds.slice(),stats:L&&JSON.parse(JSON.stringify(L.stats)),status:L&&L.status(),gridBusy:st.grid&&st.grid.busy,modal:!$('modal').classList.contains('hidden'),reveal:!$('reveal').classList.contains('hidden'),panel:$('panel').classList.contains('hidden')?null:$('panel').innerText.slice(0,120)};},
  perf:()=>{const f=[],cpu=[],Pf=S3.perf,n=Math.min(Pf.n,600);for(let i=n;i>=1;i--){const k=(Pf.fi-i+600)%600;f.push(Pf.frames[k]);cpu.push(Pf.cpu[k]);}return {readyMs:readyAt,moduleStartMs:T0,total:Pf.n,frames:f,cpu,lat:LAT.slice(),info:S3.info(),heap:performance.memory?performance.memory.usedJSHeapSize:null};},
  dice:()=>S3.diceInfo(),models:()=>({...S3.modelState}),tune:()=>({PE,REGEN:G.regen,shop:id=>shopFor(id)}),shopFor:id=>shopFor(id),
  minis:()=>P.minis,rush:()=>({...P.rushState(),moves:P.state().L&&P.state().L.moves,luck:P.state().L&&P.state().L.luck,body:document.body.classList.contains("rush")}),bestMove:()=>{const L=P.state().L;return L&&L.bestMove();},cellXY:(r,c)=>{const g=P.state().grid,b=g.cv.getBoundingClientRect();return {x:b.left+(c+.5)*g.cell,y:b.top+(r+.5)*g.cell};},
  safe:()=>P.safe,unit:()=>P.unit(),snapCam:()=>S3.snapCam(),
  debug:DEBUG?{set:(o)=>{Object.assign(G,o);hud();P.tray();},win:()=>P.debugWin(),land:()=>land(),panel:boardPanel,focusTruck:()=>{const t=S3.truckPos();const port=innerWidth<innerHeight;S3.focus(t,{dist:port?12:9,h:port?7:5.5});},deck:()=>caseDeck&&caseDeck.map(c=>({e:c.e,l:c.l,won:!!c.won})),
    find:(id)=>P.debugFind(id),banner:(a,b)=>P.banner(a,b),chain:(n)=>P.debugChain(n)}:null};
if(DEVM){import('./dev.js').then(m=>m.mount({G,save,hud,S3,P,IT,fmt,wait,QS,KEY,BOARD,NAMES,land,boardPanel,slotGame,cases,pawn,fleaMarket,earlOld,shopFor,isBusy:()=>busy})).catch(e=>console.warn('dev menu failed',e));}

// T5: sound sliders, first-tap music start, soft UI tap
document.addEventListener('input',e=>{const v=e.target&&e.target.dataset&&e.target.dataset.vol;if(v)setVol(v,e.target.value/100);});
let musicOn=false;document.addEventListener('pointerdown',e=>{FA.unlock();if(!musicOn&&soundOn){musicOn=true;MU.mode(window.BP&&BP.state&&BP.state().clean?'unit':'board');}if(soundOn&&e.target.closest&&e.target.closest('button'))FA.uiTap();},{capture:true});
window.__MU=MU;
