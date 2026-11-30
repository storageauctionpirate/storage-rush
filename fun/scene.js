// Storage Auction Rush — PLAY-LOOK scene: same layout/physics as /play/, relit to vibrant golden hour (no teal). Original procedural art, Three.js (MIT, vendored).
import * as THREE from './vendor/three.module.min.js';
import * as DICE from './dice.js';
import * as MOD from './models.js';
const KN='assets/kenney/';

const DISP='"Luckiest Guy",system-ui,sans-serif';
const TAU=Math.PI*2, ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2, back=t=>{const c=1.70158;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);};
const COL={sand:0xd9b77d,dust:0xc89a62,asphalt:0x5a5450,teal:0xb5471f,deepTeal:0x7a2e12,coral:0xe0674a,cream:0xfff1d2,brass:0xd9a441,
  rust:0xa4532f,orange:0xe9792f,purple:0x6a3c8c,skin:0xd99a74,beard:0x3b2a20,black:0x23201f,red:0xb8332c,white:0xf4ead6};
export const SPACE_STYLE={payday:{c:0xf1b740,label:'PAYDAY',icon:'$'},auction:{c:0xe9792f,label:'AUCTION',icon:'🔨'},pawn:{c:0x4fb04a,label:'PAWN',icon:'💰'},
  flea:{c:0xd9584a,label:'FLEA',icon:'🏷️'},upgrade:{c:0x3d8de0,label:'UPGRADE',icon:'⬆'},rival:{c:0x7a4aa0,label:'RIVAL',icon:'🤠'},bonus:{c:0xe0b23a,label:'CASES',icon:'🧳'},slot:{c:0xc2417a,label:'LUCKY',icon:'🎰'},off:{c:0x8fa58f,label:'DAY OFF',icon:'☕'}};

let renderer,scene,camera,clock,canvas,W=1,H=1,quality='high';
const anims=[];               // {t0,dur,fn,res}
const parts=[];               // particles
let pirate,earl,truck,dice,flea,fleaLevel=0,locker,spaces=[],curve,ring;
const camState={pos:new THREE.Vector3(0,30,26),look:new THREE.Vector3(0,0,0),tPos:new THREE.Vector3(0,30,26),tLook:new THREE.Vector3(),mode:'overview',k:2.2};
export const perf={frames:new Float32Array(600),cpu:new Float32Array(600),fi:0,n:0,last:0};
let onFrame=null,onHit=null;const mixers=[];export function setHitHook(f){onHit=f;}

function mat(c,o={}){return new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.78,metalness:0},o));}
function box(w,h,d,m,x=0,y=0,z=0,p){const g=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);g.position.set(x,y,z);g.castShadow=g.receiveShadow=true;if(p)p.add(g);return g;}
function cyl(rt,rb,h,m,x=0,y=0,z=0,p,seg=14){const g=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),m);g.position.set(x,y,z);g.castShadow=g.receiveShadow=true;if(p)p.add(g);return g;}
function sph(r,m,x=0,y=0,z=0,p,s=16){const g=new THREE.Mesh(new THREE.SphereGeometry(r,s,Math.max(8,s*.6|0)),m);g.position.set(x,y,z);g.castShadow=true;if(p)p.add(g);return g;}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw(x,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function noiseTex(base,spots,n=900,size=256){return canvasTex(size,size,(x,w,h)=>{x.fillStyle=base;x.fillRect(0,0,w,h);for(let i=0;i<n;i++){x.fillStyle=spots[i%spots.length];x.globalAlpha=.05+Math.random()*.12;const r=1+Math.random()*5;x.beginPath();x.arc(Math.random()*w,Math.random()*h,r,0,TAU);x.fill();}x.globalAlpha=1;});}
function drop(parent,o){parent.remove(o);o.traverse(x=>{if(x.geometry&&x.geometry!==coinGeo&&x.geometry!==dustGeo&&!x.geometry.userData.keep)x.geometry.dispose();});}
let vt=0,tscale=1,shakeAmp=0;
export function setTimeScale(f){tscale=f;}
export function camShake(a){shakeAmp=Math.max(shakeAmp,a);}
function tween(dur,fn){return new Promise(res=>anims.push({t0:vt,dur,fn,res}));}

export function init(cv,opts={}){
  canvas=cv;const dpr=Math.min(window.devicePixelRatio||1,opts.maxDpr||2);
  renderer=new THREE.WebGLRenderer({canvas,antialias:dpr<2,powerPreference:'high-performance'});
  renderer.setPixelRatio(dpr);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  scene=new THREE.Scene();
  scene.background=canvasTex(8,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#2f7fd6');g.addColorStop(.3,'#6fb4ee');g.addColorStop(.55,'#ffd9a2');g.addColorStop(.8,'#ffae6a');g.addColorStop(1,'#ff8a5a');x.fillStyle=g;x.fillRect(0,0,w,h);});
  scene.fog=new THREE.Fog(0xf6c48e,46,105);
  camera=new THREE.PerspectiveCamera(42,1,.1,260);clock=new THREE.Clock();
  scene.add(new THREE.HemisphereLight(0xffeccb,0xa88050,1.3));
  const sun=new THREE.DirectionalLight(0xffc27a,2.8);sun.position.set(-20,17,11);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:5,far:80});sun.shadow.bias=-.0005;sun.shadow.normalBias=.02;scene.add(sun);
  const fill=new THREE.DirectionalLight(0x9aa6ff,.5);fill.position.set(16,9,-18);scene.add(fill);
  buildGround();buildBoard(opts.spaces||[]);buildFacility();buildFlea();pirate=buildPirate();earl=buildEarl();truck=buildTruck();dice=buildDice();buildLocker();
  scene.add(pirate,earl,truck,dice);dice.userData.m.visible=false;
  DICE.initDice(dice.userData.m,(k,p)=>{if(onHit)onHit(k);if(k>.35)dust(new THREE.Vector3(p.x,.1,p.z),3,.4);});spaces.forEach(sp=>DICE.addTile(sp.p.x,sp.p.z,1.42,.35));
  loadModels();
  resize();addEventListener('resize',resize);
  perf.last=performance.now();renderer.setAnimationLoop(loop);
  return {THREE,scene,camera,renderer};
}
export function setQuality(q){quality=q;if(q==='low'){renderer.setPixelRatio(1);renderer.shadowMap.enabled=false;scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});}resize();}
export function getQuality(){return quality;}
export function setFrameHook(f){onFrame=f;}
export function resize(){W=innerWidth;H=innerHeight;renderer.setSize(W,H,false);camera.aspect=W/H;camera.fov=W<H?52:40;camera.updateProjectionMatrix();}

