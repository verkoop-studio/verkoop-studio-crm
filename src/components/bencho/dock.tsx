// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
// Adapted from Bencho's dock (https://bencho.dev/blocks/dock), MIT: see components/bencho/LICENSE.
// The falloff, the magnification and the easing are Bencho's; the dock is turned on its side, reads the pointer's
// place between items instead of the nearest index, and is laid over the caller's own bar and buttons.

import {useEffect,useRef} from 'react';
import {useReducedMotion} from 'motion/react';
import './tokens.css';
import './dock.css';

/* Bencho's numbers: what the glyph under the pointer grows to, how many neighbours either
   side feel it, and the dock's own pitch (a 44px item and a 12px gap) for a bar of one. */
const MAGNIFY=1.32,SPREAD=2,PITCH=56;

/**
 * Turns a column of buttons into a dock: the glyphs swell toward the pointer, the nearest
 * most and its neighbours less, and ease back when the pointer leaves.
 *
 * Put the returned ref on the bar. Inside it:
 *   - `data-dock` marks each thing in the column, in order. It is the hit target and it never
 *     moves or grows, so what is under the pointer is always what a press reaches.
 *   - `.bn-dock-glyph` inside one is the part that swells, from its own centre. Add
 *     `.bn-dock-ink` for Bencho's ink at its three strengths (resting, beside, under).
 *   - `.bn-dock-ride` is anything that should keep the glyph company without growing: a
 *     current-page plate, a badge, or a `data-dock` divider with no glyph of its own.
 *
 * Swollen glyphs take more room, so the rest of the column is pushed apart by exactly what
 * they gained and the gaps stay even; the point under the pointer is the one that stays put.
 *
 * The scale falls off as a raised cosine over the reach, as Bencho's does, measured along
 * the bar in items. Nothing is animated here: each frame the pointer moves, a scale and an
 * offset are written as custom properties and Bencho's 420ms curve carries the glyphs there,
 * so there is no loop to stop and nothing runs while the pointer is still. Only transforms
 * change. It is off for touch, below `media`, with reduced motion, and while anything inside
 * the bar matches `quiet` (an open menu, say); the bar carries `data-bn-dock` while it is on.
 */
