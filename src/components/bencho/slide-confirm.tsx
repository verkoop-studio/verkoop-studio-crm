// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
// Adapted from Bencho's slide to confirm (https://bencho.dev/blocks/slide-confirm), MIT: see components/bencho/LICENSE.
// The handle, wash, take-over and springs are Bencho's, at a form-row size, with a real onConfirm and a keyboard path.

import {useEffect,useRef,useState} from 'react';
import {animate,motion,useMotionValue,useReducedMotion,useTransform} from 'motion/react';
import {ArrowRight,Check} from '@/components/kit/icons';
import './tokens.css';
import './slide-confirm.css';

/**
 * For actions that a stray click must not trigger: push the handle across. The ink follows
 * the handle and the label fades as it goes; let go early and it springs home. At the end
 * the handle takes over, grows back across the whole track and shows the tick, and only
 * then is the action run. Keyboard: Enter or Space on the handle runs the slide for you.
 */
const H=34,PAD=3,GRIP=H-PAD*2;
const clamp=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v));
// Bencho's springs at its default speed: critically damped out, 0.62 of critical on the way home.
const STIFF=580,SPRING={type:'spring' as const,stiffness:STIFF,damping:2*Math.sqrt(STIFF*.9),mass:.9},HOME={...SPRING,damping:2*Math.sqrt(STIFF*.9)*.62};

export function SlideConfirm({label,doneLabel='Done',onConfirm,disabled,width=232,tone}:{label:string;doneLabel?:string;onConfirm:()=>void;disabled?:boolean;width?:number;tone?:'danger'}){
 const still=useReducedMotion()??false;
 const [done,setDone]=useState(false),[held,setHeld]=useState(false);
 const track=useRef<HTMLDivElement>(null),grab=useRef<number|null>(null),timer=useRef(0);
 const TRAVEL=width-PAD*2-GRIP;
 const x=useMotionValue(0),anchor=useMotionValue(0),pulse=useMotionValue(1);
 const seen=useTransform(x,v=>clamp(v,0,TRAVEL));
 // Once confirmed the handle keeps its far edge where it landed and grows back to the start.
 const wide=useTransform([seen,anchor],([v,a]:number[])=>GRIP+clamp(a-v,0,TRAVEL));
 const wash=useTransform(seen,v=>v+GRIP),say=useTransform(seen,[0,TRAVEL*.55],[1,0]);
 const arrow=useTransform(seen,v=>clamp(1-(v-TRAVEL*.55)/(TRAVEL*.4),0,1));
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 const finish=()=>{
  setDone(true);anchor.set(x.get());
  animate(x,0,still?{duration:0}:SPRING);
  if(!still)animate(pulse,[1,.974,1],{duration:.36,ease:[.22,1,.36,1]});
  timer.current=window.setTimeout(onConfirm,still?0:420);
 };
 const local=(clientX:number)=>{const b=track.current?.getBoundingClientRect();return b?(clientX-b.left)/((b.width/width)||1):0;};
 const down=(e:React.PointerEvent)=>{
  if(done||disabled)return;
  grab.current=local(e.clientX)-x.get();setHeld(true);
  try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* not live */}
 };
 const move=(e:React.PointerEvent)=>{if(grab.current==null)return;x.set(clamp(local(e.clientX)-grab.current,0,TRAVEL));};
 const up=(e:React.PointerEvent)=>{
  if(grab.current==null)return;grab.current=null;setHeld(false);
  try{e.currentTarget.releasePointerCapture(e.pointerId);}catch{/* never captured */}
  if(x.get()>=TRAVEL-.5)finish();else animate(x,0,still?{duration:0}:HOME);
 };
 const byKey=()=>{if(done||disabled)return;if(still){x.set(TRAVEL);finish();return;}animate(x,TRAVEL,{...SPRING,onComplete:finish});};
 return <div className="bn-slide" data-tone={tone} data-off={disabled||undefined} style={{width,height:H}}>
  <motion.div ref={track} className="bn-slide-track" style={{scale:pulse}} data-held={held||undefined} data-done={done||undefined}>
   <motion.i className="bn-slide-wash" aria-hidden="true" style={{width:wash}}/>
   <motion.span className="bn-slide-say" style={{opacity:say}}>{label}</motion.span>
   <motion.button type="button" className="bn-slide-grip" disabled={disabled} aria-label={done?doneLabel:label}
    style={{x:seen,width:wide}} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
    onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();byKey();}}}>
    <motion.span className="bn-slide-arrow" style={{opacity:done?0:arrow}} aria-hidden="true"><ArrowRight size={16}/></motion.span>
    <motion.span className="bn-slide-done" aria-hidden="true" initial={false} animate={{opacity:done?1:0,scale:done?1:.7}} transition={{duration:still?0:.22}}><Check size={15}/>{doneLabel}</motion.span>
   </motion.button>
  </motion.div>
 </div>;
}
