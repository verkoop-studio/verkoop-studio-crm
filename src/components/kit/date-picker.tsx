// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {AnimatePresence,motion,useReducedMotion} from 'motion/react';
import {Calendar,ChevronLeft,ChevronRight} from './icons';
import {ARRIVE,GROW} from './morph';

/**
 * The dashboard's own date picker, in place of the browser's.
 *
 * - MonthGrid: one month, Monday first. Today has a ring, the chosen day is filled, the
 *   days of a range are tinted, and days outside min/max are greyed out and cannot be picked.
 *   The arrow keys move a day or a week, Page Up/Down a month, Enter picks.
 * - DateField: a field that shows the date and opens a MonthGrid under it.
 * - RangeCalendar: a MonthGrid that picks a start and then an end, for the custom period.
 *
 * Dates are ISO days (YYYY-MM-DD) throughout, read and written in UTC so no time zone
 * moves a day.
 */
const MS=86400000;
const parse=(d:string)=>new Date(d+'T00:00:00Z');
const iso=(d:Date)=>d.toISOString().slice(0,10);
const addDays=(d:string,n:number)=>iso(new Date(parse(d).getTime()+n*MS));
const addMonths=(m:string,n:number)=>{const d=parse(m+'-01');d.setUTCMonth(d.getUTCMonth()+n);return iso(d).slice(0,7);};
/** Today on this device, as YYYY-MM-DD. */
export const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const label=(d:string,o:Intl.DateTimeFormatOptions)=>parse(d).toLocaleDateString('en-GB',{...o,timeZone:'UTC'});
const WEEK=['Mo','Tu','We','Th','Fr','Sa','Su'];

