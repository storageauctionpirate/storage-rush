// Rush meter check. Usage: node test/fun-rush.cjs <W> <H> <outDir>
const puppeteer=require('puppeteer-core'),path=require('path'),fs=require('fs');
const [,,W='390',H='844',OUT='/tmp/rush']=process.argv;const sleep=ms=>new Promise(r=>setTimeout(r,ms));fs.mkdirSync(OUT,{recursive:true});
(async()=>{const m=+W<600;const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',x=>{if(x.type()==='error')errs.push(x.text());});
 await p.setViewport({width:+W,height:+H,deviceScaleFactor:m?1.5:1,isMobile:m,hasTouch:m});
 await p.goto((process.env.BASE||'http://127.0.0.1:8872/')+'fun/?fresh=1&dev=1',{waitUntil:'load'});await p.waitForFunction(()=>window.BP&&BP.dev&&BP.perf().readyMs!=null,{timeout:60000});
 const shot=async t=>p.screenshot({path:path.join(OUT,`${W}x${H}-rush-${t}.jpg`),type:'jpeg',quality:70});
 await p.evaluate(()=>BP.dev.jump('RUSH METER:Unit 1 with meter FULL (tap GO!)'));await p.waitForSelector('#cleanout:not(.hidden)',{timeout:60000});await sleep(3000);await p.evaluate(()=>BP.snapCam());await sleep(1500);
 console.log('ready',JSON.stringify(await p.evaluate(()=>BP.rush())));await shot('1-ready');
 await p.click('#rushBtn');await sleep(900);console.log('fired',JSON.stringify(await p.evaluate(()=>BP.rush())));await shot('2-fired');await sleep(1600);await shot('3-fired-settled');
 const log=[];for(let g=0;g<14;g++){const s=await p.evaluate(()=>BP.state());if(s.reveal){await sleep(1300);await p.mouse.click(+W/2,+H/2);await sleep(500);continue;}
  if(s.modal)break;if(s.gridBusy||s.status!=='play'){await sleep(400);continue;}
  const bm=await p.evaluate(()=>BP.bestMove());if(!bm){await sleep(400);continue;}
  const a=await p.evaluate(a=>BP.cellXY(a[0],a[1]),bm.a),c=await p.evaluate(a=>BP.cellXY(a[0],a[1]),bm.b);await p.mouse.click(a.x,a.y);await sleep(60);await p.mouse.click(c.x,c.y);
  for(let w=0;w<80;w++){await sleep(300);const s2=await p.evaluate(()=>BP.state());if(s2.reveal){await sleep(1200);await p.mouse.click(+W/2,+H/2);continue;}if(!s2.gridBusy&&!s2.reveal)break;}
  await sleep(500);const r=await p.evaluate(()=>BP.rush());log.push(r);console.log('move',g,JSON.stringify(r));if(g==1)await shot('4-mid');if(!r.on&&g>2)break;}
 await sleep(800);await shot('5-after');console.log('errs',errs.length,JSON.stringify(errs.slice(0,4)));await b.close();})().catch(e=>{console.error(e);process.exit(1);});
