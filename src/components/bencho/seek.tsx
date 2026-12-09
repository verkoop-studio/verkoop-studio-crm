'use client';
// Adapted from Bencho's seek (https://bencho.dev/blocks/seek), MIT: see components/bencho/LICENSE.
// The springing pill, the lens and the typing beat are Bencho's; sized to the dashboard's toolbars.

import {useEffect,useRef,useState} from 'react';
import {animate,motion,useMotionValue,useReducedMotion,useTransform} from 'motion/react';
import './tokens.css';
import './seek.css';

/**
 * A search field, open with its hint showing. While you type the lens darkens for a beat per
 * burst. With `fold` it is Bencho's round button instead: pressed, the circle stretches into
 * a pill on a spring, the lens stays where it stood and the text arrives once there is room;
 * left empty it folds back into the circle, with text in it it stays open.
 */
const SHUT=30;

export function Seek({value,onChange,placeholder,width=240,fold=false,className='',...rest}:{
 value:string;onChange:React.ChangeEventHandler<HTMLInputElement>;placeholder?:string;width?:number;fold?:boolean;className?:string;
}&Omit<React.InputHTMLAttributes<HTMLInputElement>,'value'|'onChange'|'placeholder'|'width'>){
 const still=useReducedMotion()??false;
 const [opened,setOpen]=useState(false),[busy,setBusy]=useState(false);
 const open=!fold||opened||!!value;
 const field=useRef<HTMLInputElement>(null),rest_=useRef(0);
 const w=useMotionValue(open?width:SHUT);
 const say=useTransform(w,v=>Math.min(1,Math.max(0,((v-SHUT)/(width-SHUT)-.55)/.45)));
 const sayX=useTransform(say,v=>(1-v)*-6);
 useEffect(()=>{const c=animate(w,open?width:SHUT,still?{duration:0}:{type:'spring',bounce:open?.28:.08,duration:open?.55:.4});return()=>c.stop();},[open,width,still,w]);
 useEffect(()=>()=>clearTimeout(rest_.current),[]);
 const start=()=>{setOpen(true);requestAnimationFrame(()=>field.current?.focus({preventScroll:true}));};
 return <motion.div className={`bn-seek ${className}`} data-open={open} data-busy={busy} style={{width:w}}
  onKeyDown={e=>{if(e.key==='Escape'&&!value){setOpen(false);}}}>
  <svg className="bn-seek-lens" viewBox="0 0 18 18" aria-hidden="true"><circle cx="7.6" cy="7.6" r="5.4"/><path d="M11.6 11.6 L15.4 15.4"/></svg>
  <motion.input ref={field} {...(rest as object)} className="bn-seek-field" value={value} placeholder={placeholder} tabIndex={open?0:-1}
   style={{opacity:say,x:sayX}}
   onChange={e=>{onChange(e);setBusy(true);clearTimeout(rest_.current);rest_.current=window.setTimeout(()=>setBusy(false),340);}}
   onBlur={()=>{if(!value.trim())setOpen(false);}}/>
  {!open&&<button type="button" className="bn-seek-hit" aria-label={(rest as {'aria-label'?:string})['aria-label']??placeholder??'Search'} onClick={start}/>}
 </motion.div>;
}
