'use client';
// Adapted from Bencho's create (https://bencho.dev/blocks/liq-create), MIT: see components/bencho/LICENSE.
// One shape that is a pill when shut and the menu when open, on Bencho's liquid spring.

import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {motion,useReducedMotion} from 'motion/react';
import {Plus} from '@/components/kit/icons';
import './tokens.css';
import './create.css';

/**
 * "+ Create": press the pill and it spreads into the create menu it was all along.
 * The press sinks the pill a hair, and the spread starts while the sink is still running,
 * so there is never a still frame. The shape grows from the pill's corner on one spring
 * that overshoots a little; the rows rise into it a beat apart. Anywhere else, or Escape,
 * folds it back.
 */
export type CreateItem={id:string;label:string;icon:React.ReactNode;onSelect:()=>void};

const LIQUID={type:'spring' as const,stiffness:220,damping:14,mass:.5};
const LIQUID_STILL={...LIQUID,stiffness:420,damping:30};
const PILL_H=30,ROW_H=34,PAD=6,PANEL_W=216;

export function CreatePill({items,label='Create',align='right'}:{items:CreateItem[];label?:string;align?:'left'|'right'}){
 const still=useReducedMotion()??false;
 const [open,setOpen]=useState(false),[sink,setSink]=useState(false),[pillW,setPillW]=useState(88);
 const wrap=useRef<HTMLDivElement>(null),pill=useRef<HTMLButtonElement>(null),beat=useRef(0);
 useLayoutEffect(()=>{if(pill.current)setPillW(pill.current.offsetWidth);},[label]);
 useEffect(()=>{
  if(!open)return;
  const away=(e:PointerEvent)=>{if(!wrap.current?.contains(e.target as Node))setOpen(false);};
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);pill.current?.focus();}};
  document.addEventListener('pointerdown',away);document.addEventListener('keydown',key);
  return()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',key);};
 },[open]);
 useEffect(()=>()=>clearTimeout(beat.current),[]);
 const press=()=>{
  if(open){setOpen(false);return;}
  // On a phone the top bar scrolls sideways and would clip the menu, so it opens pinned to the screen
  // exactly where the pill is (see create.css), kept inside the page gutter.
  const w=wrap.current;
  if(w){const r=w.getBoundingClientRect(),vw=window.innerWidth;
   w.style.setProperty('--bn-top',`${r.top}px`);
   w.style.setProperty('--bn-right',`${Math.max(16,Math.min(vw-r.right,vw-PANEL_W-16))}px`);}
  setSink(true);clearTimeout(beat.current);
  beat.current=window.setTimeout(()=>{setSink(false);setOpen(true);},still?0:60);
 };
 const panelH=PAD*2+items.length*ROW_H+(items.length-1)*2;
 return <div ref={wrap} className={`bn-create ${align}`} data-open={open||undefined} data-sink={sink||undefined} style={{width:pillW}}>
  <motion.div className="bn-create-body" aria-hidden="true" initial={false}
   animate={open?{width:PANEL_W,height:panelH,borderRadius:16}:{width:pillW,height:PILL_H,borderRadius:15}}
   transition={still?{duration:0}:open?LIQUID:LIQUID_STILL}/>
  <button ref={pill} type="button" className="bn-create-pill" aria-expanded={open} aria-haspopup="menu" onClick={press}>
   <Plus size={15} aria-hidden="true"/><span>{label}</span>
  </button>
  <ul className="bn-create-menu" role="menu" aria-label={label} style={{width:PANEL_W}}>
   {items.map((it,i)=><li key={it.id} role="none" style={{transitionDelay:open?`${30+i*22}ms`:'0ms'}}>
    <button type="button" role="menuitem" tabIndex={open?0:-1} onClick={()=>{setOpen(false);it.onSelect();}}>{it.icon}{it.label}</button>
   </li>)}
  </ul>
 </div>;
}
