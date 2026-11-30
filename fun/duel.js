// Storage Rush /fun/ — T7 Live Auction Duel. A real decision game against a rival with a hidden limit and a personality.
// You have an appraisal RANGE (not the answer), a rival TELL (not always honest), and five choices every round:
//   RAISE (+1 step) | BIG RAISE (+3 steps, can scare a timid rival, but you may overpay) | HOLD (stall: the auctioneer counts down, a nervous rival may fold)
//   SCOUT (pay a small fee: narrows the appraisal and removes the noise from the tell) | WALK AWAY (no cost, but the rival opens the unit and you see what you missed).
// Cash is game cash only. No real money, nothing is purchased, nothing here rolls an entry.
import {A} from './audio.js';
export const PERS=[
 {id:'earl',n:'Big Earl',aggr:.8,noise:.18,bluff:.1,timid:.05,lim:1.0,line:'"Rookie, this one is mine."',out:'"Told you, pirate."'},
 {id:'rita',n:'Rusty Rita',aggr:.6,noise:.12,bluff:.35,timid:.12,lim:.95,line:'"I do not bluff." (she bluffs)',out:'"Thanks for the lesson."'},
 {id:'gavel',n:'Gavel Gang',aggr:.9,noise:.25,bluff:.15,timid:0,lim:1.1,line:'"Three of us. One wallet."',out:'"Gang gets paid."'},
 {id:'choc',n:'White Chocolate',aggr:.5,noise:.1,bluff:.05,timid:.3,lim:.9,line:'"Smooth. Careful. Patient."',out:'"Easy money."'},
 {id:'scrap',n:'The Scrappers',aggr:.7,noise:.3,bluff:.2,timid:.2,lim:.85,line:'"We got a feeling about this one."',out:'"Lucky us."'}];
export const pers=i=>PERS[((i%PERS.length)+PERS.length)%PERS.length];
// pure core, used by the sim and the UI: one rival reaction to the table bid.
export function rivalReact(st,rng){const {bid,step,limit,P,hold,intimidate}=st;
 if(bid+step>limit)return {fold:true,why:'limit'};
 if(intimidate&&rng()<P.timid+.1)return {fold:true,why:'scared'};
 if(hold&&rng()<(P.timid*1.4+(bid>limit*.8?.25:0)))return {fold:true,why:'nervous'};
 return {fold:false,raise:Math.min(limit,bid+step)};}
export function tell(st,rng){const {bid,step,limit,P,clear}=st;let conf=Math.max(0,Math.min(1,(limit-(bid+step))/limit*2.4+.1));
 if(!clear){conf+=(rng()*2-1)*P.noise;if(rng()<P.bluff)conf=Math.min(1,.55+rng()*.4);}return Math.max(0,Math.min(1,conf));}
