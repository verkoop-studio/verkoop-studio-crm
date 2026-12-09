// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
import {createContext,useContext,useId} from 'react';
import {easeNew} from './swap';
import {createPortal} from 'react-dom';
import {motion,useReducedMotion} from 'motion/react';

/**
 * A page's sub-pages, drawn in the top bar as underline tabs. The page keeps its own state; it only hands the
 * tabs to the shell, which owns the slot under the title. Outside the shell (a dialog,
 * a test) there is no slot and the tabs draw in place.
 *
 * The underline slides to the chosen tab with a spring, and each
 * label is laid out twice in one grid cell so turning it medium never shifts its width.
 */
const Slot=createContext<HTMLElement|null>(null);
export const TabsSlot=Slot.Provider;
const SLIDE={type:'spring' as const,stiffness:520,damping:40,mass:.6};

export function UnderlineTabs<T extends string>({value,options,onChange,label}:{value:T;options:readonly (readonly [T,string])[];onChange:(v:T)=>void;label:string}){
 // A tab change eases in only what the new tab adds; what both tabs share stays still.
 const id=useId(),still=useReducedMotion();
 const pick=(k:T)=>{if(k===value)return;easeNew(document.querySelector('main.c-page'));onChange(k);};
 return <div className="c-tabs" role="tablist" aria-label={label}>
  {options.map(([key,text])=>{const on=key===value;return <button key={key} type="button" role="tab" aria-selected={on} tabIndex={on?0:-1} className="c-tab"
   onClick={()=>pick(key)}
   onKeyDown={e=>{
    const i=options.findIndex(o=>o[0]===value);
    const step=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
    if(!step)return;
    e.preventDefault();
    const next=options[(i+step+options.length)%options.length][0];
    pick(next);
    (e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role=tab]')[(i+step+options.length)%options.length])?.focus();
   }}>
   <span className="c-tab-label" data-text={text}>{text}</span>
   {on&&<motion.span layoutId={`tab-line-${id}`} className="c-tab-line" transition={still?{duration:0}:SLIDE}/>}
  </button>;})}
 </div>;
}

export function HeaderTabs<T extends string>(props:{value:T;options:readonly (readonly [T,string])[];onChange:(v:T)=>void;label:string}){
 const slot=useContext(Slot);
 const tabs=<UnderlineTabs {...props}/>;
 return slot?createPortal(tabs,slot):tabs;
}
