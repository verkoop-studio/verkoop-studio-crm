'use client';
// After Bencho's Checklist (https://bencho.dev/blocks/checklist) and toggle, MIT: see components/bencho/LICENSE.
// One spring per box: the box swells a touch past full and settles; the tick draws to its end and stops there.

import {motion,useReducedMotion} from 'motion/react';
import './tokens.css';
import './checkbox.css';

const SPRING={type:'spring' as const,stiffness:520,damping:24,mass:.7};

/**
 * A checkbox with its label, the whole row being the target. Ticked, the box fills with the accent on a spring
 * and the check draws itself in; `mixed` shows a dash (a parent with some of its children ticked). The real input
 * stays underneath, so Space, a click on the label, screen readers and forms behave as with a native checkbox.
 * Use it for every checkbox in the app; CheckList builds a parent and its children from it.
 */
export function Checkbox({checked,onChange,children,disabled,mixed=false,className='',hint,trailing}:{checked:boolean;onChange:(checked:boolean)=>void;children:React.ReactNode;disabled?:boolean;mixed?:boolean;className?:string;hint?:React.ReactNode;trailing?:React.ReactNode}){
 const still=useReducedMotion()??false,on=checked||mixed,dash=mixed&&!checked;
 return <label className={`bn-check ${className}`} data-on={on||undefined} data-disabled={disabled||undefined}>
  <input type="checkbox" checked={checked} disabled={disabled} aria-checked={dash?'mixed':checked} ref={el=>{if(el)el.indeterminate=dash;}} onChange={e=>onChange(e.target.checked)}/>
  <motion.span className="bn-check-box" aria-hidden="true" initial={false} animate={{scale:on?[1,1.16,1]:[1,.9,1]}} transition={still?{duration:0}:{duration:.32,ease:[.3,1.6,.5,1]}}>
   <svg viewBox="0 0 16 16">
    <motion.path d="M3.6 8.4l2.9 2.9 5.9-6.2" initial={false} animate={{pathLength:checked?1:0,opacity:checked?1:0}} transition={still?{duration:0}:SPRING}/>
    <motion.path d="M4.5 8h7" initial={false} animate={{pathLength:dash?1:0,opacity:dash?1:0}} transition={still?{duration:0}:SPRING}/>
   </svg>
  </motion.span>
  <span className="bn-check-text">{children}{hint&&<small>{hint}</small>}</span>
  {trailing&&<span className="bn-check-trail">{trailing}</span>}
 </label>;
}

/**
 * A parent and its children as one checklist card: the parent row ticks or clears them all and shows a dash when
 * only some are ticked, the children hang under it on a connector line, and a count says how many are in. With
 * `everything`, the ticked parent stands for "all, including ones added later" (the value '*').
 */
export function CheckList({label,hint,items,value,onChange,everything=false}:{label:string;hint?:string;items:{id:string;label:React.ReactNode}[];value:'*'|string[];onChange:(v:'*'|string[])=>void;everything?:boolean}){
 const all=value==='*',picked=all?items.map(i=>i.id):value,count=picked.length,full=all||(items.length>0&&count===items.length);
 const toggleAll=(on:boolean)=>onChange(on?(everything?'*':items.map(i=>i.id)):[]);
 const toggle=(id:string,on:boolean)=>{const next=on?[...picked.filter(x=>x!==id),id]:picked.filter(x=>x!==id);onChange(everything&&on&&next.length===items.length?'*':next);};
 return <div className="bn-checklist">
  <Checkbox className="bn-checklist-parent" checked={full} mixed={!full&&count>0} onChange={toggleAll} hint={hint} trailing={<span className="bn-checklist-count">{all?'All':`${count} of ${items.length}`}</span>}>{label}</Checkbox>
  {items.length>0&&<div className="bn-checklist-kids" role="group" aria-label={label}>{items.map(i=><Checkbox key={i.id} className="bn-checklist-kid" checked={picked.includes(i.id)} onChange={on=>toggle(i.id,on)}>{i.label}</Checkbox>)}</div>}
 </div>;
}
