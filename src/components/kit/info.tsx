// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
import {useCallback,useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Info as InfoIcon} from './icons';
import {explain} from './glossary';

/**
 * The small (i) beside a label: what the thing is, in two or three plain sentences, for someone who
 * has never used an ads dashboard.
 *
 * The card is the calendar's hover card: frosted, rounded, springing out of the button. Pointing
 * opens it after a short pause, so sweeping the mouse across a row of (i)s does not flash a card at
 * each one; keyboard focus opens it at once, and a click or tap pins it open, which is how it works
 * on a phone. Escape, a click elsewhere or scrolling closes it. It is portalled to <body> with fixed
 * coordinates, so a table or card that clips its overflow never cuts it off (from inside a modal
 * <dialog> it is portalled into that dialog instead: a modal is drawn above the whole page, so a
 * card left on <body> would open behind it); it sits above the
 * button, or below when there is no room above. Like a dropdown, it opens from the button's left
 * edge toward the right, inside the page's own column, so it never covers the sidebar; it lines up
 * with the button's right edge instead when there is no room on the right.
 *
 * It is always a sibling of the control it explains, never inside it: a button inside a sort button
 * or a table row would fire both.
 */
const GAP=10,MARGIN=12,PAUSE=260;

export function Info({label,children,text,className=''}:{label:string;children:React.ReactNode;text?:string;className?:string}){
 const id=useId(),button=useRef<HTMLButtonElement>(null),card=useRef<HTMLDivElement>(null);
 const [open,setOpen]=useState(false),[pinned,setPinned]=useState(false),[host,setHost]=useState<Element|null>(null);
 const closing=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const show=useCallback((after=0)=>{
  const go=()=>{setHost(button.current?.closest('dialog')??document.body);setOpen(true);};
  clearTimeout(closing.current);if(after)closing.current=setTimeout(go,after);else go();
 },[]);
 const hide=useCallback((now=false)=>{clearTimeout(closing.current);if(now){setOpen(false);setPinned(false);return;}closing.current=setTimeout(()=>{setOpen(false);setPinned(false);},140);},[]);
 useEffect(()=>()=>clearTimeout(closing.current),[]);

 // Place the card once it has rendered, so its real size decides above or below. Written straight
 // to the element: the position is not state anything else reads.
 useLayoutEffect(()=>{
  const b=button.current?.getBoundingClientRect(),c=card.current;
  if(!open||!b||!c)return;
  const w=c.offsetWidth,h=c.offsetHeight;
  // where "fixed" starts from: the window, except inside a dialog that is still easing in
  const zero=c.getBoundingClientRect(),ox=zero.left,oy=zero.top;
  const box=button.current?.closest('dialog,main')?.getBoundingClientRect(),lo=Math.max(MARGIN,box?box.left+MARGIN:MARGIN),hi=Math.min(window.innerWidth,box?box.right:window.innerWidth)-MARGIN;
  const centre=b.left+b.width/2,start=b.left-4,left=Math.max(lo,start+w<=hi?start:Math.min(b.right+4,hi)-w);
  const below=b.top-GAP-h<MARGIN;
  c.style.top=`${(below?b.bottom+GAP:b.top-GAP-h)-oy}px`;
  c.style.left=`${left-ox}px`;
  c.style.transformOrigin=`${centre-left}px ${below?'0':'100%'}`;
  // It grows out of the button like a dropdown: the reveal starts as a button-sized box at the edge nearest it.
  const x=centre-left,r=Math.max(0,x-b.width/2),l=Math.max(0,w-x-b.width/2);
  c.style.setProperty('--grow-from',below?`inset(0 ${l}px ${h-b.height}px ${r}px round 12px)`:`inset(${h-b.height}px ${l}px 0 ${r}px round 12px)`);
  c.style.setProperty('--kick-y',below?'-14px':'14px');
  c.classList.add('placed');
 },[open]);

 useEffect(()=>{
  if(!open)return;
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){hide(true);button.current?.focus();}};
  const away=(e:PointerEvent)=>{const t=e.target as Node;if(!button.current?.contains(t)&&!card.current?.contains(t))hide(true);};
  const moved=()=>hide(true);
  window.addEventListener('keydown',key);
  window.addEventListener('pointerdown',away,true);
  window.addEventListener('scroll',moved,true);
  window.addEventListener('resize',moved);
  return()=>{window.removeEventListener('keydown',key);window.removeEventListener('pointerdown',away,true);window.removeEventListener('scroll',moved,true);window.removeEventListener('resize',moved);};
 },[open,hide]);

 return <>
  <button ref={button} type="button" className={`c-info ${text?'with-text':''} ${open?'open':''} ${className}`}
   aria-label={text?undefined:`What is ${label}?`} aria-expanded={open} aria-describedby={open?id:undefined}
   onPointerEnter={e=>{if(e.pointerType==='mouse'&&!e.buttons)show(open?0:PAUSE);}}
   onPointerLeave={e=>{if(e.pointerType==='mouse'&&!pinned)hide();}}
   onFocus={()=>show()} onBlur={()=>{if(!pinned)hide();}}
   onClick={e=>{e.stopPropagation();e.preventDefault();if(pinned){hide(true);}else{setPinned(true);show();}}}>
   <InfoIcon size={text?14:13} aria-hidden="true"/>{text&&<span>{text}</span>}
  </button>
  {open&&typeof document!=='undefined'&&createPortal(
   <div ref={card} id={id} role="tooltip" className="c-info-card" style={{top:0,left:0}}
    onPointerEnter={()=>show()} onPointerLeave={()=>{if(!pinned)hide();}}>
    <strong>{label}</strong>
    <div>{children}</div>
   </div>,host??document.body)}
 </>;
}

