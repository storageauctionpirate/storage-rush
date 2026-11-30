// Storage Rush /fun/ — WebAudio sound design. Ordinary matches are soft; chains climb a musical ladder; big moments get layered stingers.
// Music bed comes from the original ../js/audio.js (window.SFX.music).
let ac=null,master=null,on=true;
function ctx(){if(!ac){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;ac=new AC();master=ac.createGain();master.gain.value=.8;const comp=ac.createDynamicsCompressor();master.connect(comp);comp.connect(ac.destination);}
  if(ac.state==='suspended')ac.resume();return ac;}
export function setOn(v){on=v;if(window.SFX&&SFX.setOn)SFX.setOn(v);}
export function unlock(){ctx();}
function tone(f,d,o={}){const c=ctx();if(!c||!on)return;const t=c.currentTime+(o.at||0),osc=c.createOscillator(),g=c.createGain();osc.type=o.type||'triangle';osc.frequency.setValueAtTime(f,t);if(o.to)osc.frequency.exponentialRampToValueAtTime(o.to,t+d);
  const v=o.v==null?.12:o.v;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(o.a||.006));g.gain.exponentialRampToValueAtTime(.0001,t+d);let n=osc;if(o.lp){const fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.value=o.lp;osc.connect(fl);n=fl;}n.connect(g).connect(master);osc.start(t);osc.stop(t+d+.03);}
function noise(d,o={}){const c=ctx();if(!c||!on)return;const n=Math.floor(c.sampleRate*d),b=c.createBuffer(1,n,c.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);
  const s=c.createBufferSource();s.buffer=b;const f=c.createBiquadFilter();f.type=o.type||'bandpass';f.frequency.value=o.f||1800;f.Q.value=o.q||1;const g=c.createGain();g.gain.value=o.v==null?.2:o.v;s.connect(f).connect(g).connect(master);s.start(c.currentTime+(o.at||0));}