export function useDock<T extends HTMLElement=HTMLElement>(on:boolean,{magnify=MAGNIFY,spread=SPREAD,media,quiet}:{
 magnify?:number;spread?:number;media?:string;quiet?:string;
}={}){
 const bar=useRef<T>(null);
 const still=useReducedMotion()??false;
 useEffect(()=>{
  const el=bar.current;
  if(!el||!on||still)return;
  const fine=window.matchMedia(`(hover:hover) and (pointer:fine)${media?` and ${media}`:''}`);
  const reach=spread+1;
  let at:{x:number;y:number}|null=null,frame=0;
  const parts=()=>[...el.querySelectorAll<HTMLElement>('[data-dock]')];
  const rest=(list:HTMLElement[])=>{for(const it of list){it.style.removeProperty('--bn-dock-s');it.style.removeProperty('--bn-dock-y');it.removeAttribute('data-near');}};

  const draw=()=>{
   frame=0;
   const list=parts(),box=el.getBoundingClientRect();
   /* the bar reads the pointer, the items do not: one place along the column, or none */
   const p=at&&fine.matches&&at.x>=box.left&&at.x<=box.right&&!(quiet&&el.querySelector(quiet))?at.y:null;
   if(p===null){rest(list);return;}
   /* every read before any write */
   const row=list.map(it=>{const b=it.getBoundingClientRect(),g=it.querySelector<HTMLElement>('.bn-dock-glyph');return{it,c:b.top+b.height/2,tall:b.height,size:g?g.offsetHeight:0};})
    .filter(r=>r.tall>0).sort((a,b)=>a.c-b.c);
   if(!row.length)return;
   const grow=row.filter(r=>r.size>0);
   let pitch=Infinity;
   for(let i=1;i<grow.length;i++)pitch=Math.min(pitch,grow[i].c-grow[i-1].c);
   if(!(pitch>0&&pitch<Infinity))pitch=PITCH;
   /* 1 under the pointer, easing to 0 at the edge of the reach, flat zero past it. `mid` is
      where each glyph's centre lands once everything before it has taken its extra room. */
   let run=0;
   const set=row.map(r=>{
    const d=Math.abs(r.c-p)/pitch,f=r.size&&d<reach?(1+Math.cos(Math.PI*d/reach))/2:0,more=(magnify-1)*f*r.size,mid=run+more/2;
    run+=more;
    return{...r,d,f,mid};
   });
   /* the same measure at the pointer, so the column parts around it and not around its top */
   let here=set[0].mid;
   for(let i=0;i<set.length;i++){
    const a=set[i],b=set[i+1];
    if(!b||p<=a.c){here=a.mid;break;}
    if(p<b.c){here=a.mid+(b.mid-a.mid)*(p-a.c)/(b.c-a.c);break;}
   }
   for(const r of set){
    r.it.style.setProperty('--bn-dock-s',(1+(magnify-1)*r.f).toFixed(4));
    r.it.style.setProperty('--bn-dock-y',`${(r.mid-here).toFixed(2)}px`);
    const near=!r.size?null:r.d<=.5?'0':r.d<=1.5?'1':null;
    if(near===null)r.it.removeAttribute('data-near');
    else if(r.it.getAttribute('data-near')!==near)r.it.setAttribute('data-near',near);
   }
  };
  const ask=()=>{if(!frame)frame=requestAnimationFrame(draw);};
  const move=(e:PointerEvent)=>{if(e.pointerType==='touch')return;at={x:e.clientX,y:e.clientY};ask();};
  const leave=()=>{if(at){at=null;ask();}};
  /* arriving by keyboard swells the item the focus is on, as pointing at it would */
  const focus=(e:FocusEvent)=>{
   const to=e.target as HTMLElement,it=to.closest<HTMLElement>('[data-dock]');
   if(!it||!to.matches(':focus-visible'))return;
   const b=it.getBoundingClientRect();
   at={x:b.left+b.width/2,y:b.top+b.height/2};ask();
  };
  const sync=()=>{el.toggleAttribute('data-bn-dock',fine.matches);ask();};
  /* capture, as Bencho's bar listens: an item that stops a press must not stop the dock */
  el.addEventListener('pointermove',move,{capture:true,passive:true});
  el.addEventListener('pointerdown',move,{capture:true,passive:true});
  el.addEventListener('pointerleave',leave);
  el.addEventListener('focusin',focus);
  el.addEventListener('focusout',leave);
  el.addEventListener('click',ask);
  el.addEventListener('scroll',ask,{capture:true,passive:true});
  fine.addEventListener('change',sync);
  sync();
  return()=>{
   el.removeEventListener('pointermove',move,{capture:true});
   el.removeEventListener('pointerdown',move,{capture:true});
   el.removeEventListener('pointerleave',leave);
   el.removeEventListener('focusin',focus);
   el.removeEventListener('focusout',leave);
   el.removeEventListener('click',ask);
   el.removeEventListener('scroll',ask,{capture:true});
   fine.removeEventListener('change',sync);
   cancelAnimationFrame(frame);
   el.removeAttribute('data-bn-dock');
   rest(parts());
  };
 },[on,still,magnify,spread,media,quiet]);
 return bar;
}

/** Bencho's seek lens, for a dock's search button: the same glyph the Seek field wears. */
export function DockLens({className=''}:{className?:string}){
 return <span className={`bn-dock-glyph bn-dock-lens ${className}`} aria-hidden="true">
  <svg viewBox="0 0 18 18"><circle cx="7.6" cy="7.6" r="5.4"/><path d="M11.6 11.6 L15.4 15.4"/></svg>
 </span>;
}