function buildGround(){
  const g=new THREE.Mesh(new THREE.PlaneGeometry(200,200),mat(0xe0a35f,{map:noiseTex('#e0a35f',['#c07a3f','#f2c27d','#b5683a'],1600)}));
  g.material.map.wrapS=g.material.map.wrapT=THREE.RepeatWrapping;g.material.map.repeat.set(10,10);g.rotation.x=-Math.PI/2;g.receiveShadow=true;scene.add(g);
  const lot=new THREE.Mesh(new THREE.PlaneGeometry(46,40),mat(0x93aa52,{map:noiseTex('#93aa52',['#7f9a45','#bccd74','#6f8a3c','#d8c070'],2600)}));lot.rotation.x=-Math.PI/2;lot.position.y=.01;lot.receiveShadow=true;scene.add(lot);
  // distant mesas for depth
  const mm=mat(0xe07a45,{flatShading:true});for(let i=0;i<14;i++){const a=i/14*TAU,r=70+(i%3)*9;const m=cyl(4+Math.random()*7,9+Math.random()*8,5+Math.random()*9,mm,Math.cos(a)*r,2,Math.sin(a)*r,scene,7);m.castShadow=false;}
}
function buildBoard(types){
  const pts=[[0,9],[5.5,8.5],[9.5,5],[11,0],[9,-4.5],[4.5,-6.5],[0,-5],[-3.5,-8.5],[-8.5,-8],[-11,-3.5],[-9.5,1.5],[-5.5,3],[-3.5,6.5]].map(p=>new THREE.Vector3(p[0],0,p[1]));
  curve=new THREE.CatmullRomCurve3(pts,true,'catmullrom',.5);
  // road ribbon
  const N=260,pos=[],uv=[],idx=[];for(let i=0;i<=N;i++){const u=i/N,p=curve.getPointAt(u%1),t=curve.getTangentAt(u%1),n=new THREE.Vector3(-t.z,0,t.x).normalize();
    [-1.45,1.45].forEach((s,j)=>{pos.push(p.x+n.x*s,.04,p.z+n.z*s);uv.push(j,u*40);});if(i<N){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}}
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));rg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));rg.setIndex(idx);rg.computeVertexNormals();
  const rt=canvasTex(64,128,(x,w,h)=>{x.fillStyle='#e7c891';x.fillRect(0,0,w,h);x.fillStyle='#b98955';x.fillRect(0,0,5,h);x.fillRect(w-5,0,5,h);x.fillStyle='#fff3d4';x.globalAlpha=.6;x.fillRect(w/2-2,10,4,50);x.globalAlpha=.12;x.fillStyle='#7a5633';for(let i=0;i<120;i++)x.fillRect(Math.random()*w,Math.random()*h,2,2);});
  rt.wrapS=rt.wrapT=THREE.RepeatWrapping;const road=new THREE.Mesh(rg,mat(0xffffff,{map:rt,roughness:.95,side:THREE.DoubleSide}));road.receiveShadow=true;scene.add(road);
  setSpaces(types);
}
const tileTex={};
function iconTex(type){if(tileTex[type])return tileTex[type];const s=SPACE_STYLE[type];
  return tileTex[type]=canvasTex(256,256,(x,w,h)=>{x.fillStyle='#fff6df';x.beginPath();x.arc(128,128,122,0,TAU);x.fill();x.fillStyle='#'+s.c.toString(16).padStart(6,'0');x.beginPath();x.arc(128,128,106,0,TAU);x.fill();
    x.fillStyle='#fff7e3';x.font='900 92px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(s.icon,128,108);x.font='34px '+DISP;x.fillText(s.label,128,192);});}
export function setSpaces(types){spaces.forEach(s=>scene.remove(s.g));spaces=[];
  types.forEach((ty,i)=>{const u=i/types.length,p=curve.getPointAt(u),g=new THREE.Group();g.position.copy(p);const s=SPACE_STYLE[ty];
    const base=cyl(1.32,1.42,.26,mat(0x6b4b32),0,.13,0,g,28);base.castShadow=false;
    const top=cyl(1.18,1.18,.08,mat(s.c,{roughness:.55}),0,.3,0,g,28);top.castShadow=false;
    const face=new THREE.Mesh(new THREE.CircleGeometry(1.08,32),new THREE.MeshStandardMaterial({map:iconTex(ty),roughness:.6}));face.rotation.x=-Math.PI/2;face.position.y=.345;g.add(face);
    const glow=new THREE.Mesh(new THREE.RingGeometry(1.22,1.5,32),new THREE.MeshBasicMaterial({color:0xfff0a8,transparent:true,opacity:0,depthWrite:false}));glow.rotation.x=-Math.PI/2;glow.position.y=.36;g.add(glow);
    scene.add(g);spaces.push({g,type:ty,p:p.clone(),glow});});}
export function spacePos(i){return spaces[(i+spaces.length)%spaces.length].p;}
export function highlight(i){spaces.forEach((s,j)=>{s.hl=j===i;});}

function storageRow(x,z,rot,n,label){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;
  const wall=mat(0xd8cbb4,{map:noiseTex('#d8cbb4',['#b9a88f','#efe4cc'],500)}),roof=mat(0xe0674a,{roughness:.6}),trim=mat(0x7a3a16);
  box(n*3.1+.4,3.1,3.2,wall,0,1.55,0,g);box(n*3.1+.9,.32,3.9,roof,0,3.25,.15,g);
  const door=canvasTex(128,128,(c,w,h)=>{c.fillStyle='#e97a32';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=9){c.fillStyle='#c35f24';c.fillRect(0,y,w,2);c.fillStyle='#ff9d55';c.fillRect(0,y+2,w,1);}c.fillStyle='#ece3cc';c.fillRect(w/2-8,h-18,16,6);});
  for(let i=0;i<n;i++){const d=new THREE.Mesh(new THREE.PlaneGeometry(2.45,2.45),mat(0xffffff,{map:door,roughness:.5,metalness:.15}));d.position.set((i-(n-1)/2)*3.1,1.3,1.61);g.add(d);
    const num=new THREE.Mesh(new THREE.PlaneGeometry(.7,.35),new THREE.MeshBasicMaterial({map:canvasTex(64,32,(c)=>{c.fillStyle='#fff3d5';c.fillRect(0,0,64,32);c.fillStyle='#3a2210';c.font='24px '+DISP;c.textAlign='center';c.fillText(label+(i+1),32,24);})}));num.position.set(d.position.x,2.75,1.62);g.add(num);}
  box(n*3.1+.4,.18,.12,trim,0,2.62,1.62,g);scene.add(g);return g;}
function buildFacility(){
  storageRow(0,-15.5,0,6,'A');storageRow(-17,1,Math.PI/2,5,'B');storageRow(17,-2,-Math.PI/2,5,'C');
  // office + sign
  const office=new THREE.Group();office.position.set(-12.5,0,12);office.rotation.y=.5;box(5,3.4,4,mat(0xe9d7b5),0,1.7,0,office);box(5.6,.4,4.6,mat(COL.teal),0,3.6,0,office);
  box(1.2,2.2,.1,mat(0x5a3418),.8,1.1,2.02,office);box(1.6,1,.08,mat(0x9fd5e0,{emissive:0x335d63,roughness:.2}),-1.2,1.8,2.02,office);scene.add(office);
  const sign=new THREE.Group();sign.position.set(13,0,10.5);sign.rotation.y=-.5;cyl(.15,.15,5,mat(0x40312a),-1.8,2.5,0,sign);cyl(.15,.15,5,mat(0x40312a),1.8,2.5,0,sign);
  const sp=new THREE.Mesh(new THREE.BoxGeometry(4.6,1.9,.25),[mat(0x3b2e28),mat(0x3b2e28),mat(0x3b2e28),mat(0x3b2e28),new THREE.MeshStandardMaterial({map:canvasTex(512,212,(x,w,h)=>{x.fillStyle='#3a2210';x.fillRect(0,0,w,h);x.strokeStyle='#f0b648';x.lineWidth=10;x.strokeRect(10,10,w-20,h-20);x.fillStyle='#ffe2a1';x.textAlign='center';x.font='42px '+DISP;x.fillText('SUNNYVALE',w/2,80);x.font='68px '+DISP;x.fillStyle='#ff8a43';x.fillText('STORAGE',w/2,150);x.font='700 22px system-ui';x.fillStyle='#e9e1c8';x.fillText('AUCTIONS EVERY DAY',w/2,190);}),emissive:0x111111}),mat(0x3b2e28)]);
  sp.position.y=4.3;sp.castShadow=true;sign.add(sp);scene.add(sign);
  // fence, lamps, props
  const post=mat(0x6b6560,{metalness:.5,roughness:.4});for(let i=0;i<34;i++){const a=i/34*TAU;cyl(.06,.06,1.6,post,Math.cos(a)*23,.8,Math.sin(a)*21,scene,6).castShadow=false;}
  const lampM=mat(0x4a2e1a,{metalness:.6,roughness:.35}),bulb=new THREE.MeshStandardMaterial({color:0xfff3c1,emissive:0xffd27a,emissiveIntensity:2.4});
  [[-6.8,6.2],[7.2,-9.4],[13.5,4],[-14,-6]].forEach(([x,z])=>{cyl(.09,.13,4.2,lampM,x,2.1,z,scene,8);box(.9,.1,.12,lampM,x+.4,4.2,z,scene);sph(.18,bulb,x+.8,4.05,z,scene,10);});
  const crate=mat(0xa8703e,{map:noiseTex('#a8703e',['#7b4f2c','#c58e56'],400)}),barrel=mat(0x3d7fc4,{metalness:.3,roughness:.5});
  [[3,3.3],[-1.5,1.8],[6.8,-1.5],[-6.5,-1.2],[2.5,-11],[-12.5,-11.5],[15,-9]].forEach(([x,z],i)=>{box(.9,.9,.9,crate,x,.45,z,scene).rotation.y=i;if(i%2)cyl(.4,.4,1.1,barrel,x+1.1,.55,z+.3,scene,12);});
  buildScenery();
  const cactus=mat(0x5b8a4f,{flatShading:true});[[19,14],[-20,15],[22,-14],[-21,-16],[5,19]].forEach(([x,z])=>{cyl(.35,.42,3,cactus,x,1.5,z,scene,8);cyl(.22,.22,1.2,cactus,x+.5,2,z,scene,8).rotation.z=-.9;});
}
function buildScenery(){ // cheap shared-geometry palms + flower bushes: warm color pops like the painted original
  const trunk=mat(0x8a5a2b,{flatShading:true}),leafA=mat(0x3fa63a,{flatShading:true}),leafB=mat(0x6cc04a,{flatShading:true}),tg=new THREE.CylinderGeometry(.16,.3,4.4,7),lg=new THREE.BoxGeometry(3,.07,.62);
  [[-20,9.5],[20.5,8],[-21,-10],[21,-12],[4,17.5],[-4.5,18],[-26,2],[26,0],[-14,-19.5],[14,-19.5],[-8,15.5],[9,15]].forEach(([x,z],i)=>{const p=new THREE.Group();p.position.set(x,0,z);p.rotation.y=i*1.7;
    const t=new THREE.Mesh(tg,trunk);t.position.y=2.2;t.rotation.z=.08*(i%2?1:-1);t.castShadow=true;p.add(t);
    for(let k=0;k<7;k++){const l=new THREE.Mesh(lg,k%2?leafA:leafB);const a=k/7*TAU;l.position.set(Math.cos(a)*1.3,4.35,Math.sin(a)*1.3);l.rotation.y=-a;l.rotation.z=-.5;l.castShadow=true;p.add(l);}
    scene.add(p);});
  const bush=mat(0x4a9a3a,{flatShading:true}),fl=[mat(0xff4f9a),mat(0xffd23a),mat(0xff7a2a)],bg=new THREE.IcosahedronGeometry(.75,1),fg=new THREE.SphereGeometry(.15,6,5);
  [[-18.5,8],[18.8,6.5],[-19.5,-8.5],[19.5,-10],[2.5,17],[-6,17.2],[-9.5,14.4],[10.5,14.3],[12.5,-8],[-12,-8.5]].forEach(([x,z],i)=>{const b=new THREE.Mesh(bg,bush);b.position.set(x,.55,z);b.scale.set(1.2,.8,1);b.castShadow=true;scene.add(b);
    for(let k=0;k<5;k++){const f=new THREE.Mesh(fg,fl[(i+k)%3]);const a=k*1.3+i;f.position.set(x+Math.cos(a)*.7,.85+Math.sin(a*2)*.15,z+Math.sin(a)*.5);scene.add(f);}});
}
function buildFlea(){flea=new THREE.Group();const p=curve.getPointAt(7/16);const t=curve.getTangentAt(7/16);const n=new THREE.Vector3(-t.z,0,t.x).normalize();
  flea.position.copy(p).addScaledVector(n,-4.1);flea.rotation.y=Math.atan2(n.x,n.z)+Math.PI;scene.add(flea);setFleaStage(0,true);}
function fleaStage(level){const g=new THREE.Group();const wood=mat(0x9a6438,{map:noiseTex('#9a6438',['#744627','#bd8550'],300)}),cloth=mat(0xe8691a),stripe=canvasTex(64,64,(x)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?'#fff0d0':'#df5b45';x.fillRect(i*8,0,8,64);}});
  if(level===0){box(2.6,.12,1.3,wood,0,.9,0,g);[[-1.15,-.5],[1.15,-.5],[-1.15,.5],[1.15,.5]].forEach(([x,z])=>cyl(.05,.05,.9,wood,x,.45,z,g,6));
    box(.6,.45,.5,mat(0xbb8a55),-.7,1.18,0,g);box(.45,.32,.4,mat(0xc79a62),.4,1.12,.1,g);const tarp=box(1.2,.06,1,mat(0x4a6f8f),1.6,.05,.8,g);tarp.rotation.y=.4;
    const sg=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.45),new THREE.MeshBasicMaterial({map:canvasTex(128,52,(x,w,h)=>{x.fillStyle='#e9dcc0';x.fillRect(0,0,w,h);x.fillStyle='#4b3420';x.font='26px '+DISP;x.textAlign='center';x.fillText('YARD SALE',w/2,34);})}));sg.position.set(-.3,.55,.67);g.add(sg);}
  if(level>=1){const wd=level===1?3.6:5.2,dp=level===1?2.3:3.4,ht=level===1?2.5:3.7;
    [[-wd/2,-dp/2],[wd/2,-dp/2],[-wd/2,dp/2],[wd/2,dp/2]].forEach(([x,z])=>box(.18,ht,.18,wood,x,ht/2,z,g));
    const aw=new THREE.Mesh(new THREE.BoxGeometry(wd+.6,.12,dp+.8),mat(0xffffff,{map:stripe}));aw.position.y=ht;aw.rotation.x=-.12;aw.castShadow=true;g.add(aw);
    box(wd-.3,.85,.8,wood,0,.43,dp/2-.4,g);box(wd-.1,.1,.95,cloth,0,.88,dp/2-.4,g);
    const goods=[0xd8b066,0x5e8fbf,0xc5523e,0x8bbf6a,0xe6c06a];for(let i=0;i<(level===1?5:9);i++)box(.32+Math.random()*.3,.3+Math.random()*.35,.3,mat(goods[i%5]),-wd/2+.6+i*(wd-1)/(level===1?4:8),1.1,dp/2-.45,g);
    if(level===2){box(wd,.12,dp,wood,0,ht+.55,0,g);const neon=new THREE.Mesh(new THREE.BoxGeometry(3.6,.9,.12),new THREE.MeshStandardMaterial({map:canvasTex(512,128,(x,w,h)=>{x.fillStyle='#3a2210';x.fillRect(0,0,w,h);x.fillStyle='#ffd36b';x.shadowColor='#ff8f3c';x.shadowBlur=18;x.font='60px '+DISP;x.textAlign='center';x.fillText('PIRATE FLEA',w/2,84);}),emissive:0xffffff,emissiveMap:null,emissiveIntensity:.35}));
      neon.position.set(0,ht+1.25,dp/2);g.add(neon);const bulb=new THREE.MeshStandardMaterial({color:0xfff1b8,emissive:0xffc95c,emissiveIntensity:2});for(let i=0;i<9;i++)sph(.07,bulb,-wd/2+i*wd/8,ht-.15-Math.sin(i/8*Math.PI)*.25,dp/2+.35,g,8);
      box(1.2,1.6,1,mat(0xd9584a),-wd/2-.9,.8,.3,g);cyl(.34,.34,1,mat(0x3d7fc4),wd/2+.7,.5,.6,g,12);}
    else{const sg=new THREE.Mesh(new THREE.PlaneGeometry(1.6,.5),new THREE.MeshBasicMaterial({map:canvasTex(160,52,(x,w,h)=>{x.fillStyle='#3a2210';x.fillRect(0,0,w,h);x.fillStyle='#ffd27a';x.font='34px '+DISP;x.textAlign='center';x.fillText('FLEA',w/2,37);})}));sg.position.set(0,ht-.45,dp/2+.42);g.add(sg);}}
  return g;}