export function MonthGrid({month,onMonth,value,range,min,max,onPick,autoFocus=false}:{month:string;onMonth:(m:string)=>void;value?:string;range?:{start:string;end:string};min?:string;max?:string;onPick:(d:string)=>void;autoFocus?:boolean}){
 const still=useReducedMotion()??false,[dir,setDir]=useState(1),[focus,setFocus]=useState(value??range?.end??today()),grid=useRef<HTMLDivElement>(null);
 const first=month+'-01',lead=(parse(first).getUTCDay()+6)%7,start=addDays(first,-lead);
 const days=[...Array(42)].map((_,i)=>addDays(start,i)),now=today();
 const blocked=(d:string)=>(!!min&&d<min)||(!!max&&d>max);
 const go=(n:number)=>{setDir(n);onMonth(addMonths(month,n));};
 useEffect(()=>{if(autoFocus)grid.current?.querySelector<HTMLElement>(`[data-day="${focus}"]`)?.focus({preventScroll:true});},[autoFocus,focus,month]);
 const key=(e:React.KeyboardEvent)=>{
  const step:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
  let next:string|null=null;
  if(e.key in step)next=addDays(focus,step[e.key]);
  else if(e.key==='PageUp'||e.key==='PageDown'){const m=addMonths(focus.slice(0,7),e.key==='PageUp'?-1:1);next=m+focus.slice(7);}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!blocked(focus))onPick(focus);return;}
  if(!next)return;
  e.preventDefault();setFocus(next);
  if(next.slice(0,7)!==month){setDir(next>focus?1:-1);onMonth(next.slice(0,7));}
 };
 const inRange=(d:string)=>!!range&&!!range.start&&!!range.end&&d>range.start&&d<range.end;
 return <div className="c-dp" onKeyDown={key}>
  <div className="c-dp-head">
   <button type="button" className="c-dp-nav" aria-label="Previous month" onClick={()=>go(-1)}><ChevronLeft size={12}/></button>
   <div className="c-dp-title"><AnimatePresence mode="wait" initial={false}><motion.span key={month} initial={still?false:{opacity:0,y:dir*5}} animate={{opacity:1,y:0}} exit={{opacity:0,transition:{duration:.06}}} transition={{duration:still?0:.14}}>{label(first,{month:'long',year:'numeric'})}</motion.span></AnimatePresence></div>
   <button type="button" className="c-dp-nav" aria-label="Next month" onClick={()=>go(1)}><ChevronRight size={12}/></button>
  </div>
  <div className="c-dp-week" aria-hidden="true">{WEEK.map(w=><span key={w}>{w}</span>)}</div>
  <AnimatePresence mode="popLayout" initial={false}>
   <motion.div key={month} ref={grid} className="c-dp-grid" role="grid" aria-label={label(first,{month:'long',year:'numeric'})}
    initial={still?false:{opacity:0,x:dir*14}} animate={{opacity:1,x:0}} exit={still?{opacity:0}:{opacity:0,x:-dir*14,transition:{duration:.1}}} transition={{duration:still?0:.18,ease:[.22,1,.36,1]}}>
    {days.map(d=>{const out=d.slice(0,7)!==month,picked=d===value||d===range?.start||d===range?.end,edge=range&&(d===range.start?'start':d===range.end?'end':'');
     return <button key={d} type="button" role="gridcell" data-day={d} tabIndex={d===focus?0:-1} disabled={blocked(d)} aria-selected={picked||undefined} aria-label={label(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
      className={`c-dp-day${out?' out':''}${d===now?' today':''}${picked?' on':''}${inRange(d)?' between':''}${edge?' '+edge:''}`}
      onClick={()=>{setFocus(d);onPick(d);}}><span>{Number(d.slice(8))}</span></button>;})}
   </motion.div>
  </AnimatePresence>
 </div>;
}

/** A date field: shows the day, and opens a month to pick from under it. */
export function DateField({value,onChange,min,max,id}:{value:string;onChange:(d:string)=>void;min?:string;max?:string;id?:string}){
 const [open,setOpen]=useState(false),[month,setMonth]=useState(value.slice(0,7)),[pos,setPos]=useState<{top:number;left:number;up:boolean;cut:number}|null>(null);
 const button=useRef<HTMLButtonElement>(null),pop=useRef<HTMLDivElement>(null),still=useReducedMotion()??false;
 const toggle=()=>{if(!open)setMonth(value.slice(0,7));setOpen(!open);};
 useLayoutEffect(()=>{
  if(!open||!button.current)return;
  const r=button.current.getBoundingClientRect(),w=280,h=320;
  const up=r.bottom+h+8>innerHeight;
  // The month grows out of the field: it starts as a field-wide strip on the field's side.
  setPos({left:Math.max(8,Math.min(r.left,innerWidth-w-8)),top:up?Math.max(8,r.top-h-6):r.bottom+6,up,cut:Math.max(0,100-r.width/w*100)});
 },[open]);
 useEffect(()=>{
  if(!open)return;
  const away=(e:PointerEvent)=>{const t=e.target as Node;if(!pop.current?.contains(t)&&!button.current?.contains(t))setOpen(false);};
  document.addEventListener('pointerdown',away);return()=>document.removeEventListener('pointerdown',away);
 },[open]);
 return <>
  <button ref={button} id={id} type="button" className="c-dp-field" aria-haspopup="dialog" aria-expanded={open} onClick={toggle}>
   <Calendar size={14}/><span>{label(value,{day:'numeric',month:'short',year:'numeric'})}</span>
  </button>
  {typeof document!=='undefined'&&createPortal(<AnimatePresence>{open&&pos&&<motion.div ref={pop} className="c-dp-pop" role="dialog" aria-label="Choose a date" style={{top:pos.top,left:pos.left}}
   onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();setOpen(false);button.current?.focus();}}}
   initial={still?{opacity:0}:{opacity:0,clipPath:pos.up?`inset(86% ${pos.cut}% 0% 0% round 14px)`:`inset(0% ${pos.cut}% 86% 0% round 14px)`}} animate={{opacity:1,clipPath:'inset(-12% -16% -22% -16% round 14px)'}}
   exit={still?{opacity:0}:{opacity:0,clipPath:pos.up?`inset(70% ${pos.cut}% 0% 0% round 14px)`:`inset(0% ${pos.cut}% 70% 0% round 14px)`,transition:{duration:.16,ease:[.4,0,1,1]}}} transition={still?{duration:0}:{...GROW,opacity:{duration:.07}}}>
   <motion.div initial={still?false:{opacity:0,x:-10,y:pos.up?14:-14}} animate={{opacity:1,x:0,y:0}} transition={still?{duration:0}:ARRIVE}>
   <MonthGrid month={month} onMonth={setMonth} value={value} min={min} max={max} autoFocus onPick={d=>{onChange(d);setOpen(false);button.current?.focus();}}/>
   <div className="c-dp-foot"><button type="button" className="c-dp-today" disabled={(!!min&&today()<min)||(!!max&&today()>max)} onClick={()=>{onChange(today());setOpen(false);}}>Today</button></div>
   </motion.div>
  </motion.div>}</AnimatePresence>,button.current?.closest('dialog')??document.body)}
 </>;
}

/** Picks a period on one month: the first click sets the start, the second the end. */
export function RangeCalendar({start,end,max,onChange}:{start:string;end:string;max?:string;onChange:(start:string,end:string)=>void}){
 const [month,setMonth]=useState(end.slice(0,7)),[from,setFrom]=useState<string|null>(null);
 const pick=(d:string)=>{if(from===null){setFrom(d);onChange(d,d);}else{const [a,b]=d<from?[d,from]:[from,d];setFrom(null);onChange(a,b);}};
 return <div className="c-dp-range">
  <MonthGrid month={month} onMonth={setMonth} range={{start,end}} max={max} onPick={pick}/>
  <p className="c-dp-hint">{from?'Now pick the last day.':`${label(start,{day:'numeric',month:'short'})} to ${label(end,{day:'numeric',month:'short',year:'numeric'})}`}</p>
 </div>;
}
