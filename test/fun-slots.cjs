// Lucky Locker check. Usage: node test/fun-slots.cjs <W> <H> <outDir>
const puppeteer=require('puppeteer-core'),path=require('path'),fs=require('fs');
const [,,W='390',H='844',OUT='/tmp/slots']=process.argv;const sleep=ms=>new Promise(r=>setTimeout(r,ms));fs.mkdirSync(OUT,{recursive:true});
(async()=>{const m=+W<600;const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',x=>{if(x.type()==='error')errs.push(x.text());});
 await p.setViewport({width:+W,height:+H,deviceScaleFactor:m?1.5:1,isMobile:m,hasTouch:m});
 await p.goto((process.env.BASE||'http://127.0.0.1:8872/')+'fun/?fresh=1&dev=1',{waitUntil:'load'});await p.waitForFunction(()=>window.BP&&BP.dev&&BP.perf().readyMs!=null,{timeout:60000});
 const shot=async t=>p.screenshot({path:path.join(OUT,`${W}x${H}-slot-${t}.jpg`),type:'jpeg',quality:70});const G='LUCKY LOCKER (slot rebuild):';
 const msg=()=>p.evaluate(()=>{const e=document.getElementById('slotMsg');return e?e.textContent:null});
 const jump=async k=>{const ok=await p.evaluate(k=>BP.dev.jump(k),G+k);if(!ok)throw new Error('no jump '+k);await p.waitForSelector('#reelbox,.ladder',{timeout:20000});};
 const reset=async()=>{await p.evaluate(()=>{document.getElementById('modal').classList.add('hidden')});await sleep(300);};
 // idle
 await jump('Open slot (+3 earned spins)');await sleep(500);await shot('1-idle');console.log('idle',await msg());
 await p.click('[data-act=spin]');await sleep(500);await shot('2-spinning');await sleep(3500);await shot('3-result');console.log('spin1',await msg());
 await p.evaluate(()=>document.querySelector('[data-act=closeModal]').click());await sleep(500);
 // tease
 await jump('Auto: near-miss tease (2 trucks, then a key)');await sleep(1700);await shot('4-tense');console.log('tense',await p.evaluate(()=>document.getElementById('reelbox').className));await sleep(3000);await shot('5-nearmiss');console.log('near',await msg());
 await p.evaluate(()=>document.querySelector('[data-act=closeModal]').click());await sleep(500);
 // ladder
 await jump('Auto: 3 Crown Chests (jackpot ladder)');await sleep(3500);await shot('6-chests');await p.waitForSelector('.ladder',{timeout:20000});await sleep(1500);await shot('7-ladder');await sleep(3500);await shot('8-ladder-end');console.log('ladder',await msg());
 await sleep(1500);await p.evaluate(()=>{const b=document.querySelector('[data-act=closeModal]');if(b)b.click();});await sleep(500);
 // truck bonus
 await jump('Auto: 3 Trucks (Pick-a-Crate bonus)');await p.waitForSelector('.crates',{timeout:20000});await sleep(500);await shot('9-crates');
 for(let i=0;i<3;i++){await p.evaluate(i=>{document.querySelectorAll('.crate:not(.open)')[i].click()},i);await sleep(400);}await sleep(500);await shot('10-crates-open');await sleep(2500);console.log('crates',await msg());
 await p.evaluate(()=>{const b=document.querySelector('[data-act=closeModal]');if(b)b.click();});await sleep(500);
 // free spins
 await jump('Auto: 3 Tarps (free spins, sticky wilds)');await sleep(6500);await shot('11-freespins');console.log('free',await msg());await sleep(12000);await shot('12-freespins-later');console.log('free2',await msg());
 await sleep(6000);console.log('errs',errs.length,JSON.stringify(errs.slice(0,4)));await b.close();})().catch(e=>{console.error(e);process.exit(1);});