/** An (i) for a term from the glossary, or nothing when the glossary has no entry for it. */
export function InfoFor({term,label}:{term:string;label?:string}){
 const text=explain(term);
 return text?<Info label={label??term}>{text}</Info>:null;
}

/** A label followed by its (i): "CTR (i)". */
export function Term({term,children}:{term:string;children?:React.ReactNode}){
 return <span className="c-term">{children??term}<InfoFor term={term}/></span>;
}

/**
 * A card's method note ("how this is counted"): one quiet (i) that opens the explanation, instead of a paragraph
 * under every table. It sits beside the card's title: the note finds the heading of the card it is in and puts
 * its (i) there, so no row is spent on a lone icon. A note outside any titled card stays where it is written.
 */
const useIsoLayout=typeof window==='undefined'?useEffect:useLayoutEffect;
export function Foot({children,label='How this is counted',className=''}:{children:React.ReactNode;label?:string;className?:string}){
 // The (i) goes into a span of its own, appended to the title. React never manages that span, so a title whose
 // text React rewrites (switching pages swaps a heading's text wholesale) cannot take the icon's node with it.
 const spot=useRef<HTMLSpanElement>(null),[host,setHost]=useState<HTMLSpanElement|null>(null);
 useIsoLayout(()=>{
  if(className.includes('inline'))return;
  const card=spot.current?.closest('.st-row,.c-card,.pf-detail-section,dialog,section');
  const title=card?.querySelector('.st-row-name strong,.c-card-head h2,.c-card-head h3,.c-card-head .c-th,h2,h3')??spot.current?.closest('.c-shell')?.querySelector('.c-head h1');
  if(!title)return;
  const el=document.createElement('span');el.className='c-foot-title';title.appendChild(el);setHost(el);
  return()=>{el.remove();setHost(null);};
 },[className]);
 const icon=<Info label={label}>{children}</Info>;
 if(host)return <span ref={spot} hidden>{createPortal(icon,host)}</span>;
 return <div className={`c-foot-note ${className}`}><span ref={spot} hidden/>{icon}</div>;
}
