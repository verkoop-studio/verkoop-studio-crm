'use client';
// Adapted from Bencho's toast stack (https://bencho.dev/blocks/toast-stack), MIT: see components/bencho/LICENSE.
// One toast instead of a fanned stack: the front toast's shape, its status icon and its spring. It rises
// in at the foot of the screen, stays a few seconds, and slides off sideways (or at once on its ×).

import {useEffect} from 'react';
import {AnimatePresence,motion,useReducedMotion} from 'motion/react';
import {Check,CircleAlert,X} from '@/components/kit/icons';
import './tokens.css';
import './toast.css';

export type ToastNote={id:number;kind:'success'|'error';title:string;body?:string};
/* a touch under critical: it settles with a hint of give, no wobble (Bencho's spring) */
const SPRING={type:'spring',stiffness:380,damping:34,mass:1} as const;

/** Shows `note` until it is replaced, dismissed, or its time is up (4s; errors stay until dismissed). */
export function Toast({note,onDone}:{note:ToastNote|null;onDone:()=>void}){
 const still=useReducedMotion()??false;
 useEffect(()=>{if(!note||note.kind==='error')return;const t=setTimeout(onDone,4000);return()=>clearTimeout(t);},[note,onDone]);
 return <div className="bn-toast-dock" role="status" aria-live="polite">
  <AnimatePresence>
   {note&&<motion.div key={note.id} className="bn-toast" data-kind={note.kind}
    initial={still?{opacity:0}:{opacity:0,y:24}} animate={{opacity:1,y:0,x:0}} exit={still?{opacity:0}:{opacity:0,x:60,transition:{duration:.22,ease:[.4,0,1,1]}}} transition={still?{duration:0}:SPRING}>
    <span className="bn-toast-icon" aria-hidden="true">{note.kind==='success'?<Check size={16}/>:<CircleAlert size={16}/>}</span>
    <span className="bn-toast-text"><b>{note.title}</b>{note.body&&<span>{note.body}</span>}</span>
    <button type="button" className="bn-toast-x" aria-label="Dismiss" onClick={onDone}><X size={15} aria-hidden="true"/></button>
   </motion.div>}
  </AnimatePresence>
 </div>;
}