function setFleaStage(level,instant){const old=flea.children[0],ng=fleaStage(level);flea.add(ng);fleaLevel=level;
  if(instant){if(old)drop(flea,old);return Promise.resolve();}
  ng.scale.setScalar(.01);const wp=flea.getWorldPosition(new THREE.Vector3());dust(wp,26,1.8);
  return tween(380,t=>{if(old)old.scale.setScalar(1-ease(t));}).then(()=>{if(old)drop(flea,old);coinBurst(wp.clone().add(new THREE.Vector3(0,2.5,0)),24);
    return tween(720,t=>{ng.scale.setScalar(Math.max(.01,back(t)));});});}
export function upgradeFlea(level){const p=flea.getWorldPosition(new THREE.Vector3());p.y+=1.4;const port=innerWidth<innerHeight;focus(p,{dist:port?15:11,h:port?8:6.5});return setFleaStage(level,false);}
export function fleaPos(){return flea.getWorldPosition(new THREE.Vector3());}

function buildPirate(){const g=new THREE.Group(),coat=mat(0xb5471f,{roughness:.6}),coatTrim=mat(COL.brass,{metalness:.6,roughness:.3}),skin=mat(COL.skin),boot=mat(0x2a1e18),hat=mat(0x1e1a1b,{roughness:.55});
  const body=new THREE.Group();g.add(body);g.userData.body=body;
  box(.22,.35,.32,boot,-.14,.18,.05,body);box(.22,.35,.32,boot,.14,.18,.05,body);cyl(.1,.1,.35,mat(0x3e3a4a),-.14,.5,0,body,8);cyl(.1,.1,.35,mat(0x3e3a4a),.14,.5,0,body,8);
  cyl(.3,.44,.95,coat,0,1.05,0,body,16);box(.6,.08,.42,mat(0x3a2418),0,.9,0,body);box(.14,.1,.06,coatTrim,0,.9,.22,body);
  const lapel=box(.1,.6,.04,mat(0x0f3c3d),-.08,1.18,.29,body);lapel.rotation.z=.15;const l2=box(.1,.6,.04,mat(0x0f3c3d),.08,1.18,.29,body);l2.rotation.z=-.15;
  [-1,1].forEach(s=>{const a=cyl(.09,.11,.62,coat,s*.38,1.15,0,body,10);a.rotation.z=s*.35;sph(.1,skin,s*.5,.86,.02,body,10);});
  sph(.27,skin,0,1.78,0,body,18);const beard=sph(.24,mat(COL.beard),0,1.64,.1,body,14);beard.scale.set(1,.85,.75);sph(.05,mat(0x6b3c2a),0,1.78,.27,body,8);
  [-.09,.09].forEach(x=>sph(.035,mat(0x111111),x,1.86,.24,body,8));const band=cyl(.285,.285,.1,mat(COL.red),0,1.95,0,body,16);band.rotation.x=.08;
  const brim=cyl(.56,.56,.05,hat,0,2.04,0,body,20);brim.scale.set(1,1,.78);const crown=cyl(.3,.34,.32,hat,0,2.2,0,body,16);
  box(.22,.04,.02,coatTrim,0,2.06,.44,body).visible=true;const skull=sph(.06,mat(COL.white),0,2.22,.33,body,8);skull.scale.set(1,1,.4);
  const feather=box(.05,.5,.03,mat(0xd9a441),.25,2.4,-.1,body);feather.rotation.z=-.6;
  const sh=new THREE.Mesh(new THREE.CircleGeometry(.5,24),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.25,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.06;g.add(sh);
  g.scale.setScalar(1.15);g.position.copy(curve.getPointAt(0));return g;}
function buildEarl(){const g=new THREE.Group(),suit=mat(COL.purple,{roughness:.5}),skin=mat(0xe2a682);
  cyl(.34,.48,1,suit,0,.85,0,g,14);sph(.4,suit,0,1.05,.12,g,14).scale.set(1,.9,.9);sph(.25,skin,0,1.7,0,g,14);
  const st=box(.34,.06,.04,mat(0x4a2f22),0,1.6,.23,g);st.scale.x=1.3;const brim=cyl(.6,.6,.05,mat(0xe9d7ad),0,1.9,0,g,18);brim.scale.set(1,1,.7);cyl(.26,.32,.34,mat(0xe9d7ad),0,2.08,0,g,14);
  box(.15,.2,.4,mat(0x24170f),-.15,.12,.05,g);box(.15,.2,.4,mat(0x24170f),.15,.12,.05,g);box(.3,.5,.05,mat(0xffffff),0,1.25,.36,g);box(.08,.36,.06,mat(0xd9a441),0,1.25,.4,g);
  const p=curve.getPointAt(8/16),t=curve.getTangentAt(8/16),n=new THREE.Vector3(-t.z,0,t.x).normalize();g.position.copy(p).addScaledVector(n,2.2);g.lookAt(p);g.scale.setScalar(1.2);return g;}
function buildTruck(){const g=new THREE.Group(),rust=mat(0xb35f36,{map:noiseTex('#b35f36',['#7d3c22','#d28456','#5a3b2c'],600),roughness:.75,metalness:.2}),dark=mat(0x2a2523),tire=mat(0x1b1918),chrome=mat(0xcfc6b6,{metalness:.8,roughness:.25});
  box(3.1,.5,1.5,rust,0,.75,0,g);box(1.3,.9,1.42,rust,.75,1.4,0,g);box(1.1,.5,1.46,mat(0x9bc6c4,{roughness:.1,metalness:.3}),.82,1.5,0,g);box(1.6,.5,.08,rust,-.7,1.2,.71,g);box(1.6,.5,.08,rust,-.7,1.2,-.71,g);box(.08,.5,1.5,rust,-1.5,1.2,0,g);
  [[1.05,.75],[-1,.75],[1.05,-.75],[-1,-.75]].forEach(([x,z])=>{const w=cyl(.36,.36,.25,tire,x,.36,z,g,14);w.rotation.x=Math.PI/2;});box(.12,.25,1.55,chrome,1.58,.7,0,g);
  const cargo=new THREE.Group();cargo.position.set(-.7,1.05,0);g.add(cargo);g.userData.cargo=cargo;
  const p=curve.getPointAt(.995),t=curve.getTangentAt(.995),n=new THREE.Vector3(-t.z,0,t.x).normalize();g.position.copy(p).addScaledVector(n,-3);g.rotation.y=Math.atan2(t.x,t.z)-Math.PI/2;return g;}
export function setTruckLoad(n,cap){const c=truck.userData.cargo;if(c.userData.key===n+'/'+cap)return;c.userData.key=n+'/'+cap;while(c.children.length)drop(c,c.children[0]);const cols=[0xc79a62,0xb68350,0xd8b37a,0x5e8fbf,0xc5523e];
  for(let i=0;i<n;i++){const x=(i%3)*.5-.5,z=(Math.floor(i/3)%2)*.6-.3,y=Math.floor(i/6)*.42;box(.42,.38,.48,mat(cols[i%5]),x,y+.19,z,c);} }
function buildDice(){const g=new THREE.Group();const faces=[1,6,2,5,3,4].map(v=>new THREE.MeshStandardMaterial({roughness:.35,map:canvasTex(128,128,(x,w,h)=>{x.fillStyle='#fff6dc';x.fillRect(0,0,w,h);x.strokeStyle='#e9b85a';x.lineWidth=10;x.strokeRect(5,5,w-10,h-10);x.fillStyle='#2a4b45';
    const P={1:[[64,64]],2:[[34,34],[94,94]],3:[[30,30],[64,64],[98,98]],4:[[34,34],[94,34],[34,94],[94,94]],5:[[32,32],[96,32],[64,64],[32,96],[96,96]],6:[[34,28],[94,28],[34,64],[94,64],[34,100],[94,100]]}[v];P.forEach(([a,b])=>{x.beginPath();x.arc(a,b,v===1?15:11,0,TAU);x.fill();});})}));
  const m=new THREE.Mesh(new THREE.BoxGeometry(1.1,1.1,1.1,1,1,1),faces);m.castShadow=true;g.add(m);g.userData.m=m;return g;}
// the roll: a real rigid-body throw (dice.js). The number is whatever face lands on top.
export async function rollDice(rand=Math.random){const p=pirate.position,port=W<H;
  const from=new THREE.Vector3(p.x-2.3,3.4,p.z+1.1),to=new THREE.Vector3(p.x+.7+(rand()-.5)*.8,0,p.z+(port?2.3:2.1));
  const v=await DICE.throwDie(from,to,rand);const m=dice.userData.m;coinBurst(m.position.clone().add(new THREE.Vector3(0,.6,0)),10,0xfff3c1);
  await tween(650,()=>{});const s0=m.scale.x;await tween(220,t=>{m.scale.setScalar(s0*(1-t*.9));});m.visible=false;m.scale.setScalar(1);return v;}
export function diceInfo(){return {...DICE.stats,busy:DICE.diceBusy()};}

// pirate travel: hop one space at a time
export function movePirate(from,steps,onStep){let i=0;const n=spaces.length;
  const hop=()=>{if(i>=steps)return Promise.resolve();const a=from+i,b=a+1;i++;const pa=curve.getPointAt((a%n)/n),pb=curve.getPointAt((b%n)/n);
    const dir=pb.clone().sub(pa);pirate.rotation.y=Math.atan2(dir.x,dir.z);
    return tween(230,t=>{const e=ease(t);pirate.position.lerpVectors(pa,pb,e);pirate.position.y=Math.sin(t*Math.PI)*.7;const b=pirate.userData.body;b.scale.set(1+Math.sin(t*Math.PI)*-.08,1+Math.sin(t*Math.PI)*.12,1);})
      .then(()=>{dust(pb,6,.6);pirate.userData.body.scale.set(1.08,.9,1);if(onStep)onStep(b%n);return tween(60,t=>{pirate.userData.body.scale.set(1.08-.08*t,.9+.1*t,1);});}).then(hop);};
  camState.mode='follow';playAnim(pirate,'walk',.1);return hop().then(()=>playAnim(pirate,'idle'));}
export function placePirate(i){pirate.position.copy(spacePos(i));}

// ---------- the locker interior (empties as you match) ----------
const LP=new THREE.Vector3(60,0,60);let lockerProps=[],lockerList=[],lockerTreasure=[],lockerQueue=0,lockerDraining=false,lockerRemoved=0,lockerDoor,lockerBeam;
function propMesh(kind,c){const g=new THREE.Group(),cb=mat(c,{map:noiseTex('#'+c.toString(16).padStart(6,'0'),['#5f3e22','#e4c08b'],120,64)});
  if(kind==='box'){box(.95,.75,.8,cb,0,.38,0,g);box(.98,.06,.12,mat(0xd9c49b),0,.76,0,g);}
  else if(kind==='crate'){box(.9,.9,.9,mat(0x9b6435),0,.45,0,g);[-.3,0,.3].forEach(y=>box(.94,.08,.94,mat(0x7a4b28),0,.45+y,0,g));}
  else if(kind==='tote'){box(.9,.6,.65,mat(c,{roughness:.4}),0,.3,0,g);box(.95,.08,.7,mat(0x26404a,{roughness:.4}),0,.63,0,g);}
  else if(kind==='lamp'){cyl(.25,.34,.08,mat(0x4a3b30),0,.04,0,g,10);cyl(.04,.04,1.1,mat(0xb8913f,{metalness:.6}),0,.6,0,g,6);cyl(.2,.38,.4,mat(0xe9d3a2),0,1.2,0,g,12);}
  else if(kind==='chair'){box(.7,.08,.7,mat(0x8c5a34),0,.5,0,g);box(.7,.7,.08,mat(0x8c5a34),0,.9,-.31,g);[[-.3,-.3],[.3,-.3],[-.3,.3],[.3,.3]].forEach(([x,z])=>box(.07,.5,.07,mat(0x6a4126),x,.25,z,g));}
  else if(kind==='tv'){box(.9,.7,.6,mat(0x3a3330),0,.35,0,g);box(.7,.5,.02,mat(0x2c4f57,{roughness:.15,metalness:.3}),0,.38,.31,g);}
  else if(kind==='rug'){const r=cyl(.22,.22,1.6,mat(0xa6493c),0,.22,0,g,12);r.rotation.z=Math.PI/2;}
  else if(kind==='bike'){[-.45,.45].forEach(x=>{const w=new THREE.Mesh(new THREE.TorusGeometry(.32,.04,6,16),mat(0x262626));w.position.set(x,.34,0);g.add(w);});box(.9,.05,.05,mat(0xc0392b),0,.55,0,g);box(.05,.4,.05,mat(0xc0392b),.2,.7,0,g);}
  return g;}
function buildLocker(){locker=new THREE.Group();locker.position.copy(LP);scene.add(locker);
  const wallT=canvasTex(256,256,(x,w,h)=>{x.fillStyle='#e0bc86';x.fillRect(0,0,w,h);for(let i=0;i<w;i+=16){x.fillStyle='#c79a5e';x.fillRect(i,0,6,h);x.fillStyle='#f0d3a2';x.fillRect(i+6,0,2,h);}x.globalAlpha=.15;x.fillStyle='#5b3b23';for(let i=0;i<400;i++)x.fillRect(Math.random()*w,Math.random()*h,3,3);});
  wallT.wrapS=wallT.wrapT=THREE.RepeatWrapping;wallT.repeat.set(2,1);const wm=new THREE.MeshStandardMaterial({map:wallT,roughness:.7,metalness:.25,side:THREE.DoubleSide});
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(6,6),mat(0xb59a78,{map:noiseTex('#b59a78',['#8f7658','#cdb391'],700)}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;locker.add(floor);
  const back=new THREE.Mesh(new THREE.PlaneGeometry(6,4),wm);back.position.set(0,2,-3);locker.add(back);
  [-3,3].forEach(x=>{const s=new THREE.Mesh(new THREE.PlaneGeometry(6,4),wm);s.position.set(x,2,0);s.rotation.y=Math.PI/2;locker.add(s);});
  const ceil=new THREE.Mesh(new THREE.PlaneGeometry(6,6),mat(0xc9ab7e));ceil.rotation.x=Math.PI/2;ceil.position.y=4;ceil.visible=false;locker.add(ceil);
  const frame=mat(0xe9792f,{metalness:.3,roughness:.5});box(6.4,.4,.3,frame,0,4,3,locker);box(.3,4,.3,frame,-3.1,2,3,locker);box(.3,4,.3,frame,3.1,2,3,locker);
  const dt=canvasTex(128,128,(c,w,h)=>{c.fillStyle='#e97a32';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=9){c.fillStyle='#c35f24';c.fillRect(0,y,w,2);c.fillStyle='#ff9d55';c.fillRect(0,y+2,w,1);}});
  lockerDoor=new THREE.Mesh(new THREE.PlaneGeometry(6,4),mat(0xffffff,{map:dt,metalness:.2,roughness:.5,side:THREE.DoubleSide}));lockerDoor.position.set(0,2,3.05);locker.add(lockerDoor);
  const bulbL=new THREE.PointLight(0xffc27a,30,13,1.6);bulbL.position.set(0,3.6,0);locker.add(bulbL);sph(.12,new THREE.MeshStandardMaterial({color:0xfff2c0,emissive:0xffd27a,emissiveIntensity:3}),0,3.75,0,locker,10);
  lockerBeam=new THREE.Mesh(new THREE.ConeGeometry(2.2,4,24,1,true),new THREE.MeshBasicMaterial({color:0xffe6b0,transparent:true,opacity:.08,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));lockerBeam.position.set(0,1.9,0);locker.add(lockerBeam);
}
export function fillLocker(seed=1,nTreasure=0){lockerList.forEach(o=>{if(o.m.parent)drop(o.m.parent,o.m);});lockerTreasure.forEach(t=>{if(t.g.parent)drop(t.g.parent,t.g);if(t.glow.parent)t.glow.parent.remove(t.glow);});lockerProps=[];lockerList=[];lockerTreasure=[];lockerRemoved=0;lockerQueue=0;let s=seed>>>0||1;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
  const kinds=['box','box','crate','tote','box','lamp','chair','tv','rug','bike','box','tote'],cols=[0xc79a62,0xb68350,0xd8b37a,0x5e8fbf,0x7fae6a,0xc5523e];
  const out=[];for(let row=0;row<5;row++){const z=-2.3+row*.95;for(let col=0;col<6;col++){const x=-2.35+col*.94+(r()-.5)*.16;const stack=row===4?1:1+Math.floor(r()*2.4);
    let y=0;for(let k=0;k<stack;k++){const kind=k>0?(r()<.6?'box':'tote'):kinds[Math.floor(r()*kinds.length)];const P=lockerProp(kind,cols[Math.floor(r()*cols.length)]),m=P.m;m.position.set(x,y,z+(r()-.5)*.2);m.rotation.y=(r()-.5)*.5;locker.add(m);out.push({m,x,z,k,y,gone:false});y+=P.h;if(y>2.2)break;}}}
  // the pile comes apart from the front, tops of stacks first, one piece at a time
  lockerList=out.sort((a,b)=>(b.z-a.z)||(b.k-a.k));lockerProps=lockerList.map(o=>o.m);lockerDoor.position.y=2;
  // hidden treasure: a glowing gold chest tucked behind the back row. It leaks light through the pile and shows only when the pieces in front are gone.
  for(let i=0;i<nTreasure;i++){const x=nTreasure===1?.3:-1.7+i*(3.4/(nTreasure-1));const g=new THREE.Group();const gold=mat(0xffc93a,{metalness:.7,roughness:.3,emissive:0x8a5a00,emissiveIntensity:.7});
    box(.8,.46,.55,mat(0x7a4a22),0,.23,0,g);box(.84,.1,.58,gold,0,.5,0,g);box(.1,.5,.58,gold,-.28,.25,0,g);box(.1,.5,.58,gold,.28,.25,0,g);sph(.07,gold,0,.36,.3,g,8);g.position.set(x,0,-2.7);locker.add(g);
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xffd36b,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false}));glow.scale.set(2.6,2.6,1);glow.position.set(x,1.1,-2.4);glow.renderOrder=20;locker.add(glow);
    const T={g,glow,x,z:-2.7,done:false};lockerTreasure.push(T);tween(120000,()=>{if(T.done)return;glow.material.opacity=.32+.22*Math.sin(performance.now()/230+i*2);});}
  return lockerProps.length;}
