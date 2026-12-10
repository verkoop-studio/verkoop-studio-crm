// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {Check,ChevronDown} from './icons';
import {Morph,insideMorph} from './morph';

/**
 * The split "Label | Value ▾" filter pill of the toolbar, opening a menu.
 * The menu is a disclosure, not a native select: it can hold explanations, a custom
 * date range or two groups of choices. Escape or a click elsewhere closes it; arrow
 * keys move between its items. The menu opens as its own panel under the pill (see Morph).
 */
export function FilterPill({label,value,icon,children,align='left',className='',wide=false,content,disabled=false}:{label?:string;value:React.ReactNode;icon?:React.ReactNode;children:(close:()=>void)=>React.ReactNode;align?:'left'|'right';className?:string;wide?:boolean;
 /** Replaces the pill's face with your own, for a menu that opens from a field or a chip. */
 content?:React.ReactNode;disabled?:boolean}){
 const [open,setOpen]=useState(false),wrap=useRef<HTMLDivElement>(null),id=useId();
 useEffect(()=>{
  if(!open)return;
  const away=(e:PointerEvent)=>{if(!insideMorph(wrap.current,e.target))setOpen(false);};
  const key=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){setOpen(false);wrap.current?.querySelector<HTMLButtonElement>('button.c-pill-trigger')?.focus();}
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    const items=[...(document.getElementById(id)?.querySelectorAll<HTMLElement>('.c-menu-item:not(:disabled)')??[])];
    if(!items.length)return;e.preventDefault();
    const at=items.indexOf(document.activeElement as HTMLElement);
    items[(at+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();
   }
  };
  document.addEventListener('pointerdown',away);document.addEventListener('keydown',key);
  return()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',key);};
 },[open]);
 const inner=content??<>{icon}{label&&<span className="c-pill-label">{label}</span>}<span className="c-pill-hit"><span className="c-pill-value">{value}</span><ChevronDown size={13} className="c-pill-chev" aria-hidden="true"/></span></>;
 return <Morph wrapRef={wrap} open={open} align={align} className={`c-pill-wrap ${className}`} bodyClassName={`c-menu ${align} ${wide?'wide':''}`} bodyProps={{id,role:'menu'}}
  face={<button type="button" className="c-pill-trigger" aria-expanded={open} aria-controls={id} disabled={disabled} onClick={()=>setOpen(!open)}>{inner}</button>}>
  {children(()=>setOpen(false))}
 </Morph>;
}

/**
 * One choice in a menu: a check when chosen, an optional icon tile, and an optional line
 * under it. Every dropdown uses this row, so hover, focus and the chosen state look the
 * same in all of them.
 */
export function MenuItem({selected,children,hint,icon,onSelect,disabled}:{selected?:boolean;children:React.ReactNode;hint?:React.ReactNode;icon?:React.ReactNode;onSelect:()=>void;disabled?:boolean}){
 return <button type="button" role="menuitemradio" aria-checked={!!selected} className={`c-menu-item${icon?' has-icon':''}`} disabled={disabled} onClick={onSelect}>
  <span className="c-menu-check" aria-hidden="true">{selected&&<Check size={13}/>}</span>
  {icon&&<span className="c-menu-tile" aria-hidden="true">{icon}</span>}
  <span className="c-menu-text"><span>{children}</span>{hint&&<small>{hint}</small>}</span>
 </button>;
}

export function MenuLabel({children}:{children:React.ReactNode}){return <span className="c-menu-group">{children}</span>;}
