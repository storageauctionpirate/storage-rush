// Storage Rush /fun/ — match-3 engine for unloading a storage unit. Pure logic, no DOM. Original storage-themed specials:
//   match 4  -> HAND TRUCK (sp 'truck', clears its row or column)
//   L or T   -> CROWBAR   (sp 'crow',  clears its row AND column)
//   match 5  -> FORKLIFT  (sp 'fork',  swap with any piece: takes every piece of that kind)
// Controlled refill: the unit has a finite "reserve" that slides in from the back as you pull stuff out.
export const R=7,C=7;
const NB=[[1,0],[-1,0],[0,1],[0,-1]];
const key=(r,c)=>r*C+c, rc=k=>[Math.floor(k/C),k%C];
function mkRng(o){return()=>{o.s=(o.s*1664525+1013904223)>>>0;return o.s/4294967296;};}
export const EXTRA_MOVE_CHAIN=4; // a chain this long earns +1 move (max 3 per unit)
// Outside Rush, lucky cascades are damped: after this many chain steps in one move, refills avoid forming new runs. Rush (luck>0) does the opposite.
export const DAMP_AT=1;
export class Locker{
  constructor(def,seed,saved){this.def=def;this.rs={s:(seed>>>0)||1};this.rnd=mkRng(this.rs);this.hole=[];
    const mask=def.mask||['#######','#######','#######','#######','#######','#######','#######'];
    for(let r=0;r<R;r++){this.hole.push([]);for(let c=0;c<C;c++)this.hole[r].push(mask[r][c]==='.');}
    this.types=def.types||5;this.need={pull:def.pull,dig:def.dig||0,unlock:def.unlock||0};
    if(saved){this.load(saved);return;}
    this.luck=0;this.depth=0;this.damp=def.damp!=null?def.damp:DAMP_AT;this.nid=1;this.pending=[];this.armed=[];this.lastSwap=null;this.moves=def.moves;this.startMoves=def.moves;this.reserve=def.reserve;
    this.pulled=0;this.dug=0;this.unlocked=0;this.finds=[];this.salvage=0;this.extra=0;this.stats={maxChain:0,specials:0,combos:0,fired:0,webs:0,shakes:0,crates:0,dust:0};
    this.g=[];this.dust=[];for(let r=0;r<R;r++){this.g.push(new Array(C).fill(null));this.dust.push(new Array(C).fill(null));}
    (def.dust||[]).forEach(([r,c,hp,find])=>{this.dust[r][c]={hp:hp||1,find:find||null,hp0:hp||1};});
    (def.tape||[]).forEach(([r,c,find])=>{this.g[r][c]=this.mk('tape',-1,{hp:1,find:find||null});});
    (def.crate||[]).forEach(([r,c,find])=>{this.g[r][c]=this.mk('crate',-1,{hp:2,find:find||null});});
    (def.pre||[]).forEach(([r,c,t,sp,dir])=>{const x=this.mk('item',t);if(sp){x.sp=sp;x.dir=dir||'h';if(sp==='fork')x.t=-1;}this.g[r][c]=x;});
    for(let r=0;r<R;r++)for(let c=0;c<C;c++){if(this.hole[r][c]||this.g[r][c])continue;let t,n=0;do{t=this.ri(this.types);n++;}while(n<30&&this.makesRun(r,c,t));this.g[r][c]=this.mk('item',t);}
    (def.web||[]).forEach(([r,c])=>{const x=this.g[r][c];if(x&&x.k==='item'&&!x.sp)x.web=1;});
    this.total0=this.countPieces();
    for(let k=0;k<200&&this.findGroups().length;k++){this.findGroups().forEach(g=>g.cells.forEach(kk=>{const [r,c]=rc(kk);const x=this.g[r][c];if(x&&!(def.pre||[]).some(p=>p[0]===r&&p[1]===c))x.t=this.ri(this.types);}));}
    if(!this.hasMove())this.shake();}
  mk(k,t,o){return Object.assign({id:this.nid++,k,t,sp:null,dir:null,web:0,hp:0,find:null},o||{});}
  ri(n){return Math.floor(this.rnd()*n);}
  at(r,c){return r>=0&&r<R&&c>=0&&c<C?this.g[r][c]:null;}
  each(fn){for(let r=0;r<R;r++)for(let c=0;c<C;c++){const t=this.g[r][c];if(t)fn(t,r,c);}}
  countPieces(){let n=0;this.each(t=>n++);return n;}
  save(){return {g:this.g,dust:this.dust,moves:this.moves,startMoves:this.startMoves,reserve:this.reserve,pulled:this.pulled,dug:this.dug,unlocked:this.unlocked,finds:this.finds,salvage:this.salvage,extra:this.extra,stats:this.stats,nid:this.nid,rs:this.rs.s,total0:this.total0};}
  load(o){Object.assign(this,JSON.parse(JSON.stringify(o)));this.pending=[];this.armed=[];this.lastSwap=null;this.rs={s:o.rs};this.rnd=mkRng(this.rs);}
  makesRun(r,c,t){const m=(x)=>x&&x.k==='item'&&x.t===t,a=(rr,cc)=>this.at(rr,cc);
    return (m(a(r,c-1))&&m(a(r,c-2)))||(m(a(r-1,c))&&m(a(r-2,c)))||(m(a(r,c-1))&&m(a(r,c+1)))||(m(a(r-1,c))&&m(a(r+1,c)));}
  matchable(t){return t&&t.k==='item'&&t.t>=0;}
  findGroups(){const runs=[];
    for(let r=0;r<R;r++){let c=0;while(c<C){const t=this.g[r][c];if(!this.matchable(t)){c++;continue;}let e=c+1;while(e<C&&this.matchable(this.g[r][e])&&this.g[r][e].t===t.t)e++;if(e-c>=3){const cells=[];for(let k=c;k<e;k++)cells.push(key(r,k));runs.push({cells,dir:'h',t:t.t});}c=e;}}
    for(let c=0;c<C;c++){let r=0;while(r<R){const t=this.g[r][c];if(!this.matchable(t)){r++;continue;}let e=r+1;while(e<R&&this.matchable(this.g[e][c])&&this.g[e][c].t===t.t)e++;if(e-r>=3){const cells=[];for(let k=r;k<e;k++)cells.push(key(k,c));runs.push({cells,dir:'v',t:t.t});}r=e;}}
    const groups=[];
    runs.forEach(run=>{const hit=groups.filter(g=>g.t===run.t&&run.cells.some(k=>g.cells.has(k)));
      if(!hit.length){groups.push({t:run.t,cells:new Set(run.cells),runs:[run]});return;}
      const g=hit[0];run.cells.forEach(k=>g.cells.add(k));g.runs.push(run);
      for(let i=1;i<hit.length;i++){hit[i].cells.forEach(k=>g.cells.add(k));g.runs.push(...hit[i].runs);groups.splice(groups.indexOf(hit[i]),1);}});
    groups.forEach(g=>{const maxLen=Math.max(...g.runs.map(r=>r.cells.length));const hv=g.runs.some(r=>r.dir==='h')&&g.runs.some(r=>r.dir==='v');
      g.maxLen=maxLen;g.special=maxLen>=5&&!hv?'fork':hv?'crow':maxLen===4?'truck':null;
      const long=g.runs.reduce((a,b)=>b.cells.length>a.cells.length?b:a);g.longDir=long.dir;g.mid=long.cells[Math.floor(long.cells.length/2)];
      if(hv){const h=g.runs.find(r=>r.dir==='h'),v=g.runs.find(r=>r.dir==='v');const x=h.cells.find(k=>v.cells.includes(k));if(x!=null)g.mid=x;}});
    return groups;}
  commonType(){const n=new Array(this.types).fill(0);this.each(t=>{if(this.matchable(t))n[t.t]++;});let b=0;for(let i=1;i<n.length;i++)if(n[i]>n[b])b=i;return b;}
  lineCells(r,c,kind,out){if(kind==='row'||kind==='cross')for(let k=0;k<C;k++)if(!this.hole[r][k])out.add(key(r,k));if(kind==='col'||kind==='cross')for(let k=0;k<R;k++)if(!this.hole[k][c])out.add(key(k,c));}
  area(t,r,c){const a=new Set();
    if(t.sp==='truck')this.lineCells(r,c,t.dir==='h'?'row':'col',a);
    else if(t.sp==='crow')this.lineCells(r,c,'cross',a);
    else if(t.sp==='fork'){const ty=t.target!=null?t.target:this.commonType();this.each((x,rr,cc)=>{if(this.matchable(x)&&x.t===ty)a.add(key(rr,cc));});}
    return a;}
  // ---- one resolution step ----
  step(){
    const groups=this.findGroups();if(!groups.length&&!this.pending.length&&!this.armed.length)return null;this.depth++;
    const clear=new Map(),spawns=[],spawnKeys=new Set(),sw=this.lastSwap;
    groups.forEach(g=>{let kk=null;
      if(g.special){const cand=[];if(sw)[sw.a,sw.b].forEach(p=>{const k=key(p[0],p[1]);if(g.cells.has(k))cand.push(k);});cand.push(g.mid);g.cells.forEach(k=>cand.push(k));
        kk=cand.find(k=>{const [r,c]=rc(k);const t=this.g[r][c];return t&&!t.sp&&!t.web;});
        if(kk!=null){spawnKeys.add(kk);spawns.push({key:kk,sp:g.special,t:g.t,dir:g.special==='truck'?(g.longDir==='h'?'v':'h'):'h'});}}
      g.cells.forEach(k=>{if(k!==kk)clear.set(k,'match');});});
    this.pending.forEach(k=>{if(!spawnKeys.has(k))clear.set(k,'blast');});this.pending=[];
    this.armed.forEach(k=>{if(!spawnKeys.has(k)&&!clear.has(k))clear.set(k,'blast');});this.armed=[];
    // fire specials (chain reaction inside one step)
    const fired=[],queue=[...clear.keys()];
    while(queue.length){const k=queue.pop(),[r,c]=rc(k),t=this.g[r][c];
      if(t&&t.k==='item'&&t.sp&&!t.fired&&!t.web){t.fired=true;fired.push({r,c,sp:t.sp,dir:t.dir,t:t.t,target:t.target,tile:t});
        this.area(t,r,c).forEach(k2=>{if(spawnKeys.has(k2))return;if(!clear.has(k2)){clear.set(k2,'blast');queue.push(k2);}else if(clear.get(k2)==='match')clear.set(k2,'blast');});}}
    const cleared=[],webs=[],hit=new Map(),removedCells=[];
    clear.forEach((src,k)=>{const [r,c]=rc(k),t=this.g[r][c];if(!t)return;
      if(t.k==='item'){if(t.web){t.web=0;webs.push({r,c,tile:t});this.stats.webs++;return;}
        cleared.push({r,c,tile:t,src});this.g[r][c]=null;removedCells.push([r,c]);
        NB.forEach(d=>{const j=this.at(r+d[0],c+d[1]);if(j&&(j.k==='tape'||j.k==='crate'))hit.set(j.id,[r+d[0],c+d[1]]);});}
      else if(t.k==='tape'||t.k==='crate')hit.set(t.id,[r,c]);});
    const hits=[],broken=[];
    hit.forEach(([r,c])=>{const t=this.g[r][c];if(!t)return;t.hp--;
      if(t.hp<=0){this.g[r][c]=null;removedCells.push([r,c]);const ev={r,c,kind:t.k,find:t.find,tile:t};broken.push(ev);if(t.k==='crate')this.unlocked++;else this.stats.crates++;if(t.find)this.finds.push(t.find);this.pulled++;}
      else hits.push({r,c,kind:t.k,hp:t.hp,tile:t});});
    const digs=[];
    removedCells.forEach(([r,c])=>{const d=this.dust[r][c];if(!d)return;d.hp--;
      if(d.hp<=0){this.dust[r][c]=null;const ev={r,c,hp:0,find:d.find,revealed:true};digs.push(ev);this.stats.dust++;if(d.find){this.dug++;this.finds.push(d.find);}}
      else digs.push({r,c,hp:d.hp,find:null,revealed:false});});
    this.pulled+=cleared.length;
    const spawned=[];spawns.forEach(s=>{const [r,c]=rc(s.key),t=this.g[r][c];if(!t||t.k!=='item')return;t.sp=s.sp;t.dir=s.dir;t.fired=false;if(s.sp==='fork')t.t=-1;spawned.push({r,c,tile:t,sp:s.sp});this.stats.specials++;});
    this.stats.fired+=fired.length;this.lastSwap=null;
    return {cleared,webs,hits,broken,digs,fired,spawned,matched:groups.length,groups};}
  // ---- gravity + controlled refill, per column segment (holes act as walls) ----
  // Rush: pick the type that makes a run with the pieces already below or beside this cell
  luckyType(y,c){const T=(r,cc)=>{const x=this.at(r,cc);return x&&x.k==='item'&&!x.sp?x.t:-9;};
    const pairs=[[T(y+1,c),T(y+2,c)],[T(y,c-1),T(y,c-2)],[T(y,c+1),T(y,c+2)]];for(const [a,b] of pairs)if(a>=0&&a===b)return a;
    for(const [a] of pairs)if(a>=0)return a;return this.ri(this.types);}
  gravity(){const moves=[],spawns=[];
    for(let c=0;c<C;c++){let r=R-1;
      while(r>=0){if(this.hole[r][c]){r--;continue;}let bot=r;let top=r;while(top-1>=0&&!this.hole[top-1][c])top--;
        let w=bot;for(let y=bot;y>=top;y--){const t=this.g[y][c];if(t){if(y!==w){this.g[w][c]=t;this.g[y][c]=null;moves.push({tile:t,from:y,to:w,c});}w--;}}
        let k=1;for(let y=w;y>=top;y--){if(this.reserve<=0)break;this.reserve--;let ty;if(this.luck>0&&this.rnd()<this.luck)ty=this.luckyType(y,c);else if(this.damp&&this.depth>=this.damp){let n=0;do{ty=this.ri(this.types);n++;}while(n<8&&this.makesRun(y,c,ty));}else ty=this.ri(this.types);const t=this.mk('item',ty);this.g[y][c]=t;spawns.push({tile:t,c,to:y,k:k++,from:top-k});}
        r=top-1;}}
    return {moves,spawns};}
  // ---- swapping ----
  swappable(t){return t&&t.k==='item'&&!t.web;}
  swap(a,b,free){this.depth=0;if(Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])!==1)return {ok:false};
    const ta=this.at(...a),tb=this.at(...b);if(!this.swappable(ta)||!this.swappable(tb))return {ok:false,kind:'blocked'};if(!free&&this.moves<=0)return {ok:false};
    const doSwap=()=>{this.g[a[0]][a[1]]=tb;this.g[b[0]][b[1]]=ta;};
    if(ta.sp||tb.sp){doSwap();if(!free)this.moves--;this.comboKind=null;
      if(ta.sp&&tb.sp){this.combo(ta,tb,a,b);return {ok:true,kind:'combo',combo:this.comboKind};}
      const s=ta.sp?ta:tb,o=ta.sp?tb:ta,pos=ta.sp?b:a;if(s.sp==='fork')s.target=o.t;
      this.armed=[key(pos[0],pos[1])];this.lastSwap={a,b};return {ok:true,kind:'special'};}
    doSwap();if(this.findGroups().length){if(!free)this.moves--;this.lastSwap={a,b};return {ok:true,kind:'match'};}
    this.g[a[0]][a[1]]=ta;this.g[b[0]][b[1]]=tb;return {ok:false,kind:'nomatch'};}
  combo(ta,tb,pa,pb){const cells=new Set(),[r,c]=pb;const add=(rr,cc)=>{if(rr>=0&&rr<R&&cc>=0&&cc<C&&!this.hole[rr][cc])cells.add(key(rr,cc));};
    const s=[ta.sp,tb.sp].sort().join('+');this.stats.combos++;
    // after the swap ta sits at pb and tb at pa
    if(s==='fork+fork'){for(let i=0;i<R;i++)for(let j=0;j<C;j++)add(i,j);this.comboKind='moving-day';}
    else if(s.includes('fork')){const f=ta.sp==='fork'?ta:tb,o=f===ta?tb:ta;this.each((x,rr,cc)=>{if(this.matchable(x)&&x.t===o.t){if(x!==o){x.sp=o.sp;x.dir=(rr+cc)%2?'h':'v';x.fired=false;}add(rr,cc);}});add(pa[0],pa[1]);add(pb[0],pb[1]);this.comboKind='fork+'+o.sp;o.fired=false;f.fired=true;}
    else if(s==='truck+truck'){for(let k=0;k<C;k++)add(r,k);for(let k=0;k<R;k++)add(k,c);this.comboKind='truck+truck';ta.fired=tb.fired=true;}
    else if(s==='crow+truck'){for(let i=-1;i<=1;i++){for(let k=0;k<C;k++)add(r+i,k);for(let k=0;k<R;k++)add(k,c+i);}this.comboKind='crow+truck';ta.fired=tb.fired=true;}
    else{for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)add(r+i,c+j);for(let k=0;k<C;k++)add(r,k);for(let k=0;k<R;k++)add(k,c);this.comboKind='crow+crow';ta.fired=tb.fired=true;}
    this.pending=[...cells];}
  // ---- fairness helpers ----
  hasMove(){return !!this.bestMove();}
  bestMove(){let best=null,bs=-1;
    for(let r=0;r<R;r++)for(let c=0;c<C;c++)for(const d of [[0,1],[1,0]]){const r2=r+d[0],c2=c+d[1];if(r2>=R||c2>=C)continue;const s=this.scoreSwap([r,c],[r2,c2]);if(s>bs){bs=s;best={a:[r,c],b:[r2,c2],score:s};}}
    return bs>=0?best:null;}
  scoreSwap(a,b){const ta=this.at(...a),tb=this.at(...b);if(!this.swappable(ta)||!this.swappable(tb))return -1;
    if(ta.sp&&tb.sp)return 200;if(ta.sp==='fork'||tb.sp==='fork')return 120;if(ta.sp||tb.sp)return 40;
    this.g[a[0]][a[1]]=tb;this.g[b[0]][b[1]]=ta;const gs=this.findGroups();this.g[a[0]][a[1]]=ta;this.g[b[0]][b[1]]=tb;if(!gs.length)return -1;
    let sc=0;gs.forEach(g=>{sc+=g.cells.size+(g.special==='fork'?60:g.special==='crow'?40:g.special==='truck'?25:0);g.cells.forEach(k=>{const [r,c]=rc(k);if(this.dust[r][c])sc+=6;NB.forEach(d=>{const j=this.at(r+d[0],c+d[1]);if(j&&(j.k==='tape'||j.k==='crate'))sc+=8;});});});return sc;}
  // free shake: re-deal the loose plain pieces so a move exists. Never costs a move.
  shake(){const its=[];this.each(t=>{if(t.k==='item'&&!t.sp&&!t.web)its.push(t);});const types=its.map(t=>t.t);this.stats.shakes++;
    for(let n=0;n<300;n++){for(let i=types.length-1;i>0;i--){const j=this.ri(i+1);[types[i],types[j]]=[types[j],types[i]];}its.forEach((t,i)=>{t.t=types[i];});if(!this.findGroups().length&&this.hasMove())return true;}
    return false;}
  // what is left to do
  progress(){return {pull:Math.min(1,this.pulled/this.need.pull),dig:this.need.dig?this.dug/this.need.dig:1,unlock:this.need.unlock?this.unlocked/this.need.unlock:1};}
  goalsMet(){return this.pulled>=this.need.pull&&this.dug>=this.need.dig&&this.unlocked>=this.need.unlock;}
  status(){if(this.goalsMet())return 'win';if(this.moves<=0)return 'out';return 'play';}
  // safety net: if the unit runs dry with treasure still buried, the crew digs it out (never a soft-lock)
  digRest(){const out=[];for(let r=0;r<R;r++)for(let c=0;c<C;c++){const d=this.dust[r][c];if(d){this.dust[r][c]=null;if(d.find){this.dug++;this.finds.push(d.find);out.push({r,c,find:d.find});}}}
    this.each((t,r,c)=>{if(t.k==='crate'&&this.unlocked<this.need.unlock){this.g[r][c]=null;this.unlocked++;if(t.find){this.finds.push(t.find);}out.push({r,c,find:t.find,crate:true});}});return out;}
  // the finale sweeps everything left (the crew carries it out); each swept piece still digs and breaks, so goals can complete
  sweepAll(){const cleared=[];this.each((t,r,c)=>{if(t.k==='item'&&!t.web){cleared.push({r,c,tile:t});this.g[r][c]=null;this.pulled++;
      const d=this.dust[r][c];if(d){d.hp--;if(d.hp<=0){this.dust[r][c]=null;if(d.find){this.dug++;this.finds.push(d.find);}}}}});return cleared;}
}