let glowT=null;function glowTex(){if(glowT)return glowT;glowT=canvasTex(64,64,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,240,170,1)');g.addColorStop(.35,'rgba(255,200,70,.55)');g.addColorStop(1,'rgba(255,180,40,0)');c.fillStyle=g;c.fillRect(0,0,w,h);});return glowT;}
export function enterLocker(){camState.mode='locker';const portrait=W<H;camState.tPos.copy(LP).add(new THREE.Vector3(0,portrait?6:3.4,portrait?11.5:8.4));camState.tLook.copy(LP).add(new THREE.Vector3(0,portrait?(H<760?-5.2:-3.2):1.2,-.8));camState.k=4.5;
  return tween(700,()=>{}).then(()=>tween(900,t=>{lockerDoor.position.y=2+ease(t)*9;})).then(()=>dust(LP.clone().add(new THREE.Vector3(0,1,2.5)),24,2.5));}
export function lockerLeft(){return lockerList.filter(o=>!o.gone).length+(lockerQueue>0?0:0);}
export function lockerTotal(){return lockerList.length;}
export function lockerState(){return {total:lockerList.length,left:lockerLeft(),queued:lockerQueue,treasures:lockerTreasure.map(t=>t.done)};}
// one-by-one removal: every call queues pieces; they leave the unit ~90ms apart (faster for big combos)
export function unload(n){lockerQueue+=Math.max(0,n|0);if(!lockerDraining)drainLocker();}
export function unloadTo(frac){const total=lockerList.length,goneN=total-lockerLeft(),want=Math.round(Math.min(1,frac)*total);if(want>goneN+lockerQueue)unload(want-goneN-lockerQueue);}
export function unloadAll(){unload(lockerLeft());}
let propHook=null;export function setPropHook(f){propHook=f;}
// the bigger the haul, the faster and louder the pieces leave, one after another
function drainLocker(){lockerDraining=true;const step=()=>{if(lockerQueue<=0){lockerDraining=false;if(propHook)propHook(0,0);return;}const o=lockerList.find(q=>!q.gone);if(!o){lockerQueue=0;lockerDraining=false;return;}const q0=lockerQueue;lockerQueue--;o.gone=true;lockerRemoved++;flyOut(o.m,lockerRemoved,q0>12?340:q0>6?420:560);if(propHook)propHook(lockerRemoved,lockerQueue);setTimeout(step,q0>14?34:q0>8?46:q0>3?70:100);};step();}
export function setLockerProgress(p){unloadTo(p);}
function flyOut(m,i,dur=560){const s=m.position.clone(),side=i%2?1:-1,e=new THREE.Vector3(side*3.2,2.7,6.5);tween(dur,t=>{const k=ease(t);m.position.lerpVectors(s,e,k);m.position.y+=Math.sin(t*Math.PI)*1.4;m.rotation.x=t*2.5*side;m.rotation.z=t*1.2*side;m.scale.setScalar(1-k*.75);})
  .then(()=>{m.visible=false;});if(i%2===0){const wp=locker.localToWorld(s.clone());dust(wp,5,.6);}}
// treasure discovery: pieces in front fly away, the chest rises, spins and flares before the card appears
export function treasureCount(){return lockerTreasure.length;}
let momentHook=null,revealSfx=null;export function setMomentHook(f,sfx){momentHook=f;revealSfx=sfx||null;}
const V3=THREE.Vector3,RCOL={uncommon:0x7bd389,rare:0x4fc3f7,epic:0xc08cff,legendary:0xffcf44};
let raysT=null;function raysTex(){if(raysT)return raysT;raysT=canvasTex(256,256,(c,w,h)=>{c.translate(w/2,h/2);for(let i=0;i<14;i++){c.rotate(Math.PI*2/14);const g=c.createLinearGradient(0,0,w/2,0);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,-4);c.lineTo(w/2,-18);c.lineTo(w/2,18);c.lineTo(0,4);c.fill();}});return raysT;}
// original procedural hero relics, one per rarity tier (no stock models)
function relic(rar){const g=new THREE.Group(),col=RCOL[rar]||0xffcf44;
  const metal=mat(0xdfe6ef,{metalness:.9,roughness:.22,emissive:col,emissiveIntensity:.3}),gold=mat(0xffc93a,{metalness:.85,roughness:.22,emissive:0x9a6400,emissiveIntensity:.7}),gem=mat(col,{metalness:.1,roughness:.08,emissive:col,emissiveIntensity:1});
  const cyl=(r1,r2,h,m,y,seg=20)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg),m);o.position.y=y;o.castShadow=true;g.add(o);return o;};
  if(rar==='rare'){cyl(.24,.3,.12,gold,.06);cyl(.06,.08,.3,gold,.27);cyl(.3,.12,.42,metal,.62);const t=new THREE.Mesh(new THREE.TorusGeometry(.2,.04,8,14,Math.PI),gold);t.position.set(.33,.62,0);t.rotation.z=-Math.PI/2;g.add(t);const t2=t.clone();t2.position.x=-.33;t2.rotation.z=Math.PI/2;g.add(t2);sph(.09,gem,0,.95,0,g,10);}
  else if(rar==='epic'){cyl(.36,.4,.2,gold,.1,24);for(let i=0;i<7;i++){const a=i/7*Math.PI*2,c=new THREE.Mesh(new THREE.ConeGeometry(.1,.34,6),gold);c.position.set(Math.cos(a)*.34,.35,Math.sin(a)*.34);g.add(c);sph(.06,gem,Math.cos(a)*.34,.55,Math.sin(a)*.34,g,8);}sph(.12,gem,0,.12,.4,g,10);}
  else{cyl(.34,.4,.16,gold,.08,24);cyl(.1,.16,.4,gold,.36);sph(.34,gold,0,.84,0,g,20);for(let i=0;i<8;i++){const a=i/8*Math.PI*2,c=new THREE.Mesh(new THREE.ConeGeometry(.07,.38,6),gem);c.position.set(Math.cos(a)*.46,.84,Math.sin(a)*.46);c.rotation.z=-Math.cos(a)*1.3;c.rotation.x=Math.sin(a)*1.3;g.add(c);}
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.62,.025,8,40),gem);ring.position.y=.84;ring.rotation.x=Math.PI/2.4;g.add(ring);g.userData.ring=ring;sph(.12,gem,0,.84,.3,g,10);}
  return g;}
