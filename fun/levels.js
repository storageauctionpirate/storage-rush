// Storage Rush /fun/ — locker layouts, obstacles and objectives. Same file feeds the app and the node sim.
// Difficulty ramps in waves: tutorial, easy, new-obstacle, medium, hard, boss. `F(i)` returns the i-th treasure id the app wants hidden here.
export const MASKS={
  full:['#######','#######','#######','#######','#######','#######','#######'],
  shelf:['#######','#######','##...##','##...##','#######','#######','#######'],
  corners:['.#####.','#######','#######','#######','#######','#######','.#####.'],
  cross:['..###..','..###..','#######','#######','#######','..###..','..###..'],
  wings:['#######','#######','#######','...#...','#######','#######','#######'].map(r=>r)};
const rngOf=seed=>{let s=(seed>>>0)||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};};
export const countCells=m=>m.join('').split('').filter(x=>x==='#').length;
function pickCells(rnd,mask,n,used,minRow=0,maxRow=6){const out=[];let guard=0;while(out.length<n&&guard++<400){const r=minRow+Math.floor(rnd()*(maxRow-minRow+1)),c=Math.floor(rnd()*7);if(mask[r][c]!=='#')continue;const k=r*7+c;if(used.has(k))continue;used.add(k);out.push([r,c]);}return out;}
export function reserveFor(pull,cells,dust){return Math.max(10,pull-cells+10+(dust||0)*7);}
// The scripted first six units, then generated ones.
export function levelDef(n,F,o={}){
  const T=[
    {name:'Garage Door',blurb:'Make four in a row for a Hand Truck.',mask:'full',types:5,moves:16,pull:64,dust:[[3,1],[4,5]],finds:2,tape:0,crate:0,web:0,hint:true},
    {name:'Tape Stack',blurb:'Taped boxes open when stuff next to them goes.',mask:'full',types:5,moves:14,pull:70,dust:[[5,3]],finds:1,tape:6,crate:0,web:0},
    {name:'Dusty Shelf',blurb:'Dig up what hides under the dust sheets.',mask:'shelf',types:5,moves:20,pull:52,dust:'rand6',finds:3,tape:2,crate:0,web:0},
    {name:'Padlock Alley',blurb:'Break the padlocked crates. Specials hit hard.',mask:'corners',types:5,moves:14,pull:62,dust:'rand3',finds:1,tape:2,crate:4,unlock:3,web:0},
    {name:'Web Cellar',blurb:'Webbed pieces need two hits. A HOT piece pays triple.',mask:'full',types:5,moves:17,pull:66,dust:'rand5',finds:2,tape:3,crate:0,web:6},
    {name:'Sealed Estate',blurb:'Everything at once. The big one.',mask:'cross',types:6,moves:21,pull:78,dust:'rand8',finds:4,tape:3,crate:3,unlock:3,web:4,boss:true}
  ];
  let t;
  if(n<T.length)t=T[n];
  else{const d=n-T.length,wave=d%3;   // 0 medium, 1 hard, 2 breather
    const names=['Attic Haul','Moving Day','Foreclosure Sale','Estate Unit','Trailer Load','Lost Locker','Unit 9','The Back Room'];
    const masks=['full','shelf','corners','cross','wings'];
    t={name:names[d%names.length],blurb:'A fresh unit. Dig, unlock and unload.',mask:masks[(d*2+1)%masks.length],types:wave===1?6:5,moves:16+wave*2,pull:62+wave*8+Math.min(d,6)*2,dust:'rand'+(4+wave),finds:2+(wave===1?1:0),tape:wave===2?2:3,crate:wave===2?0:2+(wave===1?1:0),unlock:wave===2?0:2,web:wave===1?5:2};}
  const big=!!o.big;let seed=(o.seed||(n*977+13))>>>0;const rnd=rngOf(seed);const mask=MASKS[t.mask];const cells=countCells(mask);
  const used=new Set(),def={name:t.name,blurb:t.blurb,mask,types:t.types,moves:t.moves+(big?4:0),pull:t.pull+(big?14:0),seed,damp:[0,1,3,4].includes(n)?1:3,hint:t.hint?{a:[5,2],b:[4,2]}:null,boss:!!t.boss||big,hot:t.boss||big||n===4?Math.floor(rnd()*t.types):null};
  if(t.hint){def.pre=[[5,0,2],[5,1,2],[5,2,3],[5,3,2],[5,4,4],[4,2,2],[4,1,0],[4,3,1],[3,2,4]];def.pre.forEach(p=>used.add(p[0]*7+p[1]));}
  const nDust=typeof t.dust==='string'?+t.dust.slice(4):t.dust.length;let dustCells=Array.isArray(t.dust)?t.dust.slice():pickCells(rnd,mask,nDust+(big?2:0),used,0,6);
  if(Array.isArray(t.dust)){t.dust.forEach(p=>used.add(p[0]*7+p[1]));}
  let finds=t.finds+(big?1:0),fi=0;
  def.dust=dustCells.map((p,i)=>[p[0],p[1],(i%3===2)?2:1,fi<finds&&(i%2===0||dustCells.length-i<=finds-fi)?F(fi++):null]);
  const crates=pickCells(rnd,mask,(t.crate||0)+(big?2:0),used,1,5);def.crate=crates.map((p,i)=>[p[0],p[1],i===0&&t.crate?F(fi++,'crate'):null]);
  def.tape=pickCells(rnd,mask,t.tape||0,used,1,6).map(p=>[p[0],p[1],null]);
  def.web=pickCells(rnd,mask,t.web||0,new Set(),1,6).filter(p=>!used.has(p[0]*7+p[1])).map(p=>[p[0],p[1]]);
  def.dig=def.dust.filter(d=>d[3]).length;def.unlock=Math.min(def.crate.length,(t.unlock||0)+(big?1:0));
  def.reserve=reserveFor(def.pull,cells-def.crate.length-def.tape.length,def.dust.length+def.crate.length*2);
  return def;}