const LADDER=[0,2,4,7,9,12,14,16,19,21,24,26];const hz=(st)=>523.25*Math.pow(2,st/12);
export const A={
  unlock(){ctx();},
  pop(chain=1,n=3){const st=LADDER[Math.min(chain-1,LADDER.length-1)];tone(hz(st),.11,{type:'sine',v:.1+Math.min(chain,6)*.012});if(n>3)tone(hz(st+4),.14,{type:'triangle',v:.07,at:.04});if(chain>1)tone(hz(st+7),.12,{type:'sine',v:.05,at:.07});noise(.05,{f:3000+chain*400,v:.05});},
  chainWord(chain){if(chain<2)return;const st=LADDER[Math.min(chain-1,LADDER.length-1)];[0,4,7].slice(0,Math.min(3,chain)).forEach((x,i)=>tone(hz(st+x+12),.22,{type:'triangle',v:.07,at:i*.05}));if(chain>=5){noise(.4,{f:5000,v:.12});tone(hz(st-12),.5,{type:'sawtooth',v:.07,lp:900});}},
  swap(){tone(420,.06,{type:'sine',v:.06,to:560});},bad(){tone(180,.18,{type:'sawtooth',v:.05,to:120,lp:700});},
  make(sp){const b=sp==='fork'?330:sp==='crow'?392:440;[0,4,7,12].forEach((x,i)=>tone(b*Math.pow(2,x/12),.16,{type:'square',v:.045,at:i*.045,lp:2400}));noise(.12,{f:6000,v:.08,at:.15});},
  fire(sp){if(sp==='truck'){noise(.45,{f:700,q:.7,v:.28});tone(110,.4,{type:'sawtooth',v:.07,to:220,lp:600});}else if(sp==='crow'){tone(1400,.08,{type:'square',v:.07});tone(140,.35,{type:'sine',v:.2,to:50});noise(.3,{f:2500,v:.2});}else{tone(200,.5,{type:'sawtooth',v:.07,to:900,lp:1500});noise(.5,{f:1200,q:.5,v:.25});[0,4,7,12,16].forEach((x,i)=>tone(hz(x),.2,{type:'triangle',v:.06,at:.1+i*.05}));}},
  combo(){tone(70,.7,{type:'sine',v:.35,to:35});noise(.7,{f:900,q:.5,v:.35});[0,7,12,16,19,24].forEach((x,i)=>tone(hz(x),.3,{type:'triangle',v:.08,at:.08+i*.06}));},
  crate(hp){noise(.12,{f:500,q:2,v:.3});tone(160,.12,{type:'square',v:.08,to:90});if(hp<=0){tone(900,.1,{type:'square',v:.06,at:.05});tone(1500,.18,{type:'triangle',v:.07,at:.1});noise(.3,{f:3000,v:.2,at:.04});}},
  tape(){noise(.14,{f:2600,q:1.5,v:.2});tone(300,.08,{type:'triangle',v:.05});},web(){noise(.18,{f:6000,q:2,v:.12});tone(1800,.2,{type:'sine',v:.04,to:900});},
  dust(){noise(.22,{type:'lowpass',f:700,v:.2});},
  // moment director helpers: duck everything for a beat of silence, then hit hard
  rushReady(){tone(880,.12,{type:'triangle',v:.1});tone(1320,.2,{type:'triangle',v:.1,at:.1});tone(1760,.3,{type:'triangle',v:.08,at:.2});},
  rushStart(){noise(.9,{f:1200,q:.7,v:.2});tone(110,1.1,{type:'sawtooth',v:.1,to:440,lp:1800});[0,4,7,12,16,19].forEach((x,i)=>tone(hz(x)*1.0,.5,{type:'square',v:.06,at:.1+i*.06,lp:2600}));tone(55,.9,{type:'sine',v:.35,to:35});},
  rushPulse(i){tone(hz([0,3,7,10,12][i%5])*.5,.12,{type:'square',v:.06,lp:1400});tone(hz(0)*.25,.1,{type:'sine',v:.2,to:50});},
  rushEnd(){tone(660,.5,{type:'triangle',v:.09,to:220});noise(.5,{f:700,q:.7,v:.1});},
  duck(level,ms){const c=ctx();if(!c||!master)return;const t=c.currentTime;master.gain.cancelScheduledValues(t);master.gain.setValueAtTime(master.gain.value,t);master.gain.linearRampToValueAtTime(.8*level,t+.08);master.gain.linearRampToValueAtTime(.8,t+ms/1000);},
  revealSting(kind){if(kind==='silence'){this.duck(.04,1400);return;}const leg=kind==='boom';tone(leg?46:60,leg?1.6:1.1,{type:'sine',v:.4,to:leg?30:40});noise(leg?1.4:.9,{f:leg?900:1400,q:.6,v:.22});[0,7,12,16,19,24,28].slice(0,leg?7:5).forEach((x,i)=>tone(hz(x)*(leg?1:.75),leg?1.2:.8,{type:'triangle',v:leg?.1:.08,at:.05+i*.07}));if(leg){[31,36].forEach((x,i)=>tone(hz(x),1.6,{type:'sine',v:.07,at:.6+i*.12}));noise(2,{f:6000,v:.1,at:.3});}},
  reveal(r){const big=r==='rare'||r==='epic'||r==='legendary';const root=big?392:523;noise(.5,{f:big?2200:1500,v:.1});[0,4,7,12,big?16:12].forEach((x,i)=>tone(root*Math.pow(2,x/12),.4,{type:'triangle',v:.09,at:.12+i*.09}));if(big){tone(root/2,1.1,{type:'sawtooth',v:.06,lp:900,at:.1});[19,24].forEach((x,i)=>tone(root*Math.pow(2,x/12),.5,{type:'sine',v:.08,at:.6+i*.12}));}},
  shake(){for(let i=0;i<5;i++)tone(260+Math.random()*200,.05,{type:'square',v:.05,at:i*.05,lp:900});noise(.3,{f:600,v:.12});},
  finale(){[0,4,7,12,16,19,24].forEach((x,i)=>tone(hz(x),.5,{type:'triangle',v:.1,at:i*.09}));noise(1.2,{f:4500,v:.14,at:.5});tone(hz(0)/2,1.4,{type:'sawtooth',v:.07,lp:700});},
  tick(i){tone(hz(LADDER[Math.min(i,LADDER.length-1)]+12),.08,{type:'square',v:.045,lp:3000});},
  coin(){tone(1320,.07,{type:'square',v:.045});tone(1760,.12,{type:'square',v:.045,at:.06});},
  dial(){noise(.04,{f:2400,q:4,v:.22});tone(880,.05,{type:'square',v:.05,lp:2200});},
  dialStop(ok){if(ok){noise(.06,{f:1800,q:5,v:.3});tone(520,.1,{type:'triangle',v:.1});tone(780,.14,{type:'triangle',v:.09,at:.06});}else{tone(160,.25,{type:'sawtooth',v:.07,to:100,lp:600});}},
  safeOpen(){tone(180,.5,{type:'sine',v:.22,to:80});noise(.6,{type:'lowpass',f:900,v:.3});[0,4,7,12,16].forEach((x,i)=>tone(hz(x),.5,{type:'sine',v:.1,at:.3+i*.1}));},
  rank(up){if(up)[0,7,12].forEach((x,i)=>tone(hz(x),.14,{type:'triangle',v:.08,at:i*.07}));else tone(330,.2,{type:'triangle',v:.06,to:240});},
  surge(){[0,5,9,12].forEach((x,i)=>tone(hz(x),.12,{type:'square',v:.05,at:i*.06,lp:2500}));},
  hammer(){noise(.1,{f:900,v:.3});tone(200,.1,{type:'square',v:.1,to:90});},
  suspense(n){tone(220+n*30,.08,{type:'sine',v:.05});}
};
export default A;
