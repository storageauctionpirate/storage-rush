// Bot player + QA for /fun/. Usage: node test/fun-qa.js <W> <H> [shotsDir] [maxSteps]
// Plays the real UI (clicks), takes the first-15-minutes arc, records milestones, counts console errors.
const puppeteer=require('puppeteer-core'),path=require('path'),fs=require('fs');
const [,,W='390',H='844',OUT='',MAX='400']=process.argv;const BASE=process.env.BASE||'http://127.0.0.1:8872/';const sleep=ms=>new Promise(r=>setTimeout(r,ms));
if(OUT)fs.mkdirSync(OUT,{recursive:true});
(async()=>{const m=+W<600;const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',x=>{if(x.type()==='error')errs.push(x.text());});p.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url());});
 p.on('framenavigated',f=>{if(f===p.mainFrame())console.log('  NAV',f.url(),'last:',global.LAST);});
 await p.setViewport({width:+W,height:+H,deviceScaleFactor:m?2:1,isMobile:m,hasTouch:m});
 const tag=`${W}x${H}`;const shots=new Set();const snap=async n=>{if(!OUT||shots.has(n))return;shots.add(n);await p.screenshot({path:path.join(OUT,`${tag}-${n}.jpg`),type:'jpeg',quality:80});console.log('  shot',n);};
 const T0=Date.now(),ev={};const mark=(k)=>{if(!ev[k]){ev[k]=Math.round((Date.now()-T0)/1000);console.log('  EVENT',k,'@',ev[k]+'s');}};
 await p.goto(BASE+'fun/?fresh=1&debug=1',{waitUntil:'load'});await p.waitForFunction(()=>window.BP&&BP.perf().readyMs!=null,{timeout:60000});await sleep(1200);await snap('01-title');
 await p.click('[data-act=start]');
 const S=()=>p.evaluate(()=>BP.state());
 const click=async sel=>{global.LAST=sel;try{const h=await p.$(sel);if(h){await h.click();return true;}}catch(e){}return false;};
 const tapReveal=async()=>{global.LAST='tapReveal';await p.mouse.click(+W/2,+H/2);};
 let steps=0,unitsDone=0,lastModalKey='',stuck=0;
 while(steps++<+MAX){
   let s;try{s=await S();}catch(e){break;}
   if(steps%80===0)console.log('  .. step',steps,await p.evaluate(()=>document.getElementById('modalBody').innerText.replace(/\n/g,' | ').slice(0,200)),JSON.stringify({clean:s.clean,moves:s.moves,st:s.status,busy:s.gridBusy,modal:s.modal,rev:s.reveal,u:s.G.unit,pulled:s.pulled,need:s.need}));
   if(s.reveal){mark('reveal');await snap('reveal-'+(s.G.unit));await sleep(1300);await tapReveal();await sleep(500);continue;}
   if(s.modal){const t=await p.evaluate(()=>document.getElementById('modalBody').innerText);const key=t.slice(0,60);
     if(key===lastModalKey){stuck++;}else{stuck=0;lastModalKey=key;}
     if(/Which locker/.test(t)){await click('[data-act=pickL][data-k=small]:not([disabled])')||await click('[data-act=pickL]:not([disabled])')||await click('#close');await sleep(800);continue;}
     if(/Pick your envelope/.test(t)){mark('sealed');await snap('sealed-pick');const ok=await p.$$('[data-act=envPick]:not([disabled])');if(ok.length>1)await ok[1].click();else await click('[data-act=envPick][data-i="-1"]');await sleep(900);continue;}
     if(/OPENING THE ENVELOPES/.test(t)){await sleep(1800);await snap('sealed-reveal');await sleep(2200);await click('#envGo:not(.hidden)');await sleep(500);continue;}
     if(/STOP THE NEEDLE/.test(t)){mark('safe');await snap('safe-dial');for(let i=0;i<3;i++){await p.evaluate(()=>{const s=BP.safe();if(s){s.aim();s.tap();}});await sleep(i<2?900:1400);}await sleep(800);continue;}
     if(/SAFE OPEN|PERFECT CRACK|PRIED OPEN/.test(t)){mark('safeOpen');await sleep(1400);await snap('safe-open');await click('[data-act=closeModal]');await sleep(400);continue;}
     if(/UNIT SOLD OUT/.test(t)){unitsDone++;mark('unit'+unitsDone);await sleep(2200);await snap('summary-'+unitsDone);await click('[data-act=closeModal]');await sleep(900);continue;}
     if(/OUT OF MOVES/.test(t)){mark('outOfMoves');await snap('out-of-moves');await click('[data-a=push]')||await click('[data-a=retry]');await sleep(900);continue;}
     if(/BUSINESS UPGRADE/.test(t)){await snap('upgrade');if(await click('[data-act=upPick][data-k=dock]:not([disabled])'))mark('dock');else if(!(await click('[data-act=upPick][data-k=truck]:not([disabled])')))await click('#close');await sleep(1500);continue;}
     if(/Sell from your truck/.test(t)){await click('[data-i=best]');await sleep(600);continue;}
     if(/What are you selling/.test(t)){await click('[data-act=pawnPick]');await sleep(500);continue;}
     if(/NEGOTIATE/.test(t)){await click('[data-a=take]');await sleep(500);continue;}
     if(/RIVAL AUCTION/.test(t)&&/raises|folds/.test(t)){if(!(await click('[data-act=closeModal]')))await click('[data-a=fold]');await sleep(500);continue;}
     if(/SUNNYVALE CUP/.test(t)){mark('cupEnd');await snap('cup');await click('[data-act=closeModal]');await sleep(500);continue;}
     if(/Case Match|BONUS/.test(t)){mark('cases');if(/COLLECT/.test(t)&&await click('#modalBody .primary')){await sleep(600);continue;}if(!(await click('[data-act=case]:not([disabled])'))){if(!(await click('[data-act=closeModal]')))await click('#close');}await sleep(750);continue;}
     if(/Lucky/.test(t)){mark('slot');if(stuck>3){await click('#close');}else if(!(await click('[data-act=spin]:not([disabled])')))await click('#close');await sleep(900);continue;}
     if(await click('[data-act=closeModal]')||await click('#modalBody .primary')||await click('#modalBody button')||await click('#close')){await sleep(500);continue;}
     await sleep(300);continue;}
   if(s.clean){
     if(s.gridBusy||s.status!=='play'){await sleep(400);continue;}
     if(!(await p.evaluate(()=>{const c=document.getElementById('cleanout');return !c.classList.contains('hidden')&&c.getBoundingClientRect().height>50;}))){await sleep(300);continue;}
     if(!ev.unit0Shot){ev.unit0Shot=1;await sleep(3000);await snap('02-unit1-hint');}
     const bm=await p.evaluate(()=>BP.bestMove());if(!bm){await sleep(500);continue;}
     // human-ish: prefer the hinted opening on unit 1
     const a=await p.evaluate(a=>BP.cellXY(a[0],a[1]),bm.a),c=await p.evaluate(a=>BP.cellXY(a[0],a[1]),bm.b);
     global.LAST='cell '+JSON.stringify([a,c]);await p.mouse.click(a.x,a.y);await sleep(60);await p.mouse.click(c.x,c.y);await sleep(250);
     const s2=await S();if(s2.stats&&s2.stats.specials>0){mark('special');await snap('special-made-u'+s2.G.unit);}
     if(s2.stats&&s2.stats.maxChain>=3){mark('chain3');await snap('chain-u'+s2.G.unit);}
     if(s2.stats&&s2.stats.combos>0){mark('combo');await snap('combo');}
     await sleep(500);continue;}
   // on the board
   const pan=await p.evaluate(()=>({t:document.getElementById('panel').innerText,hidden:document.getElementById('panel').classList.contains('hidden')}));
   if(!pan.hidden){await sleep(500);if(unitsDone===1&&!ev.board1){ev.board1=1;await snap('03-board-after-unit1');}
     if(await click('#panel [data-act=goal][data-k=album]'))continue;
     if(await click('[data-act=roll]')){await sleep(5200);continue;}
     if(await click('[data-act=land]')){await sleep(1000);continue;}
     if(await click('[data-act=curb]')){await sleep(1200);continue;}
     await sleep(500);continue;}
   await sleep(500);
   if(ev.dock&&ev.safeOpen&&unitsDone>=4)break;
 }
 const fin=await S();console.log('RESULT',tag,JSON.stringify({steps,unitsDone,events:ev,cash:fin.G.cash,unit:fin.G.unit,album:fin.G.album.done,safes:fin.G.st.safes,dock:fin.G.dock,parts:fin.G.parts,cup:fin.G.cup.pts,maxChain:fin.G.st.maxChain}));
 await snap('99-final');console.log('errs',errs.length,JSON.stringify(errs.slice(0,6)));await b.close();process.exit(errs.length?1:0);})().catch(e=>{console.error(e);process.exit(1);});
