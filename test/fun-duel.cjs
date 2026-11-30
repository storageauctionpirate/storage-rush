// Live Auction Duel check. Usage: node test/fun-duel.cjs <W> <H> <outDir>
const puppeteer=require('puppeteer-core'),path=require('path'),fs=require('fs');
const [,,W='390',H='844',OUT='/tmp/duel']=process.argv;const sleep=ms=>new Promise(r=>setTimeout(r,ms));fs.mkdirSync(OUT,{recursive:true});
(async()=>{const m=+W<600;const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',x=>{if(x.type()==='error')errs.push(x.text());});
 await p.setViewport({width:+W,height:+H,deviceScaleFactor:m?1.5:1,isMobile:m,hasTouch:m});
 await p.goto((process.env.BASE||'http://127.0.0.1:8872/')+'fun/?fresh=1&dev=1',{waitUntil:'load'});await p.waitForFunction(()=>window.BP&&BP.dev&&BP.perf().readyMs!=null,{timeout:60000});
 const shot=async t=>p.screenshot({path:path.join(OUT,`${W}x${H}-duel-${t}.jpg`),type:'jpeg',quality:70});const G='LIVE AUCTION DUEL (T7):';
 const h2=()=>p.evaluate(()=>{const e=document.querySelector('#modalBody h2');return e?e.textContent:null});
 const act=async a=>{await p.waitForSelector('[data-act=dl][data-a='+a+']:not([disabled])',{timeout:15000});await p.click('[data-act=dl][data-a='+a+']');await sleep(500);};
 const hasDl=()=>p.evaluate(()=>!!document.querySelector('[data-act=dl]'));
 // run 1: scout, raise, hold, then walk away -> takeover reveal
 await p.evaluate(k=>BP.dev.jump(k),G+'Tough rival (high limit)');await p.waitForSelector('[data-act=dl]',{timeout:20000});await sleep(500);console.log('r1 start',await h2());await shot('1-round');
 await act('scout');console.log('after scout',await h2());await shot('2-scouted');
 if(await hasDl()){await act('raise');console.log('after raise',await h2());await shot('3-raised');}
 if(await hasDl()){await act('walk');}
 if(await hasDl()){await act('walk');}
 await sleep(1800);console.log('end1',await h2());await shot('4-takeover');
 await p.evaluate(()=>{const b=document.querySelector('#modalBody [data-act=closeModal]');if(b)b.click();});await sleep(1200);
 // run 2: easy rival, keep raising to win
 await p.evaluate(k=>BP.dev.jump(k),G+'Easy rival (low limit)');await p.waitForSelector('[data-act=dl]',{timeout:20000});
 for(let i=0;i<12&&await hasDl();i++){await act('raise');}
 await sleep(900);console.log('end2',await h2());await shot('5-win');
 await p.evaluate(()=>{const b=document.querySelector('#modalBody [data-act=closeModal]');if(b)b.click();});await sleep(2500);
 console.log('in unit',await p.evaluate(()=>!document.getElementById('cleanout').classList.contains('hidden')),'title',await p.evaluate(()=>document.getElementById('cleanTitle').textContent));
 console.log('errs',errs.length,JSON.stringify(errs.slice(0,4)));await b.close();})().catch(e=>{console.error(e);process.exit(1);});
