// Frame-by-frame check of progressive unloading. Usage: node test/fun-unload.cjs <W> <H> <outDir> [fresh]
const puppeteer=require('puppeteer-core'),path=require('path'),fs=require('fs');
const [,,W='390',H='844',OUT='/tmp/unload']=process.argv;const sleep=ms=>new Promise(r=>setTimeout(r,ms));fs.mkdirSync(OUT,{recursive:true});
(async()=>{const m=+W<600;const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',x=>{if(x.type()==='error')errs.push(x.text());});
 await p.setViewport({width:+W,height:+H,deviceScaleFactor:m?1.5:1,isMobile:m,hasTouch:m});
 await p.goto((process.env.BASE||'http://127.0.0.1:8872/')+'fun/?fresh=1&debug=1',{waitUntil:'load'});await p.waitForFunction(()=>window.BP&&BP.perf().readyMs!=null,{timeout:60000});
 await p.click('[data-act=start]');await p.waitForSelector('#cleanout:not(.hidden)',{timeout:30000});await sleep(3000);await p.evaluate(()=>BP.snapCam());await sleep(1200);
 const U=()=>p.evaluate(()=>BP.unit());const rows=[];let n=0;const shot=async tag=>{const f=path.join(OUT,`${W}x${H}-unload-${String(n).padStart(2,'0')}${tag}.jpg`);await p.screenshot({path:f,type:'jpeg',quality:70});};
 let u=await U();rows.push({move:0,...u});await shot('-full');
 for(let g=0;g<60;g++){const s=await p.evaluate(()=>BP.state());if(s.reveal){await sleep(1300);await p.mouse.click(+W/2,+H/2);await sleep(500);continue;}
  if(s.modal)break;if(s.gridBusy||s.status!=='play'){await sleep(400);continue;}
  const bm=await p.evaluate(()=>BP.bestMove());if(!bm){await sleep(400);continue;}
  const a=await p.evaluate(a=>BP.cellXY(a[0],a[1]),bm.a),c=await p.evaluate(a=>BP.cellXY(a[0],a[1]),bm.b);await p.mouse.click(a.x,a.y);await sleep(60);await p.mouse.click(c.x,c.y);
  // wait for the match to resolve, tapping through any treasure card
  for(let w=0;w<80;w++){await sleep(300);const s2=await p.evaluate(()=>BP.state());if(s2.reveal){await sleep(1200);await p.mouse.click(+W/2,+H/2);continue;}if(!s2.gridBusy&&!s2.reveal)break;}
  await sleep(900);u=await U();n++;rows.push({move:n,...u});await shot('');if(u.pulled>=u.need)break;}
 // summary modal appears after the finale; unit must be empty by then
 await p.waitForFunction(()=>BP.state().modal,{timeout:90000}).catch(()=>{});await sleep(800);u=await U();n++;rows.push({move:'clear',...u});await shot('-clear');
 console.log(rows.map(r=>`move ${r.move}: props ${r.left}/${r.total} queued ${r.queued} pieces ${r.pieces} pulled ${r.pulled}/${r.need}`).join('\n'));
 {const L=rows.map(r=>r.left),T=rows[0].total;let md=0;for(let i=1;i<L.length;i++)md=Math.max(md,L[i-1]-L[i]);console.log('max single-step drop',md,'of',T,(100*md/T).toFixed(1)+'%','(no cap: big combos pull a lot by design)','; strictly dropping every match:',L.slice(0,-1).every((v,i)=>i===0||v<L[i-1])&&L[L.length-1]===0?'yes':'NO');}
 fs.writeFileSync(path.join(OUT,`${W}x${H}-unload.json`),JSON.stringify(rows,null,1));console.log('errs',errs.length,JSON.stringify(errs.slice(0,4)));await b.close();})().catch(e=>{console.error(e);process.exit(1);});
