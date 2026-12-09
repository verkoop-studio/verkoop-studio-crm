'use client';
// Adapted from Bencho's context meter (https://bencho.dev/blocks/context-meter), MIT: see components/bencho/LICENSE.
// The Bar style only, for any parts of a whole: no Compact, no field of dots, no sound, and no slab of
// its own. The rolling figure, the bar's cut and the light-one-dim-the-rest are Bencho's.

import {useState} from 'react';
import {AnimatePresence,motion,useReducedMotion} from 'motion/react';
import './tokens.css';
import './context-meter.css';

/**
 * The parts of a whole as one stacked bar, biggest first, under the figure they add up to. Point at
 * a part, or move focus to its chip, and that part holds while the rest fall back; the figure rolls
 * to its value and its name takes the place of the caption.
 */
export type MeterPart={id:string;name:string;value:number;
 /** A colour the part already owns elsewhere (a brand's). Left out, it takes the next of Bencho's. */
 color?:string;
 /** A small mark (a logo) shown in the part's chip after its swatch. */
 icon?:React.ReactNode};

/* Bencho's five, in the order its stacks use them: blue for the biggest share, then violet, orange,
   amber and green, a clear jump in hue at every step. Past five, the parts are strengths of the ink. */
const HUES=['#3d7bff','#d77bf2','#ff7a1a','#ffbe1a','#34c759'];
const INK=[54,36,22];
const paint=(rank:number)=>rank<HUES.length?HUES[rank]:`color-mix(in srgb,var(--bencho-fill-on) ${INK[Math.min(INK.length-1,rank-HUES.length)]}%,var(--bn-meter-surface))`;

/* the bar's corners: OUTER at its two ends, INNER where pieces meet */
const OUTER=6,INNER=2;
const corners=(first:boolean,last:boolean)=>({
 borderTopLeftRadius:first?OUTER:INNER,borderBottomLeftRadius:first?OUTER:INNER,
 borderTopRightRadius:last?OUTER:INNER,borderBottomRightRadius:last?OUTER:INNER,
});

/* The figure pops in: a digit that changes rises a hair out of a 2px blur and lands a touch past its
   mark, left to right 70ms apart, from below when the figure grows and from above when it shrinks.
   Every digit is keyed by its place (counted from the right) and its value, so one that did not
   change never moves. */
function Roll({text,up}:{text:string;up:boolean}){
 const still=useReducedMotion()??false,chars=text.split('');
 if(still)return <span className="bn-meter-roll" aria-hidden="true">{text}</span>;
 return <span className="bn-meter-roll" aria-hidden="true">{chars.map((c,i)=>{
  const place=chars.length-1-i;
  if(!/[0-9]/.test(c))return <span key={`s${place}`} className="bn-meter-sym">{c}</span>;
  return <span key={`p${place}`} className="bn-meter-wheel">
   <AnimatePresence initial={false} mode="popLayout">
    <motion.span key={c} className="bn-meter-digit"
     initial={{y:up?'0.18em':'-0.18em',opacity:0,filter:'blur(2px)'}}
     animate={{y:'0em',opacity:1,filter:'blur(0px)'}}
     exit={{opacity:0,filter:'blur(2px)',transition:{duration:.16}}}
     transition={{duration:.5,ease:[.34,1.45,.64,1],delay:i*.07}}>{c}</motion.span>
   </AnimatePresence>
  </span>;
 })}</span>;
}

export function ContextMeter({parts,format,title,of,label}:{
 parts:MeterPart[];format:(n:number)=>string;
 /** A heading over the figure, when the card does not already carry one. */
 title?:string;
 /** The words beside the total: what it is a total of. */
 of?:string;
 /** The meter's name for screen readers; the title when left out. */
 label?:string;
}){
 const [hot,setHot]=useState<string|null>(null);
 const list=parts.filter(p=>p.value>0).sort((a,b)=>b.value-a.value);
 const whole=list.reduce((n,p)=>n+p.value,0);
 const lit=hot===null?undefined:list.find(p=>p.id===hot);
 const target=lit?lit.value:whole;
 /* which way the wheels turn: up for more, down for less */
 const [turn,setTurn]=useState({at:target,up:true});
 if(turn.at!==target)setTurn({at:target,up:target>turn.at});
 const up=turn.at===target?turn.up:target>turn.at;
 const share=(v:number)=>whole?Math.round(v/whole*100):0;
 if(!list.length)return null;
 /* a mouse leaving puts the total back; a finger has nothing to leave with, so a tap toggles instead */
 const leave=(e:React.PointerEvent)=>{if(e.pointerType==='mouse')setHot(null);};
 return <div className="bn-meter" role="group" aria-label={label??title} data-hot={lit?.id} onPointerLeave={leave}>
  {title&&<div className="bn-meter-head"><span className="bn-meter-title">{title}</span></div>}
  <div className="bn-meter-figure">
   <span className="bn-meter-num"><span className="bn-sr">{format(whole)}</span><Roll text={format(target)} up={up}/></span>
   <span className="bn-meter-of" aria-hidden={lit?true:undefined}>{lit?`${lit.name} · ${share(lit.value)}%`:of}</span>
  </div>
  {/* one rounded shape cut into pieces: round at its two ends, nearly square where two pieces meet.
      The widths are real flex-grow transitions, so the corners stay true while new figures ease in. */}
  <div className="bn-meter-bar" aria-hidden="true">
   {list.map((p,n)=><i key={p.id} className="bn-meter-seg" data-dim={lit&&p.id!==lit.id||undefined}
    style={{flexGrow:p.value,background:p.color??paint(n),...corners(n===0,n===list.length-1)}}
    onPointerEnter={e=>{if(e.pointerType==='mouse')setHot(p.id);}} onPointerDown={e=>{if(e.pointerType!=='mouse')setHot(h=>h===p.id?null:p.id);}}/>)}
  </div>
  <div className="bn-meter-chips">
   {list.map((p,n)=><button key={p.id} type="button" className="bn-meter-chip" data-on={lit?.id===p.id||undefined}
    aria-label={`${p.name}: ${format(p.value)}, ${share(p.value)}%`}
    onPointerEnter={e=>{if(e.pointerType==='mouse')setHot(p.id);}} onFocus={()=>setHot(p.id)} onBlur={()=>setHot(null)}>
    <i className="bn-meter-swatch" style={{background:p.color??paint(n)}}/>{p.icon}{p.name}
   </button>)}
  </div>
 </div>;
}
