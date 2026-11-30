// Dev menu check: jumps to every entry in the ?dev=1 menu on a fresh dev save and records what opened. Usage: node test/fun-dev.cjs <W> <H> <outDir> [filterSubstring]
const puppeteer=require('puppeteer-core'),path=require('path'),fs=require('fs');
const [,,W='390',H='844',OUT='/tmp/dev',FILTER='']=process.argv;const sleep=ms=>new Promise(r=>setTimeout(r,ms));fs.mkdirSync(OUT,{recursive:true});
(async()=>{const m=+W<600;const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const BASE=process.env.BASE||'http://127.0.0.1:8872/';
 const open=async()=>{const p=await b.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push('PE '+e.message));p.on('console',x=>{if(x.type()==='error')p.errs.push(x.text());});
  await p.setViewport({width:+W,height:+H,deviceScaleFactor:1,isMobile:m,hasTouch:m});await p.goto(BASE+'fun/?dev=1&fresh=1',{waitUntil:'load'});
  await p.waitForFunction(()=>window.BP&&BP.dev&&BP.perf().readyMs!=null,{timeout:60000});return p;};
 let p=await open();const keys=await p.evaluate(()=>BP.dev.list());await p.close();
 const rows=[];let total=0;
 for(const k of keys){if(FILTER&&!k.includes(FILTER))continue;const q=await open();await sleep(800);
  const r=await q.evaluate(k=>BP.dev.jump(k),k);const long=/LOCKER TYPES|Sealed|Rival/.test(k);await sleep(long?6000:3500);
  const st=await q.evaluate(()=>({modal:!document.getElementById('modal').classList.contains('hidden'),reveal:!document.getElementById('reveal').classList.contains('hidden'),clean:!document.getElementById('cleanout').classList.contains('hidden'),banner:+getComputedStyle(document.getElementById('banner')).opacity>0.05,toast:!!document.querySelector('#toast.show'),panel:!document.getElementById('panel').classList.contains('hidden'),title:getComputedStyle(document.getElementById('title')).display!=='none'}));
  const f=path.join(OUT,`${W}x${H}-`+k.replace(/[^a-z0-9]+/gi,'_').slice(0,50)+'.jpg');await q.screenshot({path:f,type:'jpeg',quality:60});
  rows.push({k,r,...st,errs:q.errs.length,e:q.errs.slice(0,2)});await q.close();total+=q.errs.length;console.log(k,JSON.stringify(st),'errs',q.errs.length,q.errs.slice(0,1).join('|').slice(0,160));}
 fs.writeFileSync(path.join(OUT,`${W}x${H}-dev.json`),JSON.stringify(rows,null,1));console.log('TOTAL jumps',rows.length,'errors',total);await b.close();})().catch(e=>{console.error(e);process.exit(1);});
