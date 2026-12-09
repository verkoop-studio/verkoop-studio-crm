// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
// The confirm dialog, in Bencho's manner (https://bencho.dev, MIT: see components/bencho/LICENSE): its
// springs, its slab and its round status mark. Bencho publishes no dialog block; this is built from the
// toast stack's and the picker's parts.

import {useEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {AnimatePresence,motion,useReducedMotion} from 'motion/react';
import {TriangleAlert} from '@/components/kit/icons';
import './tokens.css';
import './confirm.css';

/**
 * Ask before something that cannot be undone: `if(await confirmAction({...}))`. One <ConfirmHost/>
 * on the page shows the questions.
 *
 * The scrim fades in, the card springs up from a little below and smaller, the warning mark lands
 * with a turn (like a face in Bencho's picker) and gives one shake, and the two buttons arrive a
 * beat after the card. Escape or a press outside is Cancel; Cancel has focus first, so Enter alone
 * never deletes anything.
 */
export type Ask={title:string;body?:React.ReactNode;action:string;tone?:'danger'|'neutral'};
type Pending=Ask&{id:number;answer:(yes:boolean)=>void};

let show:((p:Pending)=>void)|null=null,seq=0;
export function confirmAction(ask:Ask):Promise<boolean>{
 return new Promise(resolve=>{
  if(!show){resolve(typeof window!=='undefined'&&window.confirm(ask.title));return;}
  show({...ask,id:++seq,answer:resolve});
 });
}

const POP={type:'spring',stiffness:500,damping:30,mass:.8} as const;

export function ConfirmHost(){
 const still=useReducedMotion()??false,ids=useId();
 const [ask,setAsk]=useState<Pending|null>(null),cancel=useRef<HTMLButtonElement>(null),back=useRef<HTMLElement|null>(null);
 useEffect(()=>{show=p=>{back.current=document.activeElement as HTMLElement|null;setAsk(a=>{a?.answer(false);return p;});};return()=>{show=null;};},[]);
 const close=(yes:boolean)=>{if(!ask)return;ask.answer(yes);setAsk(null);back.current?.focus?.();};
 useEffect(()=>{
  if(!ask)return;
  const t=setTimeout(()=>cancel.current?.focus(),30);
  const key=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){e.preventDefault();ask.answer(false);setAsk(null);back.current?.focus?.();}
   else if(e.key==='Tab'){const card=document.getElementById(`${ids}-card`),f=[...(card?.querySelectorAll<HTMLElement>('button')??[])];if(!f.length)return;const i=f.indexOf(document.activeElement as HTMLElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus();}
  };
  window.addEventListener('keydown',key);
  return()=>{clearTimeout(t);window.removeEventListener('keydown',key);};
 },[ask,ids]);
 if(typeof document==='undefined')return null;
 const danger=(ask?.tone??'danger')==='danger';
 return createPortal(<AnimatePresence>{ask&&<motion.div key={ask.id} className="bn-confirm" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0,transition:{duration:.16}}} transition={{duration:.18}}
  onPointerDown={e=>{if(e.target===e.currentTarget)close(false);}}>
  <motion.div id={`${ids}-card`} className="bn-confirm-card" role="alertdialog" aria-modal="true" aria-labelledby={`${ids}-t`} aria-describedby={ask.body?`${ids}-b`:undefined} data-tone={danger?'danger':'neutral'}
   initial={still?{opacity:0}:{opacity:0,y:18,scale:.94}} animate={{opacity:1,y:0,scale:1}} exit={still?{opacity:0}:{opacity:0,y:10,scale:.97,transition:{duration:.16,ease:[.4,0,1,1]}}} transition={still?{duration:0}:POP}>
   <motion.span className="bn-confirm-mark" aria-hidden="true"
    initial={still?false:{scale:.3,rotate:-24,opacity:0}} animate={still?{}:{scale:1,rotate:[ -24,0,-9,7,-4,0],opacity:1}}
    transition={still?{duration:0}:{scale:{type:'spring',stiffness:500,damping:16,mass:.6,delay:.06},opacity:{duration:.12,delay:.06},rotate:{duration:.7,delay:.08,times:[0,.35,.55,.72,.86,1]}}}>
    <TriangleAlert size={20}/>
   </motion.span>
   <h2 id={`${ids}-t`}>{ask.title}</h2>
   {ask.body&&<div id={`${ids}-b`} className="bn-confirm-body">{ask.body}</div>}
   <motion.div className="bn-confirm-do" initial={still?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={still?{duration:0}:{type:'spring',stiffness:380,damping:34,mass:.7,delay:.1}}>
    <button ref={cancel} type="button" className="bn-confirm-no" onClick={()=>close(false)}>Cancel</button>
    <button type="button" className="bn-confirm-yes" onClick={()=>close(true)}>{ask.action}</button>
   </motion.div>
  </motion.div>
 </motion.div>}</AnimatePresence>,document.body);
}
