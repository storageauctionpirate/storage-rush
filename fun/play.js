// Storage Rush /fun/ — gameplay layer: unloading (match-3), treasure reveals, album -> safe -> upgrades, Cup, Crew chest, market, sealed auctions, milestones.
// Every system feeds another: match-3 treasure -> Album -> Safe Key -> Safe crack -> Parts -> Loading Dock (more moves in match-3).
import {mountMinis} from './minis.js';
import {Music as MU} from './music.js';
import {Locker} from './engine.js';
import {levelDef} from './levels.js';
import {Grid} from './grid.js';
import {A} from './audio.js';
import * as MO from './moment.js';

export const SETS={tools:{name:'TOOL BENCH',icon:'🔧',items:['wrench','hammer','screwdriver','toolbox']},toys:{name:'TOY BOX',icon:'🧸',items:['teddy','yoyo','puzzle','dice']},
  kitchen:{name:'KITCHEN DRAWER',icon:'🍳',items:['mug','pan','teapot','cookiejar']},reading:{name:'READING NOOK',icon:'📚',items:['books','lamp','clock','hourglass']}};
const ORDER=['tools','toys','kitchen','reading'];
const SCRIPT=[['wrench','hammer'],['teddy'],['screwdriver','toolbox','yoyo'],['puzzle','lockbox'],['dice','oldsafe'],['tinrobot','mug','pan','books']];
const RIV=['Scrappers','White Chocolate','Gavel Gang','Rusty Rita','Big Earl'];
const MATES=['Maya','Dev','Skip'];
const CUP_MS=[{p:30,r:{roll:2},t:'+2 rolls'},{p:70,r:{part:1},t:'1 dock part'},{p:120,r:{safe:1},t:'a safe key'}];
const RANK_COL={common:'#d7dce2',uncommon:'#7bd389',rare:'#4fc3f7',epic:'#c08cff',legendary:'#ffcf44'};
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));

