// Greedy-bot sim for /fun/ locker difficulty. Usage: node test/fun-sim.mjs [runs]
import {Locker} from '../fun/engine.js';import {levelDef} from '../fun/levels.js';
const RUNS=+process.argv[2]||60;
function settle(L,st){let chain=0;for(let g=0;g<60;g++){const ev=L.step();if(!ev)break;chain++;L.salvage+=ev.cleared.length*Math.min(chain,5);const gr=L.gravity();st.fell+=gr.spawns.length;}
  st.maxChain=Math.max(st.maxChain,chain);if(chain>=4&&L.extra<3){L.extra++;L.moves++;}
  if(!L.goalsMet()&&!L.hasMove()){if(L.shake())st.shakes++;else{st.stuck=true;}}return chain;}
function play(def,seed,noise){const L=new Locker(def,seed);const st={maxChain:0,fell:0,shakes:0,stuck:false,chains:0,moves:0};
  settle(L,st);
  for(let n=0;n<80&&!L.goalsMet()&&L.moves>0&&!st.stuck;n++){let m=L.bestMove();if(!m)break;
    if(noise&&Math.random()<noise){const mv=[];for(let r=0;r<7;r++)for(let c=0;c<7;c++)for(const d of [[0,1],[1,0]]){const r2=r+d[0],c2=c+d[1];if(r2<7&&c2<7&&L.scoreSwap([r,c],[r2,c2])>=0)mv.push({a:[r,c],b:[r2,c2]});}if(mv.length)m=mv[Math.floor(Math.random()*mv.length)];}
    const res=L.swap(m.a,m.b);if(!res.ok)break;st.moves++;const ch=settle(L,st);if(ch>1)st.chains++;}
  let assisted=false;if(!L.goalsMet()&&L.moves>0&&(st.stuck||L.reserve<=0)){L.sweepAll();if(!L.goalsMet()){L.digRest();assisted=true;}}
  return {win:L.goalsMet(),left:L.moves,pulled:L.pulled,st,L,assisted};}
const ids=['hammer','wrench','screwdriver','flashlight','scissors','toolbox','teddy','yoyo'];
for(let n=0;n<10;n++){let w=0,wn=0,mv=0,ch=0,sp=0,mc=0,sh=0;for(let i=0;i<RUNS;i++){const def=levelDef(n,k=>ids[k%ids.length],{seed:1000+i*31+n});
    const r=play(def,def.seed*7+i,0);if(r.win){w++;mv+=r.left;}ch+=r.st.maxChain;sp+=r.L.stats.specials;sh+=r.st.shakes;
    const r2=play(def,def.seed*7+i,.45);if(r2.win)wn++;}
  const d0=levelDef(n,k=>ids[k%ids.length],{seed:5});console.log(String(n+1).padStart(2),d0.name.padEnd(18),'moves',String(d0.moves).padStart(2),'pull',d0.pull,'res',d0.reserve,'| bot win',Math.round(w/RUNS*100)+'%','sloppy',Math.round(wn/RUNS*100)+'%','spare',w?(mv/w).toFixed(1):'-','maxChain',(ch/RUNS).toFixed(1),'specials',(sp/RUNS).toFixed(1),'shakes',(sh/RUNS).toFixed(1));}
