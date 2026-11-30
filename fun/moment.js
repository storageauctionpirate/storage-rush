// Moment director: every big moment gets a tier. Tier 1 quiet, 2 nice, 3 big, 4 jackpot. Quiet moments stay plain on purpose so big ones hit by contrast.
import {A} from './audio.js';
import * as S3 from './scene.js';
let cur=0,bars=null;
function ensure(){if(bars)return;bars=document.createElement('div');bars.id='momentBars';bars.innerHTML='<i></i><i></i>';document.body.appendChild(bars);}
export function begin(tier){ensure();cur=Math.max(cur,tier);document.body.classList.remove('mo-t2','mo-t3','mo-t4');document.body.classList.add('mo-t'+Math.min(4,Math.max(2,tier)));
  if(tier>=3)bars.classList.add('on');if(tier>=4){document.body.classList.add('mo-flash');setTimeout(()=>document.body.classList.remove('mo-flash'),600);}}
export function end(){cur=0;document.body.classList.remove('mo-t2','mo-t3','mo-t4');if(bars)bars.classList.remove('on');}
export const tierOf=r=>r==='legendary'?4:r==='epic'?3:r==='rare'?2:1;
export function install(){S3.setMomentHook((t,on)=>on?begin(t):end(),k=>A.revealSting(k));}
