// Music layers + SFX check. Usage: node test/fun-sound.cjs <W> <H> <outDir>
const puppeteer=require('puppeteer-core'),fs=require('fs');
const [,,W='390',H='844',OUT='/tmp/sound']=process.argv;const sleep=ms=>new Promise(r=>setTimeout(r,ms));fs.mkdirSync(OUT,{recursive:true});
(async()=>{const m=+W<600;const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',x=>{if(x.type()==='error')errs.push(x.text());});
 await p.setViewport({width:+W,height:+H,deviceScaleFactor:1,isMobile:m,hasTouch:m});
 await p.goto((process.env.BASE||'http://127.0.0.1:8872/')+'fun/?fresh=1&dev=1',{waitUntil:'load'});await p.waitForFunction(()=>window.BP&&BP.dev&&BP.perf().readyMs!=null,{timeout:60000});
 await p.click('[data-act=start]');await p.waitForSelector('#cleanout:not(.hidden)',{timeout:40000});await sleep(1500);
 const G='SOUND LAB (T5: music layers + sound effects):';const st=()=>p.evaluate(()=>__MU.state());
 const out={};for(const k of ['Music: board (calm)','Music: unit (calm + dig)','Music: RUSH (all layers, tempo climbs)','Music: JACKPOT hit (6s)']){await p.evaluate(k=>BP.dev.jump(k),G+k);await sleep(2600);out[k]=await st();console.log(k,JSON.stringify(out[k]));}
 await sleep(7000);console.log('after jackpot hit',JSON.stringify(await st()));
 const n=await p.evaluate(async()=>{const m=await import('./audio.js');let ok=0;for(const k of m.SFX_LIST){try{m.A[k](1);ok++;}catch(e){console.error('sfx '+k+' '+e.message);}}return [ok,m.SFX_LIST.length];});console.log('sfx ok/total',n.join('/'));
 // sliders exist in menu
 await p.evaluate(()=>{window.__h=1;});await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.dataset.act==='menu');if(b)b.click();else console.error('no menu button');});await sleep(500);console.log('sliders',await p.evaluate(()=>document.querySelectorAll('[data-vol]').length));
 await p.evaluate(()=>{const e=document.querySelector('[data-vol=music]');if(e){e.value=20;e.dispatchEvent(new Event('input',{bubbles:true}));}});console.log('vol',await p.evaluate(()=>localStorage.getItem('storageRush.fun.vol')));
 console.log('errs',errs.length,JSON.stringify(errs.slice(0,4)));await b.close();})().catch(e=>{console.error(e);process.exit(1);});