// treasure discovery. Common finds pop; rare, epic and legendary get a staged cinematic with camera, light, sound and slow motion.
export async function revealTreasure(rar='common'){const T=lockerTreasure.find(t=>!t.done);if(!T)return;T.done=true;
  const tier=rar==='legendary'?4:rar==='epic'?3:rar==='rare'?2:1,col=RCOL[rar]||0xffd24a,wait=ms=>tween(ms,()=>{});
  const wp=locker.localToWorld(new V3(T.x,1.1,T.z)),base={pos:camState.tPos.clone(),look:camState.tLook.clone(),k:camState.k};
  T.glow.material.color.setHex(col);
  const knock=()=>{let n=0;const kmax=[0,3,4,6,8][tier];lockerList.forEach(o=>{if(!o.gone&&n<kmax&&Math.abs(o.x-T.x)<(.7+tier*.2)&&o.z>T.z&&o.z<T.z+1.4+tier*.2){o.gone=true;lockerRemoved++;setTimeout(()=>flyOut(o.m,lockerRemoved,420),n*(tier>=3?110:90));n++;}});};
  if(tier===1){knock();coinBurst(wp,22,col);dust(wp,8,1.2);const y0=T.g.position.y;tween(900,t=>{const k=ease(t);T.g.position.y=y0+k*1.6;T.g.position.z=-2.7+k*3.2;T.g.rotation.y=k*Math.PI*2;T.g.scale.setScalar(1+k*.8);T.glow.position.set(T.x,1.1+k*1.6,-2.4+k*3.2);T.glow.scale.setScalar(2.6+k*3.5);T.glow.material.opacity=.9*(1-k*.4);}).then(()=>{T.g.visible=false;T.glow.visible=false;});await wait(560);return;}
  if(momentHook)momentHook(tier,true);
  const look=wp.clone().add(new V3(0,.5,0));
  if(tier===4){camState.tPos.copy(base.pos).add(new V3(0,.6,4.5));camState.tLook.copy(wp);camState.k=2.2;setTimeScale(.55);await wait(650);if(revealSfx)revealSfx('silence');await wait(520);}
  camState.tPos.copy(base.pos).lerp(wp.clone().add(new V3(0,tier===4?2:2.4,5.4)),[0,0,.25,.42,.55][tier]);camState.tLook.copy(look);camState.k=tier>=3?2.8:3.6;
  await wait(tier>=3?520:300);
  // light shaft (additive cone) and rays
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.5,1.5+tier*.2,5,24,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));shaft.position.set(T.x,2.8,T.z+.2);locker.add(shaft);
  let rays=null;if(tier>=3){rays=new THREE.Sprite(new THREE.SpriteMaterial({map:raysTex(),color:col,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false}));rays.scale.set(tier===4?11:8,tier===4?11:8,1);rays.position.set(T.x,1.9,T.z+1.4);rays.renderOrder=25;locker.add(rays);}
  knock();if(revealSfx)revealSfx(tier===4?'boom':'burst');
  if(tier>=3){setTimeScale(tier===4?.4:.5);setTimeout(()=>setTimeScale(1),tier===4?1900:1300);}
  const lid=T.g.children[1],ly=lid.position.y,lz=lid.position.z,rl=relic(rar);rl.position.set(T.x,.6,T.z+.2);rl.scale.setScalar(.01);locker.add(rl);
  coinBurst(wp,[0,22,34,48,90][tier],col);dust(wp,tier*6,1.6);if(tier>=3)camShake(tier===4?.5:.28);
  const y0=T.g.position.y;
  tween(1100,t=>{const k=ease(t);T.g.position.y=y0+k*.9;T.g.position.z=-2.7+k*2;lid.rotation.x=-k*1.15;lid.position.y=ly+k*.28;lid.position.z=lz-k*.3;T.glow.position.set(T.x,1.1+k*1.2,-2.4+k*2);T.glow.scale.setScalar(2.6+k*(1.2+tier*.5));T.glow.material.opacity=.45;shaft.material.opacity=.2*k*(tier>=3?1.1:.8);if(rays){rays.material.opacity=.3*k;rays.material.rotation=t*2.5;}});
  await wait(420);
  tween(1500,t=>{const k=ease(t);rl.scale.setScalar(.01+k*(1+tier*.18));rl.position.set(T.x,.7+k*(1.5+tier*.15),T.z+.2+k*2);rl.rotation.y=t*Math.PI*(2+tier);if(rl.userData.ring)rl.userData.ring.rotation.z=t*9;if(rays)rays.material.rotation=1+t*3;});
  await wait(tier===2?900:tier===3?1500:2000);
  // let the card come in, then tidy the scene up
  const done=()=>{[T.g,T.glow,shaft,rl].forEach(o=>o.visible=false);if(rays)rays.visible=false;};
  camState.tPos.copy(base.pos);camState.tLook.copy(base.look);camState.k=base.k;
  tween(500,t=>{shaft.material.opacity=Math.max(0,.2*(1-t));if(rays)rays.material.opacity=.3*(1-t);}).then(done);
  if(momentHook)setTimeout(()=>momentHook(tier,false),700);}
