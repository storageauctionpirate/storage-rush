// Do the duel choices matter? Policies vs rivals. Usage: node test/fun-duel-sim.mjs [runs]
import {PERS,rivalReact,tell} from '../fun/duel.js';
const N=+process.argv[2]||20000,rng=Math.random;
function run(policy,P){const base=100,step=30,V=Math.round(base*(1.2+rng()*1.3));let limit=Math.round(V*P.lim*(.8+rng()*.4));limit=Math.max(limit,base+step*2);let bid=base,range=[V*.65,V*1.45],clear=false,holds=0,scouts=0,spent=0;
 for(let r=0;r<12;r++){const t=tell({bid,step,limit,P,clear},rng);clear=false;const mid=(range[0]+range[1])/2;const a=policy({bid,step,t,mid,range,holds,scouts});
  if(a==='walk')return {res:'walk',profit:0};
  if(a==='scout'&&scouts<2){scouts++;spent+=15;const h=(range[1]-range[0])/4;range=[V-h,V+h];clear=true;continue;}
  if(a==='hold'&&holds<2){holds++;const x=rivalReact({bid,step,limit,P,hold:true},rng);if(x.fold)return {res:'win',profit:V-bid-spent};if(rng()<.3&&bid+step<=limit)bid+=step;continue;}
  const big=a==='big';bid+=big?step*3:step;const x=rivalReact({bid,step,limit,P,intimidate:big},rng);if(x.fold)return {res:'win',profit:V-bid-spent};bid=x.raise;}
 return {res:'walk',profit:0};}
const pol={
 'always raise':s=>'raise','always BIG':s=>'big','walk at 1st':s=>'walk',
 'raise to appraisal mid':s=>s.bid+s.step<s.mid?'raise':'walk',
 'scout, then raise to mid':s=>s.scouts<1?'scout':(s.bid+s.step<s.mid*.95?'raise':'walk'),
 'read tell + hold':s=>s.holds<2&&s.t<.45?'hold':(s.bid+s.step<s.mid&&s.t<.8?'raise':(s.bid+s.step<s.mid*.8?'raise':'walk')),
 'big when tell weak':s=>s.t<.4&&s.bid+s.step*3<s.mid*.9?'big':(s.bid+s.step<s.mid*.95?'raise':'walk')};
console.log('policy'.padEnd(26),PERS.map(p=>p.n.slice(0,9).padEnd(10)).join(''),'avg');
for(const [n,f] of Object.entries(pol)){const row=PERS.map(P=>{let w=0,pr=0;for(let i=0;i<N;i++){const o=run(f,P);if(o.res==='win')w++;pr+=o.profit;}return {w:w/N,pr:pr/N};});
 console.log(n.padEnd(26),row.map(r=>(100*r.w).toFixed(0).padStart(3)+'% '+r.pr.toFixed(0).padStart(4)+' ').join(''),(row.reduce((a,r)=>a+r.pr,0)/row.length).toFixed(1));}