export function setup(api){
  const {G,$,wait,modal,closeModal,toast,hud,save,fmt,itemOf,valueOf,addToTruck,rarityTag,S3,EC,IT,raw,rnd,label,hidePanel,handlers,MAX_ROLLS,PE,bubble,IMG}=api;
  const P={};let L=null,CO=null,grid=null;
  const nice=x=>Math.max(1,EC.nice(x));
  // ---------- state ----------
  function initState(){G.album=G.album||{sets:{tools:[],toys:[],kitchen:[],reading:[]},active:'tools',done:[]};G.safes=G.safes||0;G.parts=G.parts||0;G.dock=G.dock||0;G.unit=G.unit||0;
    G.cup=G.cup||newCup(1);G.crew=G.crew||{n:0,goal:12,opened:0};G.mk=G.mk||null;G.mkIn=G.mkIn==null?5:G.mkIn;G.ms=G.ms||{};G.st=G.st||{safes:0,rivals:0,maxChain:0,finds:0};G.rivalN=G.rivalN||0;G.rush=G.rush||{m:0,on:false,left:0,fires:0,best:0};}
  function newCup(n){return {n,units:0,len:6,pts:0,rivals:RIV.map((nm,i)=>({n:nm,p:Math.round(i*2*(1+n*.25))})),claimed:[]};}
  initState();
  // ---------- album ----------
  const setOf=id=>ORDER.find(s=>SETS[s].items.includes(id))||null;
  const albumHave=s=>G.album.sets[s].length;
  function nextActive(){const n=ORDER.find(s=>albumHave(s)<SETS[s].items.length);G.album.active=n||G.album.active;}
  function pickFind(){const a=G.album,act=a.active,miss=SETS[act].items.filter(id=>!a.sets[act].includes(id)),r=rnd();
    if(r>.94)return 'oldsafe';if(r>.88)return ['tinrobot','silverdollar','card'][Math.floor(rnd()*3)];if(r>.8)return 'lockbox';
    if(miss.length&&r<.66)return miss[Math.floor(rnd()*miss.length)];
    const all=[].concat(...ORDER.map(s=>SETS[s].items));return all[Math.floor(rnd()*all.length)];}
  const finder=(n)=>{const sc=SCRIPT[n];return (i)=>(sc&&sc[i])?sc[i]:pickFind();};
  // ---------- market ----------
  const RANKS=['junk','common','uncommon','rare','epic','legendary'];
  P.mk=id=>{const m=G.mk;if(!m)return 1;if(m.set==='*rare')return RANKS.indexOf(itemOf(id).rarity)>=3?m.m:1;return itemOf(id).set===m.set?m.m:1;};
  const MKSET={toys:'Toys',tools:'Tools',kitchen:'Kitchen gear',reading:'Books and lamps',sports:'Sports gear',shelf:'Collectibles'};
  function startMarket(set,kind,m,left){G.mk={set,kind,m,left};A.surge();const nm=set==='*rare'?'Rare finds':MKSET[set]||set;
    banner(kind==='glut'?'MARKET SLUMP':kind==='weekend'?'COLLECTOR WEEKEND':'PRICE SURGE',nm+(m>1?' pay +'+Math.round((m-1)*100)+'%':' pay '+Math.round((m-1)*100)+'%')+' for '+left+' stops');hud();tray();}
  function marketTick(){if(G.mk){G.mk.left--;if(G.mk.left<=0){G.mk=null;toast('Market is back to normal prices.',1800);}return;}
    if(--G.mkIn>0)return;G.mkIn=5+Math.floor(rnd()*3);const inTruck=G.truck.map(id=>itemOf(id).set).filter(Boolean);const r=rnd();
    if(r<.55&&inTruck.length)startMarket(inTruck[Math.floor(rnd()*inTruck.length)],'surge',1.6,6);else if(r<.8)startMarket('*rare','weekend',2,4);else startMarket(['tools','toys','kitchen','reading','sports'][Math.floor(rnd()*5)],'glut',.7,4);}
  // ---------- banners + overlays ----------
  let bannerT;
  function banner(t,sub,ms=2200){const b=$('banner');b.innerHTML='<b></b><small></small>';b.firstChild.textContent=t;b.lastChild.textContent=sub||'';b.classList.remove('show');void b.offsetWidth;b.classList.add('show');clearTimeout(bannerT);bannerT=setTimeout(()=>b.classList.remove('show'),ms);}
  P.banner=banner;
  function waitTap(el,min,max){return new Promise(res=>{const t0=performance.now();let done=false;const fin=()=>{if(done)return;done=true;el.removeEventListener('pointerdown',h);res();};const h=()=>{if(performance.now()-t0>=min)fin();};el.addEventListener('pointerdown',h);if(max)setTimeout(fin,max);});}
  async function showCard(o){// o:{where,emoji,name,rar,note,sub,fly}
    const rv=$('reveal'),rar=o.rar||'common';rv.className='r-'+rar;$('rWhere').textContent=o.where||'';$('rEmoji').textContent=o.emoji;$('rName').textContent=o.name;$('rRar').textContent=rar.toUpperCase();$('rRar').classList.toggle('hidden',rar==='common');
    $('rNote').innerHTML=o.note||'';if(o.count){const el=document.createElement('div');el.className='rcount';$('rNote').prepend(el);const t0=performance.now(),tot=o.count;const f=()=>{const k=Math.min(1,(performance.now()-t0)/1400);el.textContent=fmt(Math.round(tot*(1-Math.pow(1-k,3))));if(k<1&&!rv.classList.contains('hidden')){requestAnimationFrame(f);if(Math.floor(k*14)%2===0)A.tick(Math.floor(k*10));}};f();}$('rTap').classList.add('hidden');rv.classList.remove('hidden');void rv.offsetWidth;rv.classList.add('go');A.reveal(rar);if(navigator.vibrate)try{navigator.vibrate(rar==='common'?10:[20,40,30]);}catch(e){}
    const big=['rare','epic','legendary'].includes(rar)||o.hold;
    if(big){setTimeout(()=>$('rTap').classList.remove('hidden'),900);await waitTap(rv,950,9000);}else await waitTap(rv,300,rar==='uncommon'?1500:1050);
    const card=document.querySelector('#reveal .rcard');const tgt=$(o.fly||'objAlbum');
    if(tgt&&card&&card.animate&&!tgt.closest('.hidden')){const a=card.getBoundingClientRect(),b=tgt.getBoundingClientRect();await card.animate([{transform:'scale(1)',opacity:1},{transform:`translate(${b.left+b.width/2-a.left-a.width/2}px,${b.top+b.height/2-a.top-a.height/2}px) scale(.12)`,opacity:.4}],{duration:380,easing:'cubic-bezier(.5,0,.8,.4)',fill:'forwards'}).finished.catch(()=>{});tgt.classList.add('pulse');setTimeout(()=>tgt.classList.remove('pulse'),700);A.coin();}
    rv.classList.add('hidden');rv.classList.remove('go');}
  // a find was revealed by the match-3
  async function onFind(rv){const id=rushUpgrade(rv.find),it=itemOf(id);rushAdd(15);G.st.finds++;crewAdd(1);cupAdd(5);
    const rr=it.rarity==='junk'?'common':it.rarity;if(rr==='epic'||rr==='legendary'||id==='oldsafe')MU.hit(rr==='legendary'?8000:5500);await S3.revealTreasure(id==='oldsafe'?'epic':rr);
    const where=rv.kind==='crate'?'CRATE CRACKED OPEN':rv.kind==='tape'?'BOX OPENED':'DUG UP';
    if(id==='oldsafe'){G.safes++;save();await showCard({where,emoji:'🔐',name:'OLD LOCKED SAFE',rar:'epic',note:'A <b>safe key</b> for your pocket.<br>Crack it from the board.',hold:1,fly:'objAlbum'});return;}
    if(id==='lockbox'){const c=nice(1.5*raw());G.cash+=c;G.earned+=c;hud();await showCard({where,emoji:'🧰',name:'RUSTY LOCKBOX',rar:'uncommon',note:'Cash inside: <b>+'+fmt(c)+'</b>',fly:'objAlbum'});return;}
    const s=setOf(id);let note=fmt(valueOf(id))+' if sold',isNew=false;
    if(s&&!G.album.sets[s].includes(id)){G.album.sets[s].push(id);isNew=true;note='<b>NEW!</b> '+SETS[s].name+' '+albumHave(s)+'/4';}
    else if(s)note='Duplicate. Sell it. '+SETS[s].name+' '+albumHave(s)+'/4';
    save();objs();const rarN=it.rarity==='junk'?'common':it.rarity;await showCard({where,emoji:it.emoji,name:it.name.toUpperCase(),rar:rarN,note,count:['rare','epic','legendary'].includes(rarN)?valueOf(id):0});
    if(s&&albumHave(s)>=4&&!G.album.done.includes(s)){G.album.done.push(s);G.safes++;G.st.coll=(G.st.coll||0)+1;nextActive();save();await collectionDone(s);}}
  async function collectionDone(s){A.finale();const S=SETS[s];S3.pirateBurst&&S3.pirateBurst();
    await showCard({where:'COLLECTION COMPLETE',emoji:S.items.map(i=>itemOf(i).emoji).join(' '),name:S.name,rar:'legendary',note:'You earned a <b>SAFE KEY</b>.<br>Crack it for cash and dock parts.',hold:1});objs();tray();msCheck();}
  // ---------- unit definitions ----------
  function unitDef(o){const n=o.kind==='curb'?1:G.unit;let def;
    const seed=(G.unit*977+13+G.clean*31+(o.kind==='curb'?997:0)+(o.attempt||0)*101)>>>0;
    def=levelDef(n,finder(o.kind==='curb'?-1:n),{big:o.kind==='big'||o.kind==='rival'||o.kind==='sealed',seed:(o.kind==='curb'||G.unit>=6)?seed:undefined});
    if(o.kind==='curb'){def.name='Curb Pile';def.moves+=3;def.pull=Math.max(40,def.pull-8);}
    def.moves+=2*G.dock;return def;}
  function giveSpecials(l){const spots=[];l.each((t,r,c)=>{if(t.k==='item'&&!t.sp&&!t.web)spots.push(t);});const want=[];if(G.truckLv>=1)want.push('truck');if(G.truckLv>=2)want.push('crow');
    want.forEach(sp=>{if(!spots.length)return;const t=spots.splice(Math.floor(rnd()*spots.length),1)[0];t.sp=sp;t.dir=rnd()<.5?'h':'v';});}
  // ---------- the unload ----------
  const lbl=$('cleanTitle');
  $('hint').onclick=()=>{if(grid&&L&&!grid.busy&&!CO.ending){const m=L.bestMove();if(m)grid.hint={a:m.a,b:m.b};}};
  function objs(){const el=$('objs');if(!el)return;const h=[];
    if(L){const n=L.need;const pill=(k,name,v,m)=>`<span class="obj ${v>=m?'done':''}" id="obj-${k}"><i data-p="${Math.min(1,v/m).toFixed(3)}"></i><b>${name} ${Math.min(v,m)}/${m}</b></span>`;
      h.push(pill('pull','PULL',L.pulled,n.pull));if(n.dig)h.push(pill('dig','TREASURE',L.dug,n.dig));if(n.unlock)h.push(pill('lock','UNLOCK',L.unlocked,n.unlock));}
    const act=G.album.active,have=albumHave(act),S=SETS[act];h.push(`<span class="obj album" id="objAlbum"><b>${S.icon} ${S.name} ${have}/4</b></span>`);el.innerHTML=h.join('');
    // progress widths come from the --p custom property via CSSOM so the HTML needs no inline style
    el.querySelectorAll('.obj i').forEach(i=>{i.style.width=Math.round(i.dataset.p*100)+'%';});}
  function updateHud(){if(!L)return;const mv=$('moves');mv.textContent=L.moves+(L.moves===1?' MOVE':' MOVES');mv.classList.toggle('low',L.moves<=4&&L.status()==='play');objs();$('rush').textContent='BEST CHAIN x'+L.stats.maxChain+' · SPECIALS '+L.stats.specials;
    }
  function saveActive(){if(!L||!CO)return;G.active={o:{kind:CO.kind,price:CO.price,title:CO.title,attempt:CO.attempt||0},def:CO.def,eng:L.save(),mercy:!!CO.mercy};save();}
  async function cleanout(o,resume){api.setBusy(true);hidePanel();document.body.classList.add('clean');tray();
    CO={...o,mercy:false,attempt:(resume&&resume.o.attempt)||o.attempt||0};let def;
    if(resume){def=resume.def;CO.mercy=!!resume.mercy;L=new Locker(def,1,resume.eng);}else{def=unitDef(CO);L=new Locker(def,def.seed*7+G.clean+(CO.attempt||0)*13);giveSpecials(L);}
    rushApply();if(P.devRush){P.devRush=0;G.rush.m=100;rushFire();}
    CO.def=def;saveActive();const nT=def.dust.filter(d=>d[3]).length+def.crate.filter(c=>c[2]).length;S3.fillLocker(def.seed,nT);haul=0;$('haul').textContent='x0';if(resume)S3.unloadTo(Math.min(1,L.pulled/L.need.pull));A.unlock();
    MU.mode('unit');
    label(resume?'RESUMED · YOUR BID IS SAFE':'UNLOADING · UNIT '+(G.unit+1),def.name.toUpperCase(),def.blurb);
    if(!resume&&o.kind!=='curb'&&(G.clean>=1||P.devMini)){const dm=P.devMini,kind=dm||MI.kinds[G.clean%3];P.devMini=null;const mg=await MI.play(kind,{level:G.L,force:!!dm});openBonus(mg);}
    await S3.enterLocker();
    lbl.textContent=o.title;$('cleanout').classList.remove('hidden');
    if(!grid){grid=new Grid($('grid'),IMG,{reveal:onFind,progress:updateHud,stepped:unloadStep,moved:(r)=>{moveProps=0;movePieces=0;rushMove(r);},fly:flyPieces,after:afterMove,bigChain:ch=>{G.st.maxChain=Math.max(G.st.maxChain,ch);}});addEventListener('resize',()=>{if(!$('cleanout').classList.contains('hidden')){grid.layout();}});}
    grid.load(L,{hint:(!resume&&def.hint&&G.clean===0)?def.hint:null});updateHud();
    $('gridTip').textContent=def.hint?'Swap the glowing pieces to make FOUR in a row!':'Swap neighbors to match 3. Four makes a Hand Truck.';
    if(resume)toast('Welcome back! '+L.moves+' moves left.',1800);
    api.setBusy(false);return new Promise(r=>{CO.done=r;if(resume&&L.status()!=='play')setTimeout(()=>afterMove({}),0);});}
  // ---------- continuous unloading: every match takes pieces out of the 3D unit, one by one, and sends them to the truck ----------
  let haul=0;
  function unloadStep(ev,chain){if(!L)return;const st=S3.lockerState(),total=st.total;if(!total)return;const frac=Math.min(1,L.pulled/L.need.pull);
    let want=Math.round(frac*total),have=total-st.left+st.queued,add=want-have;const any=ev.cleared.length+ev.broken.length>0;
    if(any)add=Math.max(add,1+Math.floor(ev.cleared.length/6));const leftN=total-have;const room=leftN-(L.goalsMet()?0:1);add=Math.min(add,Math.max(0,room));if(add>0)S3.unload(add);haulMark(Math.max(0,add),ev.cleared.length);rushHaul+=G.rush.on?ev.cleared.length:0;if(G.rush.on){A.rushPulse(chain||0);MU.rushLevel(RUSH_MOVES-G.rush.left+(chain||0));}rushAdd(Math.min(10,ev.cleared.length*.9)+(chain>=2?chain*2.5:0)+(ev.fired?ev.fired.length*5:0));}
  // ---- T4 opening mini-games: a grade 0..3 gives a small earned bonus; it never blocks the unit ----
  const MI=mountMinis({G,$,save,toast});
  function openBonus(r){if(!r||r.skipped&&!r.auto||!L)return;const gr=r.grade||0;if(gr>=2){L.moves+=gr-1;}if(gr>=3)rushAdd(25);if(gr>=1||r.auto)setTimeout(()=>banner(['','OPENED','NICE OPENING!','PERFECT OPENING!'][gr]||'OPENED',gr>=3?'+2 moves and a Rush boost':gr===2?'+1 move':'No bonus',1500),600);}
  // ---- RUSH: the signature meter. Builds from matches, discoveries and combos. Fires into a few free moves where chains go wild. ----
  const RUSH_MOVES=6,RUSH_LUCK=.55;let rushHaul=0;
  function rushUI(){const R=G.rush,f=$('rfill'),b=$('rushBtn');if(!f)return;f.style.width=(R.on?Math.round(R.left/RUSH_MOVES*100):Math.min(100,Math.round(R.m)))+'%';b.classList.toggle('hidden',!(R.m>=100&&!R.on));$('rushRow').querySelector('.rlabel').textContent=R.on?'RUSH x'+R.left:'RUSH';}
  function rushAdd(n){const R=G.rush;if(R.on||!L)return;const was=R.m;R.m=Math.min(100,R.m+n);if(was<100&&R.m>=100){A.rushReady();banner('RUSH READY!','Tap GO! to fire it',1500);}rushUI();}
  function rushApply(){const R=G.rush;if(L)L.luck=R.on?RUSH_LUCK:0;document.body.classList.toggle('rush',!!R.on);rushUI();}
  function rushFire(){const R=G.rush;if(R.on||R.m<100||!L)return;R.on=true;R.left=RUSH_MOVES;R.fires++;rushHaul=0;rushApply();A.rushStart();MU.mode('rush');MU.rushLevel(0);MO.begin(3);setTimeout(()=>MO.end(),900);banner('RUSH!',RUSH_MOVES+' free moves · chains go wild',1800);grid&&grid.doShake&&grid.doShake(12);save();}
  function rushEnd(){const R=G.rush;if(!R.on)return;R.on=false;R.left=0;R.m=0;if(L)L.luck=0;document.body.classList.remove('rush');A.rushEnd();MU.mode($('cleanout').classList.contains('hidden')?'board':'unit');if(rushHaul>(G.rec&&G.rec.rush||0)){G.rec=G.rec||{props:0,pieces:0,chain:0};const had=G.rec.rush>0;G.rec.rush=rushHaul;if(had)setTimeout(()=>banner('RECORD RUSH!',rushHaul+' pieces in one Rush',2000),1700);}banner('RUSH OVER',rushHaul+' pieces pulled',1500);rushUI();save();}
  function rushMove(r){const R=G.rush;if(R.on){if(L)L.moves++;}else if(r&&r.kind==='combo')rushAdd(12);}
  function rushAfter(){const R=G.rush;if(!R.on)return;R.left--;rushUI();if(R.left<=0)rushEnd();}
  $('rushBtn').addEventListener('click',rushFire);
  // Rush finds roll one rarity higher (earned in play only)
  const RK=['junk','common','uncommon','rare','epic','legendary'];
  function rushUpgrade(id){if(!G.rush.on||id==='oldsafe'||id==='lockbox'||!itemOf(id)||Math.random()>.7)return id;const it=itemOf(id),cur=RK.indexOf(it.rarity),t=IT.tierAt(G.L);
    const c=IT.CAT.filter(i=>i.set&&G.album.sets[i.set]&&!i.lockbox&&i.tier<=t&&RK.indexOf(i.rarity)>cur);if(!c.length)return id;const lo=Math.min(...c.map(i=>RK.indexOf(i.rarity))),q=c.filter(i=>RK.indexOf(i.rarity)===lo);return q[Math.floor(Math.random()*q.length)].id;}
  // ---- hauls: how much one move pulls out, with records ----
  let moveProps=0,movePieces=0,seq=0;const HAUL=[[30,'MOTHERLOAD!'],[20,'TRUCKLOAD!'],[12,'BIG HAUL!']];
  S3.setPropHook((n,q)=>{if(!q){seq=0;return;}seq++;A.tick(Math.min(11,Math.floor(seq/2)));if(seq%5===0)A.coin();});
  // callouts follow how many PIECES one move clears (median 3, 12+ about 1 move in 10, 20+ about 1 in 30, 30+ rare), so spectacle matches rarity
  function haulMark(add,pieces){const before=movePieces;movePieces+=pieces;moveProps+=add;for(const [n,t] of HAUL){if(before<n&&movePieces>=n){if(grid)grid.float(t,grid.gW/2,grid.gW*.35,grid.cell*(n>=30?1.5:n>=20?1.25:1.05),n>=30?'#ff3a2a':n>=20?'#ff7a3a':'#ffd36b',n>=20?1800:1200);if(n>=20){A.combo&&A.combo();A.finale&&n>=30&&A.finale();grid&&grid.doShake&&grid.doShake(n>=30?22:14);}break;}}}
  function haulRecord(){G.rec=G.rec||{props:0,pieces:0,chain:0};let hit='';if(moveProps>=10&&moveProps>G.rec.props){const had=G.rec.props>0;G.rec.props=moveProps;if(had)hit='most props pulled in one move: '+moveProps;}
    if(movePieces>G.rec.pieces){const had=G.rec.pieces>=8;G.rec.pieces=movePieces;if(had&&movePieces>=12&&!hit)hit='biggest combo: '+movePieces+' pieces';}
    if(L&&L.stats.maxChain>G.rec.chain){G.rec.chain=L.stats.maxChain;}
    if(hit){setTimeout(()=>banner('NEW RECORD!',hit,2000),500);A.rank&&A.rank(true);}}
  const fcv=$('fly'),fx=fcv.getContext('2d'),flies=[];let flyRaf=0;
  function flyPieces(list){const g=grid.cv.getBoundingClientRect(),cs=grid.cell,t=$('cartChip').getBoundingClientRect();if(fcv.width!==innerWidth){fcv.width=innerWidth;fcv.height=innerHeight;}
    const tx=t.left+t.width/2,ty=t.top+t.height/2,now=performance.now();list.slice(0,16).forEach((o,i)=>{flies.push({img:IMG[o.t<0?0:o.t],x:g.left+(o.x+.5)*cs,y:g.top+(o.y+.5)*cs,tx,ty,t0:now+i*28,dur:520+Math.random()*120,s:cs*.8});});if(!flyRaf)flyRaf=requestAnimationFrame(flyLoop);}
  function flyLoop(now){fx.clearRect(0,0,fcv.width,fcv.height);for(let i=flies.length-1;i>=0;i--){const f=flies[i],k=(now-f.t0)/f.dur;if(k<0)continue;if(k>=1){flies.splice(i,1);haul++;$('haul').textContent='x'+haul;const c=$('cartChip');c.classList.remove('bump');void c.offsetWidth;c.classList.add('bump');if(haul%4===0)A.tick(haul%9);continue;}
      const e=k*k*(3-2*k),x=f.x+(f.tx-f.x)*e,y=f.y+(f.ty-f.y)*e-Math.sin(k*Math.PI)*70,sc=1-k*.6;fx.save();fx.translate(x,y);fx.rotate(k*5);fx.globalAlpha=1-k*.2;if(f.img&&f.img.complete)fx.drawImage(f.img,-f.s*sc/2,-f.s*sc/2,f.s*sc,f.s*sc);fx.restore();}
    flyRaf=flies.length?requestAnimationFrame(flyLoop):0;if(!flies.length)fx.clearRect(0,0,fcv.width,fcv.height);}
  function tip(msg,ms=2600){const t=$('gridTip');t.textContent=msg;t.classList.add('flash');clearTimeout(tip.t);tip.t=setTimeout(()=>{t.classList.remove('flash');},ms);}
  async function unstick(){if(!L||L.status()!=='play'||L.hasMove())return;
    if(L.shake()){A.shake();grid.doShake(8);grid.float('SHAKE THE SHELVES',grid.gW/2,grid.gW/2,grid.cell*.55,'#fff3d6',1100);grid.spr.forEach(s=>{s.vy=-4;});await wait(520);if(L.hasMove())return;}
    const rest=L.digRest();for(const f of rest){if(f.find)await onFind({find:f.find,kind:f.crate?'crate':'dust'});}updateHud();
    if(L.status()==='play'&&!L.hasMove())L.moves=0;}
  async function afterMove(out){if(!L||!CO||CO.ending)return;G.st.maxChain=Math.max(G.st.maxChain,L.stats.maxChain);haulRecord();rushAfter();saveActive();updateHud();
    if(L.status()==='play')await unstick();
    const st=L.status();
    if(st==='play'){if(L.moves===3&&!CO.w3){CO.w3=1;tip('3 moves left. Make a special!');}return;}
    CO.ending=true;api.setBusy(true);
    if(st==='win')await doWin();else await doOut();}
  const tix=k=>k==='big'||k==='rival'||k==='sealed'?1:0;
  async function doWin(){const spare=L.moves;S3.lockerDone();await grid.finale();G.active=null;
    const stars=spare>=6?3:spare>=3?2:1;let salv=nice(PE.salvage*.5*L.salvage*raw());
    G.cash+=salv;G.earned+=salv;const loot=L.finds.filter(id=>id!=='oldsafe'&&id!=='lockbox');const rows=loot.map(id=>{const r=addToTruck(id,true);return `<div class="loot lr"><span class="emoji">${itemOf(id).emoji}</span><span class="desc">${itemOf(id).name} ${rarityTag(id)}<small>${r.truck?'into the truck':'truck full: sold at curb price'}</small></span><b>${r.truck?fmt(valueOf(id)):'+'+fmt(r.curb)}</b></div>`;}).join('');
    G.clean++;if(CO.kind!=='curb'){G.unit++;G.L++;}const t=tix(CO.kind);G.tickets+=t;let roll=0;if(G.rolls<MAX_ROLLS){G.rolls++;roll++;}if(stars===3&&G.rolls<MAX_ROLLS){G.rolls++;roll++;}
    const chainBonus=L.stats.maxChain*2;cupAdd(10+chainBonus+(stars-1)*4);cupUnit();hud();$('cleanout').classList.add('hidden');
    const st='★'.repeat(stars)+'<span class="dim">'+'★'.repeat(3-stars)+'</span>';
    A.finale();
    const prm=modal(`<div class="eyebrow">UNIT SOLD OUT · ${spare} MOVES SPARE</div><h2>${esc(CO.def.name)}</h2><div class="stars">${st}</div>${rows}
      <div class="loot lr"><span class="emoji">🧹</span><span class="desc">Junk salvage<small>${L.stats.specials} specials · best chain x${L.stats.maxChain}${L.stats.comboName?' · '+L.stats.comboName:''}</small></span><b class="cu" data-to="${salv}">+${fmt(0)}</b></div>
      <div class="loot lr"><span class="emoji">🎲</span><span class="desc">${roll?'Board rolls earned'+(stars===3?'<small>3 stars: bonus roll</small>':''):'Rolls are full (max 5)'}</span><b>+${roll}</b></div>${t?'<div class="loot lr"><span class="emoji">🎟️</span><span class="desc">Lucky Slot spin<small>big units pay one</small></span><b>+1</b></div>':''}
      <div class="loot lr"><span class="emoji">🏆</span><span class="desc">Sunnyvale Cup<small>${cupLine()}</small></span><b>+${10+chainBonus+(stars-1)*4}</b></div><button class="primary" data-act="closeModal">BACK TO THE BOARD</button>`,false);
    P.countUps();await prm;await endClean();await afterUnit();}
  P.countUps=(salv)=>{document.querySelectorAll('.cu').forEach(el=>{const to=+el.dataset.to,t0=performance.now();const f=()=>{const k=Math.min(1,(performance.now()-t0)/900);el.textContent='+'+fmt(Math.round(to*k));if(k<1)requestAnimationFrame(f);};f();});};
  async function doOut(){A.bad&&A.bad();const left=L.need.pull-L.pulled,pct=L.pulled/L.need.pull;
    const mercyOk=!CO.mercy&&pct>=.72;const ms=[];if(left>0)ms.push(left+' pieces short');if(L.dug<L.need.dig)ms.push((L.need.dig-L.dug)+' treasure left');if(L.unlocked<L.need.unlock)ms.push((L.need.unlock-L.unlocked)+' lock'+(L.need.unlock-L.unlocked>1?'s':'')+' left');const miss=ms.join(' · ')||'almost';
    const a=await modal(`<div class="eyebrow">OUT OF MOVES · ${miss}</div><h2>${pct>=.72?'So close!':'Out of moves.'}</h2><p>Only a fully sold-out unit earns a board roll.</p>
      ${mercyOk?`<div class="loot"><span class="emoji">⏱️</span><span class="desc">One more push<small>+3 free moves, once. You were close.</small></span><button class="primary" data-act="outA" data-a="push">+3 MOVES</button></div>`:''}
      <div class="loot"><span class="emoji">📦</span><span class="desc">Keep what you dug up<small>${L.finds.length} find${L.finds.length===1?'':'s'} + half salvage · <b>no roll</b></small></span><button class="secondary" data-act="outA" data-a="keep">Keep</button></div>
      <div class="loot"><span class="emoji">🔁</span><span class="desc">Try again free<small>same unit, fresh stuff. Your bid is never charged again.</small></span><button class="${mercyOk?'secondary':'primary'}" data-act="outA" data-a="retry">Retry</button></div>`,false);
    if(a==='push'){CO.mercy=true;CO.ending=false;L.moves+=3;saveActive();updateHud();api.setBusy(false);A.coin();await unstick();if(L.status()!=='play'){CO.ending=false;await afterMove({});}grid.float('+3 MOVES!',grid.gW/2,grid.gW/2,grid.cell*.8,'#9be27f',1200);return;}
    if(a==='retry'){CO.ending=false;CO.attempt=(CO.attempt||0)+1;const def=unitDef(CO);CO.def=def;L=new Locker(def,def.seed*7+G.clean+CO.attempt*13,null);giveSpecials(L);rushApply();const nT2=def.dust.filter(d=>d[3]).length+def.crate.filter(c=>c[2]).length;S3.fillLocker(def.seed,nT2);haul=0;$('haul').textContent='x0';await S3.enterLocker();grid.load(L,{});updateHud();saveActive();api.setBusy(false);await unstick();return;}
    const partial=nice(PE.salvage*.25*L.salvage*raw());G.cash+=partial;G.earned+=partial;G.active=null;const loot=L.finds.filter(id=>id!=='oldsafe'&&id!=='lockbox');loot.forEach(id=>addToTruck(id,true));G.clean++;cupUnit();hud();$('cleanout').classList.add('hidden');
    await modal(`<div class="eyebrow">PARTLY UNLOADED · NO ROLL</div><h2>${esc(CO.def.name)}</h2>${loot.map(id=>`<div class="loot"><span class="emoji">${itemOf(id).emoji}</span><span class="desc">${itemOf(id).name}<small>into the truck</small></span><b>${fmt(valueOf(id))}</b></div>`).join('')}<div class="loot"><span class="emoji">🧹</span><span class="desc">Half salvage</span><b>+${fmt(partial)}</b></div><p class="note">${G.rolls?'You still have '+G.rolls+' roll'+(G.rolls>1?'s':'')+'.':'No rolls? The free Curb Pile always pays a roll when you sell it out.'}</p><button class="primary" data-act="closeModal">BACK TO THE BOARD</button>`,false);
    await endClean();await afterUnit();}
  handlers.outA=d=>closeModal(d.a);
  async function endClean(){document.body.classList.remove('rush');$('cleanout').classList.add('hidden');document.body.classList.remove('clean');G.active=null;MU.mode('yard');await S3.exitLocker();S3.followPirate();api.setBusy(false);G.usedHere=true;L=null;save();const d=CO.done;CO=null;if(d)d();}
  // after every unit: scripted surge, milestones, safes
  async function afterUnit(){msCheck();if(G.unit===2&&!G.ms.mk1&&G.clean>=2){G.ms.mk1=1;startMarket('toys','surge',1.7,7);await wait(1200);}
    if(G.safes>0){await wait(500);await safeCrack();}await cupEnd();}
  // ---------- tray (goals always visible) ----------
  function cupRank(){const all=[{n:'YOU',p:G.cup.pts,me:1}].concat(G.cup.rivals.map(r=>({n:r.n,p:r.p})));all.sort((a,b)=>b.p-a.p);return {all,rank:all.findIndex(x=>x.me)+1};}
  function cupLine(){const r=cupRank();return 'Cup '+G.cup.n+': #'+r.rank+' of 6 · '+G.cup.pts+' pts';}
  function nextMs(){return MS.find(m=>!G.ms[m.id]);}
  function tray(){const el=$('goals');if(!el)return;const act=G.album.active,S=SETS[act],r=cupRank(),m=nextMs(),cr=G.crew;
    const chip=(k,cls,html)=>`<button class="chip ${cls||''}" data-act="goal" data-k="${k}">${html}</button>`;
    const h=[];
    h.push(chip('album',G.safes?'ready':'',G.safes?`<b>🔐 SAFE READY</b><small>tap to crack · ${G.safes}</small>`:`<b>${S.icon} ${S.name}</b><small>${albumHave(act)}/4 cards</small>`));
    h.push(chip('cup','',`<b>🏆 CUP ${G.cup.n} · #${r.rank}</b><small>${G.cup.pts} pts · ${G.cup.len-G.cup.units} units left</small>`));
    h.push(chip('crew','',`<b>⛏️ CREW CHEST</b><small>${cr.n}/${cr.goal} dug</small>`));
    h.push(m?chip('ms','',`<b>⭐ ${m.t.toUpperCase()}</b><small>${Math.min(m.n,m.f())}/${m.n}${G.parts?' · parts '+G.parts:''}</small>`):chip('ms','',`<b>⭐ ALL MILESTONES</b><small>parts ${G.parts}</small>`));
    if(G.mk){const nm=G.mk.set==='*rare'?'RARE FINDS':(MKSET[G.mk.set]||'').toUpperCase();h.push(chip('mk',G.mk.m>1?'up':'down',`<b>${G.mk.m>1?'▲':'▼'} ${nm} ${G.mk.m>1?'+':''}${Math.round((G.mk.m-1)*100)}%</b><small>${G.mk.left} stops left</small>`));}
    el.innerHTML=h.join('');}
  P.tray=tray;
  handlers.goal=async d=>{if(api.getBusy())return;const k=d.k;
    if(k==='album'){if(G.safes>0){await safeCrack();api.boardPanel();return;}await albumView();}
    else if(k==='cup')await cupView();else if(k==='crew')await crewView();else if(k==='ms')await msView();else if(k==='mk')await modal(`<div class="eyebrow">MARKET EVENT</div><h2>${G.mk.kind==='glut'?'Prices are down':'Prices are up'}</h2><p>${G.mk.set==='*rare'?'Rare finds':MKSET[G.mk.set]} sell for <b>${G.mk.m>1?'+':''}${Math.round((G.mk.m-1)*100)}%</b> at both shops for ${G.mk.left} more stops. ${G.mk.m>1?'Hold the right items and sell at the right shop.':'Hold your stock until it ends.'}</p><button class="primary" data-act="closeModal">GOT IT</button>`);};
  async function albumView(){const rows=ORDER.map(s=>{const S=SETS[s];return `<div class="alb ${G.album.done.includes(s)?'done':''}"><b>${S.icon} ${S.name} ${albumHave(s)}/4</b><span>${S.items.map(i=>`<i class="${G.album.sets[s].includes(i)?'have':''}">${G.album.sets[s].includes(i)?itemOf(i).emoji:'?'}</i>`).join('')}</span></div>`;}).join('');
    await modal(`<div class="eyebrow">YOUR ALBUM</div><h2>Fill a set. Win a safe.</h2>${rows}<p class="note">Treasure under the dust leans toward the set you are filling. A full set pays a safe key. A safe pays dock parts for more moves in every unit.</p><button class="primary" data-act="closeModal">NICE</button>`);}
  async function cupView(){const r=cupRank();const rows=r.all.map((x,i)=>`<div class="cup ${x.me?'me':''}"><i>${i+1}</i><b>${esc(x.n)}</b><span>${x.p}</span></div>`).join('');
    const ms=CUP_MS.map(m=>`<span class="${G.cup.claimed.includes(m.p)?'got':G.cup.pts>=m.p?'got':''}">${m.p}: ${m.t}</span>`).join('');
    await modal(`<div class="eyebrow">SUNNYVALE CUP ${G.cup.n} · ${G.cup.len-G.cup.units} UNITS LEFT</div><h2>You are #${r.rank}</h2>${rows}<div class="cupms">${ms}</div><p class="note">Points: each unit sold out, each treasure, chains, and stealing from rivals. Top 3 win prizes at the end. Local rivals, no real players.</p><button class="primary" data-act="closeModal">LET'S GO</button>`);}
  async function crewView(){const c=G.crew;const pr=modal(`<div class="eyebrow">CREW DIG · ${MATES.join(', ')}</div><h2>${c.n} of ${c.goal} dug</h2><div class="bar big"><i id="crewBar"></i></div><p>Every treasure you dig adds one. Your crew digs too. At ${c.goal}, the chest opens for everyone.</p><p class="note">The crew is simulated on this device. No real players, no purchases.</p><button class="primary" data-act="closeModal">NICE</button>`);$('crewBar').style.width=Math.round(c.n/c.goal*100)+'%';await pr;}
  async function msView(){const rows=MS.map(m=>`<div class="loot ${G.ms[m.id]?'done':''}"><span class="emoji">${G.ms[m.id]?'✅':'⭐'}</span><span class="desc">${m.t}<small>${G.ms[m.id]?'done':Math.min(m.n,m.f())+'/'+m.n} · ${m.tx}</small></span></div>`).join('');const R=G.rec||{props:0,pieces:0,chain:0};const rec=`<div class="loot"><span class="desc">PERSONAL RECORDS<small>Most props pulled in one move: ${R.props} · Biggest combo: ${R.pieces} pieces · Longest chain: ${R.chain} · Biggest Rush: ${R.rush||0} pieces · Rushes fired: ${(G.rush&&G.rush.fires)||0}</small></span></div>`;await modal(`<div class="eyebrow">BUSINESS MILESTONES</div><h2>Grow the business</h2>${rec}${rows}<button class="primary" data-act="closeModal">OK</button>`);}
  // ---------- milestones ----------
  const MS=[
    {id:'u1',t:'Unload your first unit',f:()=>G.clean,n:1,r:{cash:2},tx:'cash'},
    {id:'chain4',t:'Make a 4-step chain',f:()=>G.st.maxChain,n:4,r:{roll:1},tx:'+1 roll'},
    {id:'coll',t:'Finish a collection',f:()=>G.album.done.length,n:1,r:{cash:3},tx:'cash'},
    {id:'crack',t:'Crack a safe',f:()=>G.st.safes,n:1,r:{part:1},tx:'1 dock part'},
    {id:'sell6',t:'Sell 6 items',f:()=>G.sold,n:6,r:{cash:3,roll:1},tx:'cash + roll'},
    {id:'rival',t:'Win a rival auction',f:()=>G.st.rivals,n:1,r:{part:1},tx:'1 dock part'},
    {id:'stall',t:'Build a market stall',f:()=>G.flea,n:1,r:{roll:2},tx:'+2 rolls'},
    {id:'u6',t:'Sell out 6 units',f:()=>G.unit,n:6,r:{safe:1},tx:'a safe key'}];
  P.reward=(r,quiet)=>{const out=[];if(r.cash){const c=nice(r.cash*raw());G.cash+=c;G.earned+=c;out.push(fmt(c));}if(r.roll){const k=Math.min(r.roll,MAX_ROLLS-G.rolls);if(k>0)G.rolls+=k;out.push('+'+r.roll+' roll'+(r.roll>1?'s':''));}if(r.part){G.parts+=r.part;out.push(r.part+' dock part'+(r.part>1?'s':''));}if(r.safe){G.safes+=r.safe;out.push('a safe key');}hud();tray();return out.join(' + ');};
  function msCheck(){let any=false;MS.forEach(m=>{if(!G.ms[m.id]&&m.f()>=m.n){G.ms[m.id]=1;any=true;const t=P.reward(m.r);setTimeout(()=>{banner('MILESTONE!',m.t+' · '+t,2600);A.finale();S3.pirateBurst&&S3.pirateBurst();},any?250:0);}});if(any){save();tray();}}
  P.msCheck=msCheck;
  // ---------- Sunnyvale Cup ----------
  function cupAdd(p){const before=cupRank().rank;G.cup.pts+=p;const after=cupRank().rank;
    CUP_MS.forEach(m=>{if(G.cup.pts>=m.p&&!G.cup.claimed.includes(m.p)){G.cup.claimed.push(m.p);const t=P.reward(m.r);setTimeout(()=>banner('CUP PRIZE!',m.p+' pts: '+t,2400),400);A.rank(true);}});
    if(after<before){A.rank(true);const pass=cupRank().all[after]; toast('🏆 You passed '+(pass?esc(pass.n):'a rival')+'! Now #'+after,1800);}tray();}
  P.cupAdd=cupAdd;
  function cupUnit(){const c=G.cup;c.units++;c.rivals.forEach((r,i)=>{r.p+=Math.round((6+rnd()*9)*(.8+i*.08)*(1+c.n*.12));});tray();}
  P.cupRoll=()=>{G.cup.rivals.forEach(r=>{if(rnd()<.6)r.p+=1+Math.floor(rnd()*3);});};
  async function cupEnd(){const c=G.cup;if(c.units<c.len)return;const r=cupRank();const rank=r.rank;A.rank(rank<=3);
    const rows=r.all.map((x,i)=>`<div class="cup ${x.me?'me':''}"><i>${i+1}</i><b>${esc(x.n)}</b><span>${x.p}</span></div>`).join('');
    const prize=rank===1?{cash:8,safe:2,part:2}:rank===2?{cash:5,safe:1,part:1}:rank===3?{cash:3,part:1}:{cash:1};const t=P.reward(prize);
    await modal(`<div class="eyebrow">SUNNYVALE CUP ${c.n} · FINAL</div><h2>${rank===1?'YOU WON THE CUP!':'You finished #'+rank}</h2>${rows}<div class="loot"><span class="emoji">🏆</span><span class="desc">Prize<small>${t}</small></span></div><button class="primary" data-act="closeModal">NEXT CUP</button>`,false);
    G.cup=newCup(c.n+1);save();tray();}
  P.cupEnd=cupEnd;
  // ---------- crew chest ----------
  function crewAdd(k){G.crew.n+=k;tray();}
  P.crewRoll=async()=>{const c=G.crew;if(rnd()<.7){const m=MATES[Math.floor(rnd()*3)];c.n++;toast('⛏️ '+m+' dug up a find! Crew chest '+c.n+'/'+c.goal,1500);tray();}
    if(c.n>=c.goal){c.n-=c.goal;c.goal+=2;c.opened++;const cash=nice(4*raw());G.cash+=cash;G.earned+=cash;G.parts++;const r=G.rolls<MAX_ROLLS?1:0;G.rolls+=r;hud();A.safeOpen();
      await showCard({where:'CREW CHEST OPENED',emoji:'🎁',name:'TEAM CHEST',rar:'rare',note:`<b>${fmt(cash)}</b> + 1 dock part${r?' + 1 roll':''}<br>Your crew dug it together.`,hold:1,fly:'goals'});tray();}};
  // ---------- safe cracking ----------
  async function safeCrack(){if(G.safes<=0)return;G.safes--;save();tray();api.setBusy(true);hidePanel();MU.mode('safe');
    const first=!G.st.safes;let tumbler=0,strikes=0,angle=0,zone=Math.random()*6.28,stopped=false,last=performance.now();const W=[.95,.8,.66];
    const body=`<div class="eyebrow">OLD SAFE · STOP THE NEEDLE IN THE GREEN</div><h2 id="safeH">Tumbler 1 of 3</h2><canvas id="dial" class="dial" width="300" height="300"></canvas><div class="tumb"><i id="t0"></i><i id="t1"></i><i id="t2"></i></div><button class="primary" id="crackBtn" data-act="crackTap">CRACK!</button><p class="note" id="safeN">Tap when the needle is in the green. Three misses jam it: then it opens half empty.</p>`;
    const done=modal(body,false);const cv=$('dial'),c=cv.getContext('2d');let raf;let resolveGame;const fin=new Promise(r=>resolveGame=r);
    const draw=now=>{const dt=Math.min(.05,(now-last)/1000);last=now;if(!stopped)angle=(angle+dt*(2.7+tumbler*1.1))%6.2832;const cx=150,cy=150;c.clearRect(0,0,300,300);
      c.fillStyle='#6b7b8c';c.strokeStyle='#3a2210';c.lineWidth=8;c.beginPath();c.arc(cx,cy,138,0,7);c.fill();c.stroke();c.fillStyle='#e9eef2';c.beginPath();c.arc(cx,cy,112,0,7);c.fill();c.lineWidth=4;c.stroke();
      c.strokeStyle='#3a2210';c.lineWidth=2;for(let i=0;i<40;i++){const a=i/40*6.2832,l=i%5?6:12;c.beginPath();c.moveTo(cx+Math.cos(a)*(112-l),cy+Math.sin(a)*(112-l));c.lineTo(cx+Math.cos(a)*112,cy+Math.sin(a)*112);c.stroke();}
      c.strokeStyle='#3fbf5a';c.lineWidth=18;c.lineCap='butt';c.beginPath();c.arc(cx,cy,96,zone-W[tumbler]/2,zone+W[tumbler]/2);c.stroke();
      c.strokeStyle='#3a2210';c.lineWidth=6;c.lineCap='round';c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(angle)*100,cy+Math.sin(angle)*100);c.stroke();c.strokeStyle='#e8691a';c.lineWidth=3;c.stroke();
      c.fillStyle='#3a2210';c.beginPath();c.arc(cx,cy,14,0,7);c.fill();c.fillStyle='#ffcf5a';c.beginPath();c.arc(cx,cy,7,0,7);c.fill();
      c.fillStyle='#3a2210';c.font='20px "Luckiest Guy",system-ui';c.textAlign='center';c.fillText(tumbler+1+'/3',cx,cy+50);raf=requestAnimationFrame(draw);};raf=requestAnimationFrame(draw);
    let tapN=0;P.safe={angle:()=>angle,zone:()=>zone,aim:()=>{angle=zone;},tap:()=>handlers.crackTap(),state:()=>({tumbler,strikes})};
    handlers.crackTap=async()=>{if(stopped)return;const d=Math.abs(((angle-zone+Math.PI*3)%(Math.PI*2))-Math.PI);const hit=d<=W[tumbler]/2;stopped=true;tapN++;
      if(hit){A.dialStop(true);$('t'+tumbler).classList.add('on');if(navigator.vibrate)try{navigator.vibrate(25);}catch(e){}tumbler++;$('safeN').textContent=['CLICK!','CLICK CLICK!','OPEN!'][tumbler-1];
        if(tumbler>=3){cancelAnimationFrame(raf);await wait(500);resolveGame({ok:true,strikes});return;}await wait(520);zone=Math.random()*6.28;$('safeH').textContent='Tumbler '+(tumbler+1)+' of 3';stopped=false;}
      else{A.dialStop(false);strikes++;$('t'+Math.min(2,tumbler)).classList.add('miss');setTimeout(()=>{const e=$('t'+Math.min(2,tumbler));e&&e.classList.remove('miss');},300);$('safeN').textContent=strikes>=3?'JAMMED! The crew pries it open.':'Missed! '+(3-strikes)+' tries left.';
        if(strikes>=3){cancelAnimationFrame(raf);await wait(700);resolveGame({ok:false,strikes});return;}await wait(420);stopped=false;}};
    const res=await fin;closeModal(null);await done;P.safe=null;
    G.st.safes++;const perfect=res.ok&&res.strikes===0;const cash=nice((res.ok?3.5:1.6)*raw()+(perfect?raw():0)),parts=first?2:(res.ok?(perfect?2:1):1);
    G.cash+=cash;G.earned+=cash;G.parts+=parts;hud();A.safeOpen();S3.pirateBurst&&S3.pirateBurst();if(navigator.vibrate)try{navigator.vibrate([30,50,60]);}catch(e){}
    let bonus='';if(res.ok&&rnd()<.5){const it=['tinrobot','silverdollar','card','stamp'][Math.floor(rnd()*4)];addToTruck(it,true);bonus=`<div class="loot lr"><span class="emoji">${itemOf(it).emoji}</span><span class="desc">${itemOf(it).name} ${rarityTag(it)}<small>inside the safe</small></span><b>${fmt(valueOf(it))}</b></div>`;}
    const prs=modal(`<div class="eyebrow">${res.ok?(perfect?'PERFECT CRACK':'SAFE OPEN'):'SAFE PRIED OPEN'}</div><h2>${res.ok?'Click-click-OPEN!':'Half empty, but yours.'}</h2><div class="loot lr"><span class="emoji">💵</span><span class="desc">Cash inside</span><b class="cu" data-to="${cash}">+${fmt(0)}</b></div><div class="loot lr"><span class="emoji">⚙️</span><span class="desc">Dock parts<small>spend them on a Loading Dock at an upgrade space: +2 moves in every unit</small></span><b>+${parts}</b></div>${bonus}<button class="primary" data-act="closeModal">${G.parts?'GREAT':'OK'}</button>`,false);
    P.countUps();await prs;MU.mode('yard');msCheck();tray();api.setBusy(false);}
  P.safeCrack=safeCrack;
  // ---------- sealed-bid auction (alternates with Big Earl) ----------
  P.rival=async(earlOld)=>{G.rivalN++;if(G.rivalN%2===1)return earlOld();
    const base=nice(3*raw());if(G.cash<Math.round(base*.8)){S3.earlFocus();bubble('Sealed-bid night. Come back with '+fmt(Math.round(base*.8))+'.',2400);await wait(1500);S3.followPirate();return;}
    S3.earlFocus();label('SEALED-BID AUCTION','One envelope. Highest wins.','Losing bids are refunded.');
    const tiers=[.8,1,1.3,1.7].map(m=>({m,v:nice(base*m)}));const riv=[0,1,2].map(i=>({n:RIV[i],b:Math.round(base*(.72+rnd()*.95))}));
    const pick=await modal(`<div class="eyebrow">SEALED-BID AUCTION</div><h2>Pick your envelope</h2><p>Prize: a <b>sealed estate</b> with extra treasure. Three rivals each bid in secret. Highest bid wins. If you lose, <b>you pay nothing</b> and steal 3 Cup points.</p>
      <div class="tiers">${tiers.map((t,i)=>`<button class="secondary" data-act="envPick" data-i="${i}" ${G.cash>=t.v?'':'disabled'}>${fmt(t.v)}<small>${['safe','fair','bold','all-in'][i]}</small></button>`).join('')}</div><button class="secondary" data-act="envPick" data-i="-1">Pass</button><p class="note">You have ${fmt(G.cash)}. Rivals: ${riv.map(r=>r.n).join(', ')}.</p>`,false);
    if(pick==null||+pick<0){S3.followPirate();return;}const mine=tiers[+pick].v;
    const flipP=modal(`<div class="eyebrow">OPENING THE ENVELOPES</div><h2 id="envH">Your bid: ${fmt(mine)}</h2><div class="envs" id="envs">${riv.map((r,i)=>`<div class="env" id="env${i}"><b>${esc(r.n)}</b><span>???</span></div>`).join('')}</div><button class="primary hidden" id="envGo" data-act="closeModal">OK</button>`,false);
    const win=riv.every(r=>mine>r.b);
    for(let i=0;i<3;i++){await wait(850);A.suspense(i+2);A.tick(i+2);const e=$('env'+i);if(!e)break;e.classList.add('open');e.lastChild.textContent=fmt(riv[i].b);e.classList.add(riv[i].b>=mine?'beat':'lose');}
    await wait(700);const h=$('envH'),go=$('envGo');if(h)h.textContent=win?'YOU WIN THE ENVELOPE!':'Outbid!';if(win){A.finale();}else A.bad();if(go){go.classList.remove('hidden');go.textContent=win?'UNLOAD IT':'OK';}
    await flipP;
    if(!win){cupAdd(3);S3.followPirate();return;}
    G.cash-=mine;G.st.rivals++;G.earl.beat++;cupAdd(14);hud();msCheck();S3.followPirate();await cleanout({kind:'sealed',price:mine,title:'SEALED ESTATE'});};
  handlers.envPick=d=>closeModal(d.i);
  P.earlWin=()=>{G.st.rivals++;cupAdd(8);msCheck();};
  // ---------- upgrade space: flea stall, truck (cash), Loading Dock (parts) ----------
  P.upgrade=async()=>{const fp=S3.fleaPos();fp.y+=1.4;const port=innerWidth<innerHeight;S3.focus(fp,{dist:port?15:11,h:port?8:6.5});label('BUSINESS UPGRADE','Build your empire.','Parts come from safes. Cash builds the rest.');
    const f=api.cost.flea(),t=api.cost.truck(),dk=G.dock>=3?null:G.dock+1;const names=['Yard sale table','Market stall','Pirate Flea shop'];
    const a=await modal(`<div class="eyebrow">BUSINESS UPGRADE · ${fmt(G.cash)} · ${G.parts} PARTS</div><h2>Grow the business</h2>
      <div class="loot"><span class="emoji">⚙️</span><span class="desc">${dk?'Loading Dock '+dk:'Loading Dock maxed'}<small>${dk?'+2 moves in EVERY unit · costs '+dk+' part'+(dk>1?'s':'')+(G.parts>=dk?'':' (you have '+G.parts+')'):'+'+G.dock*2+' moves per unit'}</small></span>${dk?`<button class="primary" data-act="upPick" data-k="dock" ${G.parts>=dk?'':'disabled'}>${dk} ⚙️</button>`:'<b>✓</b>'}</div>
      <div class="loot"><span class="emoji">🛻</span><span class="desc">${t?api.S3.truckName(G.truckLv+1):'Truck maxed'}<small>${t?'carry '+(G.cap+4)+' items · every unit starts with '+(G.truckLv===0?'a Hand Truck':'a Hand Truck and a Crowbar'):'carries '+G.cap}</small></span>${t?`<button class="secondary" data-act="upPick" data-k="truck" ${G.cash>=t?'':'disabled'}>${fmt(t)}</button>`:'<b>✓</b>'}</div>
      <div class="loot"><span class="emoji">🏪</span><span class="desc">${f?names[G.flea+1]:'Pirate Flea shop'}<small>${f?'+1 flea sale, +8% flea prices':'fully built'}</small></span>${f?`<button class="secondary" data-act="upPick" data-k="flea" ${G.cash>=f?'':'disabled'}>${fmt(f)}</button>`:'<b>✓</b>'}</div>`);
    if(a==='dock'){G.parts-=dk;G.dock++;hud();A.safeOpen();banner('LOADING DOCK '+G.dock,'+2 moves in every unit, forever',2400);S3.pirateBurst&&S3.pirateBurst();await wait(1400);}
    if(a==='flea'){G.cash-=f;G.flea++;hud();api.sfx('up');await S3.upgradeFlea(G.flea);toast('🏪 '+names[G.flea]+' built!',2200);await wait(1800);msCheck();}
    S3.followPirate();
    if(a==='truck'){G.cash-=t;G.truckLv++;G.cap+=4;hud();api.sfx('up');await S3.setTruckLevel(G.truckLv,true);toast('🛻 New '+S3.truckName(G.truckLv)+': carries '+G.cap+' items, starts every unit with a special',2600);S3.followPirate();}
    tray();};
  // ---------- board turn hook ----------
  P.afterRoll=async()=>{P.cupRoll();marketTick();await P.crewRoll();tray();};
  P.unit=()=>({...S3.lockerState(),pieces:L?L.countPieces():null,pulled:L?L.pulled:null,need:L?L.need.pull:null});P.debugWin=async()=>{if(!L||!CO)return;L.pulled=L.need.pull;L.dug=L.need.dig;L.unlocked=L.need.unlock;await afterMove({});};
  P.minis=MI;P.debugRush=(m)=>{G.rush.m=m;rushUI();};P.rushState=()=>G.rush;P.debugFind=async(id)=>{await onFind({find:id,kind:'dust'});};
  P.debugReveal=async(id)=>{MO.install();document.body.classList.add('clean');hidePanel();S3.fillLocker(11,1);await S3.enterLocker();S3.unloadTo(.8);await wait(2200);await onFind({find:id,kind:'dust'});S3.lockerDone();await wait(600);document.body.classList.remove('clean');await S3.exitLocker();S3.followPirate();};
  P.debugChain=async(n)=>{if(grid){grid.float(['','','NICE!','HOT STREAK!','ON FIRE!','SOLD!','SOLD, SOLD, SOLD!'][Math.min(n,6)],grid.gW/2,grid.gW/2,grid.cell*(.5+n*.1),'#ffd36b',1200);A.pop(n,3);A.chainWord(n);}};
  P.startMarket=startMarket;P.collectionDone=collectionDone;P.msFire=()=>{const m=MS.find(x=>!G.ms[x.id]);if(!m){banner('MILESTONE!','All milestones done',1800);return;}G.ms[m.id]=1;const t=P.reward(m.r);banner('MILESTONE!',m.t+' · '+t,2600);A.finale();S3.pirateBurst&&S3.pirateBurst();save();tray();};
  MO.install();P.cleanout=cleanout;P.state=()=>({L,CO,grid});P.safes=()=>G.safes;P.cupEnd=cupEnd;P.initState=initState;P.setBoardPanel=()=>{};
  return P;
}