export function lockerDone(){const wp=LP.clone().add(new THREE.Vector3(0,1.4,-1));coinBurst(wp,34);unloadAll();lockerTreasure.forEach(t=>{if(!t.done){t.done=true;t.g.visible=false;t.glow.visible=false;}});}
export function exitLocker(){return tween(500,t=>{lockerDoor.position.y=11-ease(t)*9;});}

// ---------- particles ----------
const coinGeo=new THREE.CylinderGeometry(.13,.13,.04,12),coinMat=new THREE.MeshStandardMaterial({color:0xffcc4d,metalness:.85,roughness:.25,emissive:0x5a3c00});
const dustMat=new THREE.MeshBasicMaterial({color:0xe7cfa2,transparent:true,opacity:.6,depthWrite:false}),dustGeo=new THREE.SphereGeometry(.18,6,5);
export function coinBurst(at,n=20,col){for(let i=0;i<n;i++){const m=new THREE.Mesh(coinGeo,col?new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.4}):coinMat);m.position.copy(at);scene.add(m);
  parts.push({m,v:new THREE.Vector3((Math.random()-.5)*6,4+Math.random()*5,(Math.random()-.5)*6),r:new THREE.Vector3(Math.random()*9,Math.random()*9,0),life:1.2+Math.random()*.4,g:12});}}