export function mountDuel(c){
 const {G,$,modal,closeModal,handlers,rnd,raw,EC,fmt,hud,save,sfx,S3,IT,itemOf,valueOf,rarityTag,bubble,wait,label}=c;
 const dst=()=>(G.duel=G.duel||{won:0,walked:0,lost:0,overpaid:0,steals:0,missed:0,bestMissed:0});
 handlers.dl=d=>closeModal(d.a);
 const pips=conf=>{const n=Math.round(conf*5);return '<span class="pips">'+[0,1,2,3,4].map(i=>`<i class="${i<n?'on':''}"></i>`).join('')+'</span>';};
 const mood=conf=>conf>.75?'looks relaxed, tapping the cane':conf>.5?'is calm but watching you':conf>.3?'shifts weight and checks the wallet':'is sweating through the shirt';
 // returns {won,price,V,rival}
 async function duel(o={}){const P=o.pers||pers(G.rivalN),base=EC.nice(3*raw()),step=Math.max(1,EC.nice(base*.3));
  if(G.cash<base){S3.earlFocus();bubble(P.n+': "Come back with '+fmt(base)+', rookie."',2400);await wait(1500);S3.followPirate();return {won:false,skipped:true};}
  const V=Math.round(base*(o.V||(1.2+rnd()*1.3)));let limit=Math.round(V*P.lim*(o.limMul||(.8+rnd()*.4)));limit=Math.max(limit,base+step*2);
  let bid=base,holder='rival',round=0,holds=0,scouts=0,range=[Math.round(V*.65),Math.round(V*1.45)],clear=false,spent=0,msg=P.line;
  S3.earlFocus();label('LIVE AUCTION DUEL',P.n+' bids against you.','Read the tell. Raise, hold, scout or walk.');A.gavelBang();
  for(;;){round++;const t=tell({bid,step,limit,P,clear},rnd);clear=false;
   const can=G.cash-spent;const act=await modal(`<div class="eyebrow">LIVE AUCTION DUEL · ROUND ${round}</div><h2>${P.n} holds ${fmt(bid)}</h2><p class="duelmsg">${msg}</p>
    <div class="duelgrid"><div><small>APPRAISAL (rough)</small><b>${fmt(range[0])} to ${fmt(range[1])}</b></div><div><small>${P.n.toUpperCase()} SEEMS</small>${pips(t)}<em>${mood(t)}</em></div><div><small>YOU HAVE</small><b>${fmt(can)}</b></div></div>
    <div class="row wrap"><button class="primary" data-act="dl" data-a="raise" ${can>=bid+step?'':'disabled'}>RAISE ${fmt(bid+step)}</button><button class="secondary" data-act="dl" data-a="big" ${can>=bid+step*3?'':'disabled'}>BIG RAISE ${fmt(bid+step*3)}</button></div>
    <div class="row wrap"><button class="secondary" data-act="dl" data-a="hold" ${holds>=2?'disabled':''}>HOLD (${2-holds} left)</button><button class="secondary" data-act="dl" data-a="scout" ${scouts>=2||can<Math.max(1,Math.round(step*.5))?'disabled':''}>SCOUT ${fmt(Math.max(1,Math.round(step*.5)))}</button><button class="secondary" data-act="dl" data-a="walk">WALK AWAY</button></div>
    <p class="note">${P.n} stops at a secret limit. Your appraisal could be off. Overpaying is possible.</p>`,false);
   if(act==='walk'){dst().walked++;save();return await lose(P,{V,bid,limit,walked:true});}
   if(act==='scout'){const fee=Math.max(1,Math.round(step*.5));spent+=fee;scouts++;const mid=V,half=(range[1]-range[0])/4;range=[Math.round(mid-half),Math.round(mid+half)];clear=true;A.flashClick();msg='You scout the lot. The appraisal tightens and the tell is plain.';continue;}
   if(act==='hold'){holds++;A.heartbeat();msg='"Going once…" The room goes quiet.';const r=rivalReact({bid,step,limit,P,hold:true},rnd);if(r.fold)return await win(P,{V,bid:bid,limit,spent,how:'He blinked. '+P.n+' folds under the silence.'});msg='"Going twice…" '+P.n+' stays firm.';if(rnd()<.3&&bid+step<=limit){bid+=step;msg=P.n+' bumps the bid up to keep control.';A.outbid();}continue;}
   const big=act==='big',add=big?step*3:step;bid+=add;holder='you';A.bidRaise();if(big)A.stinger();
   const r=rivalReact({bid,step,limit,P,intimidate:big},rnd);
   if(r.fold)return await win(P,{V,bid,limit,spent,how:r.why==='scared'?P.n+' flinches at the big jump and folds.':P.n+' runs out of money and folds.'});
   if(rnd()>P.aggr&&r.raise<limit-step*2){msg=P.n+' hesitates, then raises.';}else msg=P.n+' raises.';bid=r.raise;holder='rival';A.outbid();
   // the table can move out of reach
   if(G.cash-spent<bid+step){/* cannot raise any more: only hold or walk */}
  }
  async function win(P,r){G.cash-=r.bid+r.spent;hud();sfx('win');A.gavelBang();A.record&&0;S3.coinBurst(S3.fleaPos(),0);const s=dst();s.won++;const over=r.bid-r.V;if(over>0)s.overpaid++;save();
   const verdict=over>0?`<b class="bad">You overpaid.</b> The real value was about ${fmt(r.V)}.`:`<b class="good">A fair deal.</b> The real value was about ${fmt(r.V)}.`;
   await modal(`<div class="eyebrow">LIVE AUCTION DUEL</div><h2>${P.n} folds. You win it!</h2><p>${r.how}</p><p>You pay <b>${fmt(r.bid)}</b>${r.spent?` plus ${fmt(r.spent)} for scouting`:''}. ${verdict}</p><p class="note">${P.n} would have gone to about ${fmt(r.limit)}.</p><button class="primary" data-act="closeModal">UNLOAD IT</button>`,false);
   return {won:true,price:r.bid,V:r.V,rival:P,over};}
  async function lose(P,r){const n=3+Math.floor(rnd()*2),got=[];for(let i=0;i<n;i++)got.push(IT.pick(i===0?'u':'c',G.L,rnd,{}));const total=got.reduce((a,id)=>a+(valueOf(id)||0),0);const s=dst();s.lost++;s.missed+=total;s.bestMissed=Math.max(s.bestMissed,total);save();
   S3.earlFocus();A.stinger();
   const rows=got.map((id,i)=>`<div class="loot rv${i}"><span class="emoji">${itemOf(id).emoji||''}</span><span class="desc">${itemOf(id).name} ${rarityTag(id)}</span><b>${fmt(valueOf(id))}</b></div>`).join('');
   const note=r.bid<r.V*.85?`You walked at ${fmt(r.bid)}. The unit was worth about ${fmt(r.V)}. You left money on the table.`:r.limit>r.V*1.05?`${P.n} overpaid. Your walk-away was the right call.`:`Close. ${P.n} paid ${fmt(r.bid+step)} for a unit worth about ${fmt(r.V)}.`;
   await modal(`<div class="eyebrow">AUCTION TAKEOVER</div><h2>${P.n} takes the unit</h2><p>${P.out} They open it right here:</p>${rows}<p><b>Their haul: ${fmt(total)}</b></p><p class="note">${note}</p><button class="primary" data-act="closeModal">Next time</button>`,false);
   A.starPing(1);G.earl.lost++;hud();S3.followPirate();return {won:false,walked:true,missed:total,rival:P};}
 }
 return {duel,dst};
}
