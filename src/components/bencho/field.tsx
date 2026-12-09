'use client';
// Adapted from Bencho's label input (https://bencho.dev/blocks/label-input), MIT: see components/bencho/LICENSE.
// Generalised from one email box to any input, textarea or select, at any width, in the dashboard's colours.

import {Children,cloneElement,isValidElement,useLayoutEffect,useRef,useState} from 'react';
import {ChevronDown,ChevronUp} from '@/components/kit/icons';
import {useTranslate} from '@/hooks/use-language';
import './tokens.css';
import './field.css';

/**
 * A field whose label is its placeholder until you are in it. On focus the label lifts
 * into the top edge with a small hop along its letters, the outline darkens in place and
 * the top line parts under the label from its middle outward. Filled, it stays up.
 *
 * Wraps the control it labels, so a form keeps its own input, value and handlers:
 *   <Field label="Business name"><input value={name} onChange={…}/></Field>
 *
 * The outline is drawn, not bordered, so it can open a notch exactly the label's width.
 * Up or down is decided in CSS (focus, :placeholder-shown, or a control that always shows a
 * value, like a select or a date), so a value set from code lifts the label too.
 */
const S=.78;          // the lifted label's size against its resting one
const IN=.75;         // half a stroke, so none of it is clipped by the svg's edge
const ALWAYS_UP=new Set(['date','time','datetime-local','month','week','color','file']);

export function Field({label,children,hint,optional,up,after,className='',corner=12}:{
 label:string;children:React.ReactElement;hint?:React.ReactNode;optional?:boolean;className?:string;corner?:number;
 /** the control always shows a value (a date button, a picker): the label stays on the edge */
 up?:boolean;
 /** something that sits inside the field at its right end, like a show-password eye */
 after?:React.ReactNode;
}){
 const box=useRef<HTMLSpanElement>(null),lab=useRef<HTMLSpanElement>(null);
 const shown=useTranslate()(label);
 const [size,setSize]=useState({w:0,h:0,lw:0});
 useLayoutEffect(()=>{
  const b=box.current,l=lab.current;if(!b||!l)return;
  const measure=()=>setSize(s=>{const n={w:b.offsetWidth,h:b.offsetHeight,lw:l.offsetWidth};return n.w===s.w&&n.h===s.h&&n.lw===s.lw?s:n;});
  measure();
  const ro=new ResizeObserver(measure);ro.observe(b);ro.observe(l);
  return()=>ro.disconnect();
 },[shown,optional]);

 /* Step the number the way its own arrows would (min, max and step respected), then tell React. The figure
    rolls like Bencho's rolling counter (https://bencho.dev/blocks/rolling-counter): going up, the old value
    rolls up and out with a smear and the new one rolls in from below with a small overshoot; going down, the
    other way. With reduced motion it simply changes. */
 const nudge=(d:number)=>{
  const el=box.current?.querySelector('input');if(!el||el.disabled||el.readOnly)return;
  const step=()=>{try{if(d>0)el.stepUp();else el.stepDown();}catch{return;}el.dispatchEvent(new Event('input',{bubbles:true}));};
  el.focus();
  if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||!el.animate){step();return;}
  el.getAnimations().forEach(a=>a.finish());
  const up=d>0?-1:1;
  const out=el.animate([{transform:'translateY(0)',filter:'blur(0)',opacity:1},{transform:`translateY(${up*7}px)`,filter:'blur(2px)',opacity:0}],{duration:90,easing:'cubic-bezier(.4,0,1,1)'});
  out.onfinish=()=>{step();el.animate([{transform:`translateY(${-up*9}px)`,filter:'blur(2px)',opacity:0},{transform:'translateY(0)',filter:'blur(0)',opacity:1}],{duration:280,easing:'cubic-bezier(.3,1.35,.4,1)'});};
 };
 const child=Children.only(children);
 const tag=isValidElement(child)&&typeof child.type==='string'?child.type:'input';
 const props=(isValidElement(child)?child.props:{}) as {placeholder?:string;type?:string};
 const marked=isValidElement(child)&&typeof child.type!=='string'&&!!(child.type as {fieldUp?:boolean}).fieldUp;
 // A number gets its own small up/down pair in place of the browser's spinner.
 const number=tag==='input'&&props.type==='number',tail=after??(number?<span className="c-field-step">
  <button type="button" tabIndex={-1} aria-label="Increase" onPointerDown={e=>e.preventDefault()} onClick={()=>nudge(1)}><ChevronUp size={12}/></button>
  <button type="button" tabIndex={-1} aria-label="Decrease" onPointerDown={e=>e.preventDefault()} onClick={()=>nudge(-1)}><ChevronDown size={12}/></button>
 </span>:null);
 const kind=up||marked||tag==='select'||ALWAYS_UP.has(props.type??'')?'up':tag==='textarea'?'area':'line';
 // Lifting on "filled" reads :placeholder-shown, which needs a placeholder to exist.
 const native=isValidElement(child)&&typeof child.type==='string';
 const control=kind!=='up'&&native&&!props.placeholder?cloneElement(child as React.ReactElement<{placeholder?:string}>,{placeholder:' '}):child;

 // Where the label sits, and the gap it leaves: never inside the corner's curve.
 const {w:W,h:H,lw}=size,r=Math.min(corner,H/2||corner),lx=Math.max(14,r+4);
 const x0=Math.max(r*.6,lx-5),x1=lx+lw*S+5,a=r-IN,R=W-IN,B=H-IN,mid=W/2,nm=(x0+x1)/2;
 const right=`M${x1},${IN} L${W-r},${IN} A${a},${a} 0 0 1 ${R},${r} L${R},${H-r} A${a},${a} 0 0 1 ${W-r},${B} L${mid},${B}`;
 const left=`M${x0},${IN} L${r},${IN} A${a},${a} 0 0 0 ${IN},${r} L${IN},${H-r} A${a},${a} 0 0 0 ${r},${B} L${mid},${B}`;

 return <label className={`c-field ${className}`} data-kind={kind}>
  <span ref={box} className="c-field-box" style={{'--f-x':`${lx}px`,borderRadius:r} as React.CSSProperties}>
   {W>0&&<svg className="c-field-ring" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
    <path d={right}/><path d={left}/>
    <path className="c-field-gap" d={`M${nm},${IN} L${x0},${IN}`} pathLength={1}/>
    <path className="c-field-gap" d={`M${nm},${IN} L${x1},${IN}`} pathLength={1}/>
   </svg>}
   {control}
   <span ref={lab} className="c-field-label">
    {[...shown].map((ch,i)=><span key={i} style={{'--i':i} as React.CSSProperties}>{ch}</span>)}
    {optional&&<em>optional</em>}
   </span>
   {tail&&<span className="c-field-after">{tail}</span>}
  </span>
  {hint&&<small className="c-field-hint">{hint}</small>}
 </label>;
}
