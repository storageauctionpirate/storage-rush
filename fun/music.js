// Storage Rush /fun/ — T5 music bed. Four layers on one shared grid, all synthesized live with WebAudio (no files, original):
//   CALM (pad + soft plucks), DIG (bass, kick, hats, marimba arp), RUSH (driving saw arp, four-on-the-floor, snare, sub; tempo climbs each Rush move),
//   JACKPOT (bell arpeggio + shimmer). Modes crossfade the layers: board, safe, unit, rush, jackpot.
import {audioCtx,musicBus} from './audio.js';
const CH=[[45,[0,3,7]],[41,[0,4,7]],[48,[0,4,7]],[43,[0,4,7]]],PENT=[0,3,5,7,10];
const MIX={off:{calm:0,dig:0,rush:0,jackpot:0},board:{calm:1,dig:0,rush:0,jackpot:0},safe:{calm:1,dig:.25,rush:0,jackpot:0},unit:{calm:.5,dig:1,rush:0,jackpot:0},rush:{calm:.2,dig:1,rush:1,jackpot:0},jackpot:{calm:.3,dig:.6,rush:.6,jackpot:1}};
const NAMES=Object.keys(MIX.board);
let ac=null,lay=null,mode='off',base='off',step=0,nextT=0,timer=null,rushLv=0,hitTimer=0,started=false;
const mtof=m=>440*Math.pow(2,(m-69)/12);
const bpm=()=>mode==='rush'?118+Math.min(8,rushLv)*4:mode==='jackpot'?112:mode==='unit'?100:92;
function init(){if(ac)return true;ac=audioCtx();if(!ac)return false;const bus=musicBus();lay={};NAMES.forEach(n=>{const g=ac.createGain();g.gain.value=0;g.connect(bus);lay[n]=g;});return true;}
function osc(layer,type,f,t,d,v,o={}){const c=ac,os=c.createOscillator(),g=c.createGain();os.type=type;os.frequency.setValueAtTime(f,t);if(o.to)os.frequency.exponentialRampToValueAtTime(o.to,t+d);const a=o.a||.005;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d);let n=os;if(o.lp){const f2=c.createBiquadFilter();f2.type='lowpass';f2.frequency.value=o.lp;os.connect(f2);n=f2;}n.connect(g).connect(lay[layer]);os.start(t);os.stop(t+d+.05);}
let nb=null;function nbuf(){if(nb)return nb;const n=ac.sampleRate*.5|0;nb=ac.createBuffer(1,n,ac.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<n;i++)a[i]=Math.random()*2-1;return nb;}
function nz(layer,t,d,v,f,type='highpass'){const s=ac.createBufferSource();s.buffer=nbuf();const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;const g=ac.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl).connect(g).connect(lay[layer]);s.start(t);s.stop(t+d+.02);}
function playStep(s,t,sd){const bar=Math.floor(s/16)%4,st=s%16,[root,tri]=CH[bar],on=n=>lay[n].gain.value>.02||MIX[mode][n]>.02;
 if(on('calm')){if(st===0)tri.forEach((x,i)=>osc('calm','triangle',mtof(root+12+x)*(1+i*.002),t,sd*16,.05,{a:.5,lp:1100}));if(st%4===2&&((s*7+bar*3)%5<2))osc('calm','sine',mtof(root+24+PENT[(s*3+bar)%5]),t,.55,.06);}
 if(on('dig')){if(st%8===0){osc('dig','triangle',mtof(root-12),t,sd*4,.16);osc('dig','sine',130,t,.14,.4,{to:45});}if(st===6||st===14)osc('dig','triangle',mtof(root-12+7),t,sd*2,.07);if(st%2===1)nz('dig',t,.04,.05,7000);if(st%4===0)osc('dig','triangle',mtof(root+12+tri[(st/4)%3|0]),t,.3,.045);if(st%4===3)osc('dig','triangle',mtof(root+24+tri[1]),t,.2,.03);}
 if(on('rush')){const n=root+24+tri[[0,1,2,1][st%4]]+(st>=8?12*(st%4===3?1:0):0);osc('rush','sawtooth',mtof(n),t,sd*.9,.04,{lp:1400+900*Math.sin(s/9)+900});if(st%4===0)osc('rush','sine',140,t,.12,.5,{to:42});if(st===4||st===12)nz('rush',t,.14,.2,1800,'bandpass');if(st%2===0)osc('rush','square',mtof(root-12),t,sd*1.8,.06,{lp:420});if(st%4===2)nz('rush',t,.05,.06,8000);}
 if(on('jackpot')){osc('jackpot','sine',mtof(root+36+PENT[(s*3)%5]),t,.5,.06);osc('jackpot','triangle',mtof(root+48+PENT[(s*2+1)%5]),t,.32,.025);if(st===0){nz('jackpot',t,.9,.06,4500);osc('jackpot','sine',mtof(root+12),t,1.2,.14,{to:mtof(root+24)});}}}
function tick(){if(!ac||ac.state!=='running')return;const sd=60/bpm()/4;while(nextT<ac.currentTime+.14){if(mode!=='off')playStep(step,nextT,sd);step++;nextT+=60/bpm()/4;}}
function apply(m,ramp=.6){if(!lay)return;const mx=MIX[m];NAMES.forEach(n=>lay[n].gain.setTargetAtTime(mx[n]*.9,ac.currentTime,ramp/3));}
export const Music={
 mode(m){if(m==='yard')m='board';if(!MIX[m])return;base=m;if(!init())return;mode=m;apply(m);if(!timer){nextT=ac.currentTime+.05;timer=setInterval(tick,25);}},
 hit(ms=5000){if(!init())return;clearTimeout(hitTimer);const prev=mode==='jackpot'?base:mode;mode='jackpot';apply('jackpot',.15);hitTimer=setTimeout(()=>{mode=base;apply(base,1.2);},ms);},
 rushLevel(n){rushLv=n;},
 off(){mode='off';base='off';apply('off',.4);},
 state(){return {mode,base,step,bpm:bpm(),gains:lay?Object.fromEntries(NAMES.map(n=>[n,+lay[n].gain.value.toFixed(3)])):null,running:!!timer&&!!ac&&ac.state==='running'};},
 NAMES,MIX
};
export default Music;