export function dust(at,n=10,spread=1){for(let i=0;i<n;i++){const m=new THREE.Mesh(dustGeo,dustMat.clone());m.position.copy(at).add(new THREE.Vector3((Math.random()-.5)*spread,.2,(Math.random()-.5)*spread));scene.add(m);
  parts.push({m,v:new THREE.Vector3((Math.random()-.5)*1.5,.8+Math.random(),(Math.random()-.5)*1.5),life:.9,g:.5,dust:true});}}
export function pirateBurst(){coinBurst(pirate.position.clone().add(new THREE.Vector3(0,2,0)),18);}
export function cheer(){const b=pirate.userData.body;return tween(500,t=>{b.position.y=Math.sin(t*Math.PI*2)*.25*(1-t);b.rotation.y=t*TAU;}).then(()=>{b.rotation.y=0;b.position.y=0;});}

// ---------- camera ----------
export function focus(p,o={}){camState.mode='point';const d=o.dist||10,h=o.h||7.5;camState.tLook.copy(p).add(new THREE.Vector3(0,.6,0));camState.tPos.copy(p).add(new THREE.Vector3(0,h,d));camState.k=o.k||3;}
export function snapCam(){camState.pos.copy(camState.tPos);camState.look.copy(camState.tLook);}
export function followPirate(){camState.mode='follow';camState.k=3;}
export function overview(){camState.mode='overview';camState.tPos.set(0,W<H?36:26,W<H?27:24);camState.tLook.set(0,0,0);camState.k=1.6;}
export function earlFocus(){focus(earl.position,{dist:6.5,h:3.8});}
export function worldToScreen(v){const p=v.clone().project(camera);return {x:(p.x+1)/2*W,y:(1-p.y)/2*H};}
export function pirateScreen(){return worldToScreen(pirate.position.clone().add(new THREE.Vector3(0,2.6,0)));}
function updateCam(dt){if(camState.mode==='follow'){const p=pirate.position,portrait=W<H;camState.tLook.set(p.x,0,p.z+(portrait?.7:0));camState.tPos.set(p.x,portrait?13.5:10,p.z+(portrait?13.5:12));}
  const k=1-Math.exp(-camState.k*dt);camState.pos.lerp(camState.tPos,k);camState.look.lerp(camState.tLook,k);camera.position.copy(camState.pos);if(shakeAmp>.002){camera.position.x+=(Math.random()-.5)*shakeAmp;camera.position.y+=(Math.random()-.5)*shakeAmp;shakeAmp*=.9;}camera.lookAt(camState.look);}

function loop(){const now=performance.now(),dtMs=now-perf.last;perf.last=now;perf.frames[perf.fi]=dtMs;perf.fi=(perf.fi+1)%perf.frames.length;perf.n++;const dt0=Math.min(.05,dtMs/1000),dt=dt0*tscale,time=clock.getElapsedTime();vt+=dtMs*tscale;DICE.stepDice(dt0);for(const mx of mixers)mx.update(dt);
  for(let i=anims.length-1;i>=0;i--){const a=anims[i],t=Math.min(1,(vt-a.t0)/a.dur);a.fn(t);if(t>=1){anims.splice(i,1);a.res();}}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt;p.v.y-=p.g*dt;p.m.position.addScaledVector(p.v,dt);if(p.r){p.m.rotation.x+=p.r.x*dt;p.m.rotation.y+=p.r.y*dt;}
    if(p.dust){p.m.scale.multiplyScalar(1+dt*1.4);p.m.material.opacity=Math.max(0,p.life*.6);}if(p.m.position.y<.05&&!p.dust){p.m.position.y=.05;p.v.multiplyScalar(.4);}
    if(p.life<=0){scene.remove(p.m);if(p.dust)p.m.material.dispose();parts.splice(i,1);}}
  spaces.forEach((s,i)=>{s.glow.material.opacity=s.hl?.55+.35*Math.sin(time*6):Math.max(0,s.glow.material.opacity-dt*2);});
  if(!anims.length||camState.mode!=='follow'){const b=pirate.userData.body;if(Math.abs(b.scale.y-1)<.01)b.position.y=Math.sin(time*3)*.03;}
  earl.rotation.z=Math.sin(time*1.7)*.03;lockerBeam.material.opacity=.06+.03*Math.sin(time*2);
  updateCam(dt);if(onFrame)onFrame(dt);if(renderer.shadowMap.enabled&&(perf.n%3===0||anims.length||DICE.diceBusy()))renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera);perf.cpu[(perf.fi+599)%600]=performance.now()-now;}
export function info(){return {calls:renderer.info.render.calls,tris:renderer.info.render.triangles,geos:renderer.info.memory.geometries,tex:renderer.info.memory.textures,quality};}

// ---------- CC0 visual lift (Kenney kits, see ASSETS-LICENSES.md) ----------
// Procedural art stays as the fallback, so a failed download never breaks the board.
const TRUCKS=[{f:'truck',name:'Rusty pickup',cargo:[-.95,.66,0],tint:0xc9774a},{f:'truck-flat',name:'Flatbed hauler',cargo:[-.75,.66,0],tint:0xf0b070},{f:'delivery',name:'Box truck',cargo:[-2.75,.02,0]}];
let truckLv=0,truckHolder=null;const truckTpl=[];const furnTpl={};export const modelState={pirate:false,earl:false,trucks:0,furniture:0,buildings:0};
function playAnim(who,name,fade=.18){const A=who.userData.A;if(!A||!A[name])return;const cur=who.userData.cur;if(cur===A[name])return;A[name].reset().fadeIn(fade).play();if(cur)cur.fadeOut(fade);who.userData.cur=A[name];}
export function pirateAnim(n){playAnim(pirate,n);}
function hatMesh(kind){const g=new THREE.Group(),hm=mat(kind==='pirate'?0x1c1718:0xe9d7ad,{roughness:.55}),trim=mat(COL.brass,{metalness:.6,roughness:.3});
  if(kind==='pirate'){const brim=cyl(.5,.52,.05,hm,0,0,0,g,24);brim.scale.set(1,1,.82);cyl(.27,.32,.3,hm,0,.17,0,g,18);
    [-1,1].forEach(sd=>{const w=box(.5,.22,.05,hm,sd*.26,.12,-.08,g);w.rotation.y=sd*.9;w.rotation.x=-.3;});const f=box(.62,.2,.05,hm,0,.12,.4,g);f.rotation.x=-.35;
    box(.64,.035,.06,trim,0,.04,.42,g);const sk=sph(.07,mat(COL.white),0,.15,.44,g,10);sk.scale.set(1,1,.4);const fe=box(.05,.55,.03,mat(0xe0674a),.28,.38,-.12,g);fe.rotation.z=-.55;}
  else{const brim=cyl(.56,.56,.04,hm,0,0,0,g,22);brim.scale.set(1.15,1,.85);cyl(.26,.31,.3,hm,0,.16,0,g,16);cyl(.315,.315,.06,mat(0x4a2f22),0,.05,0,g,16);}
  return g;}
