// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
// Adapted from Bencho's action node (https://bencho.dev/blocks/action-node), MIT: see components/bencho/LICENSE.
// The fan of controls and its geometry are Bencho's; the springs run on motion, the card is the caller's.

import {useState} from 'react';
import {motion,useReducedMotion} from 'motion/react';
import './tokens.css';
import './corner-actions.css';

/**
 * A card's actions, folded into its top-right corner until you want them.
 *
 * They come out of the corner rather than fading in above the card: each starts at the
 * corner with no size and travels out along a path that is the card's own outline pushed
 * out by a few pixels (straight along the top, round the corner, down the side), so the
 * card is visibly where they came from. One spring each, opened a beat apart; closing runs
 * the other way, last out first back. Pointing at the card or tabbing into it opens them.
 */
export type CornerAction={id:string;label:string;icon:React.ReactNode;onSelect:()=>void;hidden?:boolean};

const DOT=32,R=DOT/2,SPACING=DOT+10,GAP=11,BEAT=50;

/* A point on the card's outline pushed out by `off`, `s` along it from where the corner
   arc meets the top edge: the top edge for s<0, the arc, then the right edge. Relative to
   the card's top-right corner. */
function ride(s:number,corner:number,off:number){
 const arc=Math.max(.001,corner+off),len=arc*Math.PI/2;
 if(s<=0)return{x:-corner+s,y:-off};
 if(s>=len)return{x:off,y:corner+(s-len)};
 const th=Math.PI/2-s/arc;
 return{x:-corner+arc*Math.cos(th),y:corner-arc*Math.sin(th)};
}
/* Where a folded button waits: far enough inside the corner that none of it shows. */
const hideAt=(corner:number)=>corner>=R+2?corner*Math.SQRT2:Math.max(R*Math.SQRT2+2,corner*Math.SQRT2+corner+2);

export function CornerActions({actions,corner=16,className='',children,...rest}:{actions:CornerAction[];corner?:number;className?:string;children:React.ReactNode}&Omit<React.HTMLAttributes<HTMLDivElement>,'children'>){
 const still=useReducedMotion()??false;
 const [on,setOn]=useState(false);
 const list=actions.filter(a=>!a.hidden),n=list.length;
 const off=GAP+R,mid=(corner+off)*Math.PI/4;
 const spots=list.map((_,i)=>ride(mid+(i-(n-1)/2)*SPACING,corner,off));
 const deep=hideAt(corner)/Math.SQRT2;
 return <div {...rest} className={`bn-corner ${className}`} data-on={on||undefined}
  onPointerEnter={e=>{if(e.pointerType==='mouse')setOn(true);}}
  onPointerLeave={e=>{if(e.pointerType==='mouse'&&!e.currentTarget.contains(document.activeElement))setOn(false);}}
  onFocus={()=>setOn(true)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setOn(false);}}>
  {children}
  <div className="bn-corner-fan">
   {list.map((a,i)=>{const s=spots[i],place=on?i:n-1-i;
    return <motion.button key={a.id} type="button" className="bn-corner-act" aria-label={a.label} data-tip={a.label}
     initial={false}
     animate={on?{x:s.x-R,y:s.y-R,scale:1,opacity:1}:{x:-deep-R,y:deep-R,scale:0,opacity:0}}
     transition={still?{duration:0}:{type:'spring',bounce:on?.3:.05,duration:on?.5:.32,delay:place*BEAT/1000,opacity:{duration:.12,delay:place*BEAT/1000}}}
     onClick={e=>{e.stopPropagation();a.onSelect();}}>{a.icon}</motion.button>;})}
  </div>
 </div>;
}
