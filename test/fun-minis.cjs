// Opening mini-games check (bot plays each one for real). Usage: node test/fun-minis.cjs <W> <H> <outDir>
const puppeteer=require('puppeteer-core'),path=require('path'),fs=require('fs');
const [,,W='390',H='844',OUT='/tmp/minis']=process.argv;const sleep=ms=>new Promise(r=>setTimeout(r,ms));fs.mkdirSync(OUT,{recursive:true});
(async()=>{const m=+W<600;const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',x=>{if(x.type()==='error')errs.push(x.text());});
 await p.setViewport({width:+W,height:+H,deviceScaleFactor:m?1.5:1,isMobile:m,hasTouch:m});
 await p.goto((process.env.BASE||'http://127.0.0.1:8872/')+'fun/?fresh=1&dev=1',{waitUntil:'load'});await p.waitForFunction(()=>window.BP&&BP.dev&&BP.perf().readyMs!=null,{timeout:60000});
 const shot=async t=>p.screenshot({path:path.join(OUT,`${W}x${H}-mini-${t}.jpg`),type:'jpeg',quality:70});const G='OPENING MINI-GAMES (T4):';
 const cv=()=>p.evaluate(()=>{const r=document.getElementById('miniCv').getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height};});
 const open=()=>p.evaluate(()=>!document.getElementById('mini')||!document.getElementById('mini').classList.contains('hidden'));
 const res={};
 // LOCK: tap when the needle is in the zone (perfect bot, then a sloppy bot)
 await p.evaluate(k=>BP.dev.jump(k),G+'Lock Cutter (timing)');await p.waitForSelector('#mini:not(.hidden)');await sleep(600);await shot('lock-1');
 let taps=0,t0=Date.now();while(await open()&&Date.now()-t0<40000){const hit=await p.evaluate(()=>{const s=BP.minis().live();if(!s||s.a==null)return false;const T=Math.PI*2,d=Math.abs((((s.a-s.zone+Math.PI)%T)+T)%T-Math.PI);return d<s.w/2*.6;});if(hit){await p.click('#miniCut');taps++;await sleep(250);if(taps===2)await shot('lock-2');}else await sleep(20);}
 res.lock=await p.evaluate(()=>BP.minis().state());console.log('lock taps',taps,JSON.stringify(res.lock));await sleep(1500);
 // FLASH: drag the light onto each tag
 await p.evaluate(k=>BP.dev.jump(k),G+'Flashlight Peek (search)');await p.waitForSelector('#mini:not(.hidden)');await sleep(600);await shot('flash-1');
 const c=await cv();const tags=await p.evaluate(()=>BP.minis().live().tags.map(t=>({x:t.x,y:t.y})));
 await p.mouse.move(c.x+c.w/2,c.y+c.h/2);await p.mouse.down();let i=0;for(const t of tags){const tx=c.x+t.x*c.w/320,ty=c.y+t.y*c.h/320;await p.mouse.move(tx,ty,{steps:12});await sleep(550);if(i++===1)await shot('flash-2');}
 await p.mouse.up();await sleep(1500);console.log('flash',JSON.stringify(await p.evaluate(()=>BP.minis().state())));
 // TARP: drag up at a steady pace
 await p.evaluate(k=>BP.dev.jump(k),G+'Tarp Lift (pace)');await p.waitForSelector('#mini:not(.hidden)');await sleep(600);await shot('tarp-1');
 const c2=await cv();await p.mouse.move(c2.x+c2.w/2,c2.y+c2.h*.85);await p.mouse.down();let y=c2.y+c2.h*.85;for(let s=0;s<60&&await open();s++){y-=c2.h*.035;await p.mouse.move(c2.x+c2.w/2,y);await sleep(100);if(s===12)await shot('tarp-2');}
 await p.mouse.up();await sleep(1500);console.log('tarp',JSON.stringify(await p.evaluate(()=>BP.minis().state())));
 // a fast yank should rip
 await p.evaluate(k=>BP.dev.jump(k),G+'Tarp Lift (pace)');await p.waitForSelector('#mini:not(.hidden)');await sleep(500);await p.mouse.move(c2.x+c2.w/2,c2.y+c2.h*.9);await p.mouse.down();let yy=c2.y+c2.h*.9;for(let s=0;s<12;s++){yy-=c2.h*.1;await p.mouse.move(c2.x+c2.w/2,yy);await sleep(25);}await shot('tarp-rip');
 console.log('rips',await p.evaluate(()=>BP.minis().live().rips));await p.mouse.up();
 await p.evaluate(()=>window.__miniAbort&&window.__miniAbort());await sleep(800);
 // skip appears after 3 plays; auto-pass after perfect streak
 await p.evaluate(k=>BP.dev.jump(k),G+'Set 3 plays each (SKIP shows)');await sleep(300);await p.evaluate(k=>BP.dev.jump(k),G+'Lock Cutter (timing)');await p.waitForSelector('#mini:not(.hidden)');await sleep(500);
 console.log('skip visible',await p.evaluate(()=>!document.getElementById('miniSkip').classList.contains('hidden')));await shot('skip');await p.click('#miniSkip');await sleep(1200);
 await p.evaluate(k=>BP.dev.jump(k),G+'Set perfect streak = 3 (next auto-passes)');await sleep(300);
 const t1=Date.now();await p.evaluate(k=>BP.dev.jump(k),G+'Unit 2 opening: tarp lift');await sleep(2500);console.log('auto-pass open?',await open(),'streak',await p.evaluate(()=>BP.minis().state().streak),'in unit',await p.evaluate(()=>!document.getElementById('cleanout').classList.contains('hidden')));
 await sleep(2500);await shot('after-autopass');console.log('errs',errs.length,JSON.stringify(errs.slice(0,4)));await b.close();})().catch(e=>{console.error(e);process.exit(1);});