// attach a hat to the model's head bone; offset is in world units, converted to bone space
function putHat(model,hat,lift){model.updateMatrixWorld(true);const head=model.getObjectByName('head')||model;const ws=new THREE.Vector3();head.getWorldScale(ws);
  hat.scale.setScalar(1/ws.x);const box3=new THREE.Box3().setFromObject(model);const top=new THREE.Vector3(0,box3.max.y,0);
  const hp=new THREE.Vector3();head.getWorldPosition(hp);hat.position.set(0,(box3.max.y-hp.y-lift)/ws.y,0);head.add(hat);}
function skinIn(group,r,scale,hide){if(hide)hide.children.forEach(c=>c.visible=false);const o=r.obj;o.scale.setScalar(scale);(hide||group).add(o);
  const mx=new THREE.AnimationMixer(o);mixers.push(mx);const A={};r.anims.forEach(a=>A[a.name]=mx.clipAction(a));group.userData.A=A;group.userData.model=o;return o;}
async function loadModels(){
  MOD.inst(KN+'chars/character-raider.glb',{skinned:true}).then(r=>{if(!r)return;const o=skinIn(pirate,r,2.15,pirate.userData.body);putHat(o,hatMesh('pirate'),.14);playAnim(pirate,'idle');modelState.pirate=true;});
  MOD.inst(KN+'chars/character-male-d.glb',{skinned:true,tint:0xc9a0ff}).then(r=>{if(!r)return;const o=skinIn(earl,r,2.0,earl);putHat(o,hatMesh('earl'),.12);playAnim(earl,'idle');modelState.earl=true;});
  Promise.all(TRUCKS.map(t=>MOD.inst(KN+'cars/'+t.f+'.glb',{tint:t.tint}))).then(rs=>{rs.forEach((r,i)=>{if(r){const o=r.obj;o.rotation.y=Math.PI/2;o.scale.setScalar(1.25);truckTpl[i]=MOD.grounded(o);modelState.trucks++;}});setTruckLevel(truckLv,false);});
  const F=['loungeSofa','televisionVintage','lampRoundFloor','chair','bookcaseClosed','dryer','kitchenFridge','pottedPlant','speaker','tableCoffee','bench','cardboardBoxClosed','cardboardBoxOpen'];
  const FT={loungeSofa:0x4fa39b,televisionVintage:0xb07a4a,lampRoundFloor:0xe8c46a,chair:0xc08a52,bookcaseClosed:0xa8703e,dryer:0xe9edf0,kitchenFridge:0xd9e6ea,pottedPlant:0xffffff,speaker:0x5a5f66,tableCoffee:0x9a6438,bench:0x8f5f3a,cardboardBoxClosed:0xd6a466,cardboardBoxOpen:0xc99858};
  Promise.all(F.map(f=>MOD.inst(KN+'furniture/'+f+'.glb',{tint:FT[f]}))).then(rs=>{rs.forEach((r,i)=>{if(r){const g=MOD.grounded(r.obj),sz=g.userData.size,k=Math.min(2.6,1.05/Math.max(sz.x,sz.z));r.obj.parent.scale.setScalar(k);g.userData.h=sz.y*k;furnTpl[F[i]]=g;modelState.furniture++;}});});
  MOD.inst(KN+'cars/box.glb').then(r=>{if(r){const g=MOD.grounded(r.obj);g.scale.setScalar(1.25);furnTpl.box=g;g.userData.h=.89;}});
  buildTown();}
export function setTruckLevel(lv,animate=true){truckLv=lv;const tpl=truckTpl[lv];if(!tpl)return Promise.resolve();
  truck.children.forEach(c=>{if(c!==truck.userData.cargo&&c!==truckHolder)c.visible=false;});
  const old=truckHolder,ng=tpl.clone(true);truckHolder=ng;truck.add(ng);const T=TRUCKS[lv];truck.userData.cargo.position.set(...T.cargo);
  const doorN=ng.getObjectByName('door');if(doorN)doorN.rotation.y=-1.9;
  if(!animate){if(old)truck.remove(old);return Promise.resolve();}
  const wp=truck.getWorldPosition(new THREE.Vector3());const port=W<H;focus(wp,{dist:port?12:9,h:port?7:5.5});ng.scale.setScalar(.01);
  return tween(700,()=>{}).then(()=>{dust(wp,26,2.2);return tween(380,t=>{if(old)old.scale.setScalar(1-ease(t));});}).then(()=>{if(old)truck.remove(old);coinBurst(wp.clone().add(new THREE.Vector3(0,2.4,0)),26);
    return tween(760,t=>{ng.scale.setScalar(Math.max(.01,back(t)));ng.position.y=Math.sin(t*Math.PI)*.5;});}).then(()=>tween(700,()=>{}));}
export function truckName(lv){return TRUCKS[lv].name;}
export function truckPos(){return truck.getWorldPosition(new THREE.Vector3());}
function signTex(text,bg,fg){return canvasTex(512,128,(x,w,h)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.strokeStyle=fg;x.lineWidth=8;x.strokeRect(8,8,w-16,h-16);x.fillStyle=fg;x.font='78px '+DISP+'';x.textAlign='center';x.textBaseline='middle';x.fillText(text,w/2,h/2+4);});}
const SKY_T=[0xffd3a0,0xffb99a,0xffe2b0,0xffc08a,0xf6d0a8,0xffa98a,0xffdcae];
function buildTown(){
  // pawn shops sit right behind the two PAWN spaces so the right shop is obvious
  spaces.forEach((sp,i)=>{if(sp.type!=='pawn')return;const u=i/spaces.length,t=curve.getTangentAt(u),n=new THREE.Vector3(-t.z,0,t.x).normalize();
    MOD.inst(KN+'city/building-e.glb',{tint:0xffc88a}).then(r=>{if(!r)return;const g=MOD.grounded(r.obj);g.scale.setScalar(2.6);const out=sp.p.clone().addScaledVector(n,-4.6);if(out.length()<sp.p.length())out.copy(sp.p).addScaledVector(n,4.6);out.addScaledVector(t,i>8?-2.2:0);
      g.position.copy(out);g.lookAt(sp.p.x,0,sp.p.z);scene.add(g);const sg=new THREE.Mesh(new THREE.PlaneGeometry(.9,.22),new THREE.MeshStandardMaterial({map:signTex('PAWN','#3a2210','#ffd36b'),emissive:0x333333}));
      sg.position.set(0,.62,.53);g.add(sg);g.traverse(m=>{if(m.isMesh)m.castShadow=true;});modelState.buildings++;});});
  // a little Sunnyvale skyline past the fence
  const B=['building-a','building-c','building-g','building-k','low-detail-building-a','low-detail-building-d','low-detail-building-g'];
  [[-30,-20,0],[-26,-27,1],[-12,-31,2],[2,-33,3],[16,-31,0],[28,-24,2],[33,-10,1],[-34,-6,3],[34,6,4],[-36,8,5],[-20,-36,6],[22,-38,4],[8,-42,5],[-4,-44,6]].forEach(([x,z,k],i)=>{
    MOD.inst(KN+'city/'+B[k]+'.glb',{tint:SKY_T[i%SKY_T.length]}).then(r=>{if(!r)return;const g=MOD.grounded(r.obj);g.scale.setScalar(k>=4?5:4.2);g.position.set(x,0,z);g.lookAt(0,0,0);scene.add(g);if(renderer)renderer.shadowMap.needsUpdate=true;modelState.buildings++;});});}
export function furnitureFor(kind){const map={box:['cardboardBoxClosed','box','cardboardBoxOpen'],crate:['box'],tote:['cardboardBoxOpen','cardboardBoxClosed'],lamp:['lampRoundFloor','pottedPlant'],chair:['chair','loungeSofa','bench'],tv:['televisionVintage','speaker','dryer'],rug:['tableCoffee','bookcaseClosed'],bike:['kitchenFridge','bookcaseClosed']}[kind]||['box'];
  const got=map.filter(k=>furnTpl[k]);return got.length?furnTpl[got[Math.floor(Math.random()*got.length)]]:null;}
function lockerProp(kind,c){const t=furnitureFor(kind);if(!t)return {m:propMesh(kind,c),h:.78};const m=new THREE.Group();m.add(t.clone(true));return {m,h:t.userData.h||.7};}
