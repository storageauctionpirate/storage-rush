// How often do huge hauls happen? Counts pieces cleared per move (swap + all cascades). Usage: node test/fun-combo-sim.mjs [runs]
import {Locker} from '../fun/engine.js';import {levelDef} from '../fun/levels.js';
const RUNS=+process.argv[2]||60,ids=['hammer','wrench','screwdriver','flashlight','scissors','toolbox','teddy','yoyo'];
function settle(L){let n=0,chain=0;for(let g=0;g<60;g++){const ev=L.step();if(!ev)break;chain++;n+=ev.cleared.length;L.salvage+=ev.cleared.length*Math.min(chain,5);L.gravity();}
  if(!L.goalsMet()&&!L.hasMove())L.shake();return n;}
const SRC={},RP=[];
for(let u=0;u<8;u++){const all=[];let units=0,huge=0,unitsWithHuge=0,moves=0;
  for(let i=0;i<RUNS;i++){const def=levelDef(u,k=>ids[k%ids.length],{seed:1000+i*31+u});const L=new Locker(def,def.seed*7+i);if(process.env.DAMP!==undefined)L.damp=+process.env.DAMP;const first=settle(L);let h=0;units++;
    for(let n=0;n<80&&!L.goalsMet()&&L.moves>0;n++){let m=L.bestMove();if(!m)break;if(Math.random()<.4){const mv=[];for(let r=0;r<7;r++)for(let c=0;c<7;c++)for(const d of [[0,1],[1,0]]){const r2=r+d[0],c2=c+d[1];if(r2<7&&c2<7&&L.scoreSwap([r,c],[r2,c2])>=0)mv.push({a:[r,c],b:[r2,c2]});}if(mv.length)m=mv[Math.floor(Math.random()*mv.length)];}
      const inR=process.env.RUSHAT&&n>=+process.env.RUSHAT&&n<+process.env.RUSHAT+6;L.luck=inR?+(process.env.LUCK||.55):0;const res=L.swap(m.a,m.b);if(!res.ok)break;const k=settle(L);if(inR){L.moves++;RP.push(k);}all.push(k);moves++;if(k>=20){huge++;h++;SRC[res.kind==='combo'?res.combo:res.kind]=(SRC[res.kind==='combo'?res.combo:res.kind]||0)+1;}}
    if(h)unitsWithHuge++;}
  all.sort((a,b)=>a-b);const q=p=>all[Math.floor(all.length*p)]||0;
  console.log('unit',u+1,'moves',moves,'median',q(.5),'p90',q(.9),'p99',q(.99),'max',all[all.length-1],'| >=12:',(100*all.filter(x=>x>=12).length/all.length).toFixed(1)+'%','>=20:',(100*huge/all.length).toFixed(1)+'%','| huge per unit',(huge/units).toFixed(2),'units with a huge',Math.round(100*unitsWithHuge/units)+'%');}
console.log('sources of 20+ hauls:',JSON.stringify(SRC));

if(RP.length){RP.sort((a,b)=>a-b);console.log('RUSH moves',RP.length,'avg pieces',(RP.reduce((a,b)=>a+b,0)/RP.length).toFixed(1),'median',RP[Math.floor(RP.length/2)],'>=20:',(100*RP.filter(x=>x>=20).length/RP.length).toFixed(1)+'%','per 6-move Rush: pieces',(6*RP.reduce((a,b)=>a+b,0)/RP.length).toFixed(0));}
