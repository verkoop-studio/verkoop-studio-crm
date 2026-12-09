// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
import {Children,Fragment,isValidElement,useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {AnimatePresence,motion,useReducedMotion} from 'motion/react';
import {Check,ChevronDown} from './icons';
import {ARRIVE,GROW} from './morph';

/**
 * A drop-down for forms and filters, in place of the browser's own <select>, so it opens like every
 * other menu in the dashboard: a separate panel a gap under the control, revealed from its top edge
 * on the shared spring, with its rows arriving a beat later. Above the control instead when there is
 * no room below.
 *
 * It takes the same props as a <select> (value, onChange with e.target.value, disabled, aria-label)
 * and the same <option> and <optgroup> children, so a form swaps one for the other. Keyboard: the
 * arrow keys move, Enter or Space picks, Escape closes, a letter jumps to the next row starting with it.
 * The panel is portalled with fixed coordinates, so a card or dialog that clips never cuts it off.
 * A long list (time zones) takes search: a box at the top of the panel narrows the rows as you type, and the
 * arrow keys and Enter work from the box.
 * `mark` puts a logo, flag or picture before each option, and before the chosen one on the control.
 */
type Opt={value:string;label:string;disabled?:boolean;group?:string};
type Props={value?:string|number;onChange?:(e:{target:{value:string};currentTarget:{value:string}})=>void;disabled?:boolean;children?:React.ReactNode;className?:string;id?:string;'aria-label'?:string;search?:string;mark?:(value:string)=>React.ReactNode};

function read(children:React.ReactNode,group?:string,out:Opt[]=[]){
 Children.forEach(children,c=>{
  if(!isValidElement(c))return;
  const p=c.props as {value?:string|number;children?:React.ReactNode;disabled?:boolean;label?:string};
  if(c.type===Fragment)read(p.children,group,out);
  else if(c.type==='optgroup')read(p.children,p.label,out);
  else if(c.type==='option'){
   const text=Children.toArray(p.children).filter(x=>typeof x==='string'||typeof x==='number').join('');
   out.push({value:String(p.value??text),label:text,disabled:p.disabled,group});
  }
 });
 return out;
}

// letters and digits only, so "new york" finds "America › New York"
const norm=(t:string)=>t.toLowerCase().replace(/[^a-z0-9]+/g,'');
export function Select({value,onChange,disabled,children,className='',id,'aria-label':label,search,mark}:Props){
 const still=useReducedMotion()??false,list=useId(),all=read(children),v=value==null?'':String(value);
 const [q,setQ]=useState(''),finder=useRef<HTMLInputElement>(null);
 const opts=search&&q.trim()?all.filter(o=>norm(o.label+' '+o.value).includes(norm(q))):all;
 const chosen=all.find(o=>o.value===v)??all[0];
 const [open,setOpen]=useState(false),[at,setAt]=useState(-1),[pos,setPos]=useState<{top:number;left:number;width:number;up:boolean;max:number}|null>(null);
 const btn=useRef<HTMLButtonElement>(null),pop=useRef<HTMLDivElement>(null);
 const pick=(o:Opt)=>{if(o.disabled)return;setOpen(false);btn.current?.focus();if(o.value!==v)onChange?.({target:{value:o.value},currentTarget:{value:o.value}});};
 const show=(from?:number)=>{if(disabled)return;setQ('');setAt(from??Math.max(0,all.findIndex(o=>o.value===v)));setOpen(true);};
 // with search, the box takes the keys as soon as the panel is open
 useEffect(()=>{if(open&&search)requestAnimationFrame(()=>finder.current?.focus({preventScroll:true}));},[open,search]);

 useLayoutEffect(()=>{
  if(!open||!btn.current)return;
  const r=btn.current.getBoundingClientRect(),below=innerHeight-r.bottom-16,above=r.top-16,up=below<220&&above>below;
  setPos({left:Math.max(8,Math.min(r.left,innerWidth-Math.max(r.width,200)-8)),width:r.width,up,top:up?r.top-8:r.bottom+8,max:Math.max(160,Math.min(360,up?above:below))});
 },[open]);
 useEffect(()=>{
  if(!open)return;
  const away=(e:PointerEvent)=>{const t=e.target as Node;if(!pop.current?.contains(t)&&!btn.current?.contains(t))setOpen(false);};
  const moved=(e:Event)=>{if(!pop.current?.contains(e.target as Node))setOpen(false);};
  document.addEventListener('pointerdown',away);window.addEventListener('scroll',moved,true);window.addEventListener('resize',moved);
  return()=>{document.removeEventListener('pointerdown',away);window.removeEventListener('scroll',moved,true);window.removeEventListener('resize',moved);};
 },[open]);
 useEffect(()=>{if(open&&at>=0)pop.current?.querySelector<HTMLElement>(`[data-i="${at}"]`)?.scrollIntoView({block:'nearest'});},[open,at]);

 const step=(d:number)=>{if(!opts.length)return;let i=at;for(let n=0;n<opts.length;n++){i=(i+d+opts.length)%opts.length;if(!opts[i].disabled)break;}setAt(i);};
 const key=(e:React.KeyboardEvent)=>{
  if(!open){if(['ArrowDown','ArrowUp','Enter',' '].includes(e.key)){e.preventDefault();show();}return;}
  if(e.key==='ArrowDown'){e.preventDefault();step(1);}
  else if(e.key==='ArrowUp'){e.preventDefault();step(-1);}
  else if(e.key==='Home'){e.preventDefault();setAt(opts.findIndex(o=>!o.disabled));}
  else if(e.key==='End'){e.preventDefault();for(let i=opts.length-1;i>=0;i--)if(!opts[i].disabled){setAt(i);break;}}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(opts[at])pick(opts[at]);}
  else if(e.key==='Escape'||e.key==='Tab'){if(e.key==='Escape')e.preventDefault();setOpen(false);}
  else if(e.key.length===1&&!search){const k=e.key.toLowerCase(),n=opts.length;for(let d=1;d<=n;d++){const i=(at+d)%n;if(!opts[i].disabled&&opts[i].label.toLowerCase().startsWith(k)){setAt(i);break;}}}
 };
 const shut=pos?.up?'inset(100% -40px -24px -40px round 12px)':'inset(-24px -40px 100% -40px round 12px)',wide='inset(-24px -40px -60px -40px round 12px)';

 return <>
  <button ref={btn} id={id} type="button" className={`c-sel ${className}`} disabled={disabled} aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={open?list:undefined}
   aria-activedescendant={open&&at>=0?`${list}-${at}`:undefined} onClick={()=>open?setOpen(false):show()} onKeyDown={key} data-open={open||undefined}>
   {mark&&chosen&&<Lead>{mark(chosen.value)}</Lead>}<span className="c-sel-text">{chosen?.label??''}</span><ChevronDown size={14} className="c-sel-chev" aria-hidden="true"/>
  </button>
  {typeof document!=='undefined'&&createPortal(<AnimatePresence>{open&&pos&&<motion.div ref={pop} className="c-sel-pop" data-up={pos.up||undefined}
   style={{left:pos.left,minWidth:Math.max(pos.width,180),maxHeight:pos.max,...(pos.up?{bottom:innerHeight-pos.top}:{top:pos.top})}}
   initial={still?{opacity:0}:{opacity:0,y:pos.up?10:-10,clipPath:shut}} animate={{opacity:1,y:0,clipPath:wide}}
   exit={still?{opacity:0}:{opacity:0,y:pos.up?6:-6,clipPath:shut,transition:{duration:.16,ease:[.4,0,1,1]}}} transition={still?{duration:0}:{...GROW,opacity:{duration:.08}}}>
   {search&&<div className="c-sel-search"><input ref={finder} type="search" value={q} placeholder={search} aria-label={search} aria-controls={list} aria-activedescendant={at>=0?`${list}-${at}`:undefined}
    onChange={e=>{setQ(e.target.value);setAt(0);}} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();setOpen(false);btn.current?.focus();return;}if([' ','Home','End'].includes(e.key))return;key(e);}}/></div>}
   {search&&!opts.length&&<p className="c-sel-none">Nothing matches “{q}”.</p>}
   <motion.div id={list} role="listbox" aria-label={label} className="c-sel-list"
    initial={still?false:{opacity:0,x:-10,y:pos.up?14:-14}} animate={{opacity:1,x:0,y:0}} transition={still?{duration:0}:ARRIVE}>
    {opts.map((o,i)=>{const head=o.group&&o.group!==opts[i-1]?.group?o.group:null,on=o.value===v;
     return <Fragment key={`${o.group??''}|${o.value}|${i}`}>
      {head&&<div className="c-sel-group" role="presentation">{head}</div>}
      <div id={`${list}-${i}`} data-i={i} role="option" aria-selected={on} aria-disabled={o.disabled||undefined} className="c-sel-opt" data-at={i===at||undefined}
       onPointerMove={()=>{if(!o.disabled&&at!==i)setAt(i);}} onClick={()=>pick(o)}>
       <span className="c-sel-mark" aria-hidden="true">{on&&<Check size={14}/>}</span>{mark&&<span className="c-sel-lead" aria-hidden="true">{mark(o.value)}</span>}<span className="c-sel-label">{o.label}</span>
      </div>
     </Fragment>;})}
   </motion.div>
  </motion.div>}</AnimatePresence>,btn.current?.closest('dialog')??document.body)}
 </>;
}
/* Field (components/bencho/field) keeps its label on the edge for a control that always shows a value. */
(Select as unknown as {fieldUp:boolean}).fieldUp=true;
// the logo, flag or picture before a label; nothing when the option has none
function Lead({children}:{children:React.ReactNode}){return children?<span className="c-sel-lead" aria-hidden="true">{children}</span>:null;}
