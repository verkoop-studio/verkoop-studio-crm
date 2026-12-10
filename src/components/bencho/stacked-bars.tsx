// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
// Adapted from Bencho's stacked bars (https://bencho.dev/blocks/stacked-bars), MIT: see components/bencho/LICENSE.
// The ring, the gliding tooltip, the Day / Week thumb, the popping total and the grow-in are Bencho's; the data is the caller's, the chart fills its card, and the under-bars are gone.

import {useEffect,useId,useRef,useState,type CSSProperties} from 'react';
import {animate,motion,useMotionValue,useReducedMotion,type MotionValue} from 'motion/react';
import './tokens.css';
import './stacked-bars.css';
import {GLIDE,useSeen,useWidth} from './use-chart';

/**
 * A stack of parts for every day, or just one bar a day when there is a single series.
 *
 * Run along it (pointer, touch or the arrow keys): the column under the pointer gets a ring
 * round its whole stack, the rest step back, and one tooltip glides beside it on a spring
 * with the date, the total and what made it up.
 *
 * Day / Week regroups the same days: a week is the sum of its days (Monday to Sunday), and
 * one that is not whole is hatched and says how many days it holds. The bars grow out of
 * the baseline the first time the card is on screen, each a beat after its left neighbour,
 * and the total's digits pop in with them and again whenever the total changes.
 */
export type StackPoint={key:string;label:string;values:number[];partial?:boolean};
export type StackSeries={name:string;color?:string};
type Mode='Day'|'Week';
type Bar={key:string;label:string;short:string;values:number[];note?:string};

const SEG_GAP=2; // air between two parts of a stack
const LIFT=4;    // air between the baseline and the bars
const TIP_W=172;
const MAX_BAR=72;
const DAY_MS=864e5;

const sum=(a:number[])=>a.reduce((s,v)=>s+v,0);
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const dayOf=(key:string)=>/^\d{4}-\d{2}-\d{2}$/.test(key)?Date.parse(key+'T00:00:00Z'):NaN;
const dayText=(ms:number,month=true)=>new Date(ms).toLocaleDateString('en-GB',{day:'numeric',...(month?{month:'short'}:{}),timeZone:'UTC'});

/** The same days as ISO weeks. Null when the keys are not dates, so there is nothing to regroup. */
function weeksOf(points:StackPoint[]):Bar[]|null{
 const out:{monday:number;first:number;last:number;days:number;open:boolean;values:number[]}[]=[];
 for(const p of points){
  const t=dayOf(p.key);
  if(Number.isNaN(t))return null;
  const monday=t-((new Date(t).getUTCDay()+6)%7)*DAY_MS;
  let w=out[out.length-1];
  if(!w||w.monday!==monday){w={monday,first:t,last:t,days:0,open:false,values:[]};out.push(w);}
  w.last=t;w.days++;w.open=w.open||!!p.partial;
  p.values.forEach((v,k)=>{w.values[k]=(w.values[k]??0)+v;});
 }
 return out.map(w=>{
  const oneMonth=new Date(w.first).getUTCMonth()===new Date(w.last).getUTCMonth();
  return {key:new Date(w.monday).toISOString().slice(0,10),short:dayText(w.first),values:w.values,
   label:w.first===w.last?dayText(w.first):`${dayText(w.first,!oneMonth)} – ${dayText(w.last)}`,
   note:w.days<7?`${w.days} of 7 days`:w.open?'so far':undefined};
 });
}

export function StackedBars({title,points,series,format,unit,caption,height=148}:{
 title:string;points:StackPoint[];series:StackSeries[];format:(n:number)=>string;
 /** What the total counts, after the figure: "sessions". */
 unit?:string;caption?:React.ReactNode;height?:number;
}){
 const still=useReducedMotion()??false,id=useId();
 const [choice,setChoice]=useState<Mode|null>(null),[at,setAt]=useState<number|null>(null);
 const [root,seen]=useSeen<HTMLElement>(),[plot,W]=useWidth<HTMLDivElement>();

 /* Day / Week: only when there is more than a week of dated days, and Day only while a
    day still gets a bar wide enough to see */
 const byWeek=points.length>7?weeksOf(points):null;
 const dayFits=!W||points.length*3<=W;
 const mode:Mode=!byWeek?'Day':!dayFits?'Week':choice??(points.length>45?'Week':'Day');
 const bars:Bar[]=mode==='Week'&&byWeek?byWeek:points.map(p=>({key:p.key,label:p.label,short:p.label,values:p.values,note:p.partial?'so far':undefined}));
 const n=bars.length;

 /* geometry: every bar is centred in its share of the width; the gap gives way before a
    bar gets thinner than 3px, and a bar stops widening at MAX_BAR */
 const slot=n?W/n:0;
 const gap=n>1?Math.max(1,Math.min(slot*.4,12,slot-3)):0;
 const bw=Math.max(1,Math.min(MAX_BAR,slot-gap));
 const left=(i:number)=>i*slot+(slot-bw)/2;
 const r=Math.min(bw/2,clamp(bw*.2,2.5,6));
 const totals=bars.map(b=>sum(b.values));
 const maxT=Math.max(0,...totals);
 const scale=maxT?(height-LIFT-2-SEG_GAP*(series.length-1))/maxT:0;
 const layout=bars.map(b=>{
  let y=0;
  const segs=series.map((_,k)=>{
   const v=b.values[k]??0,h=v>0?Math.max(2,v*scale):0,s={bottom:y,h};
   if(h)y+=h+SEG_GAP;
   return s;
  });
  return {segs,top:Math.max(0,y-SEG_GAP)};
 });
 const beat=Math.min(14,420/Math.max(1,n)); // Bencho's 14ms a column, held to its 30 columns' worth

 /* the headline pops in on a change: every character is keyed by a generation, so a new
    total is new elements and each plays one short entrance, left to right */
 const total=sum(points.map(p=>sum(p.values)));
 const [shown,setShown]=useState({total,gen:0});
 if(!Object.is(shown.total,total))setShown({total,gen:shown.gen+1});

 const cur=at!==null&&at<n&&W>0?bars[at]:null;
 const whole=totals.filter((_,i)=>!bars[i].note),mean=whole.length>=3?sum(whole)/whole.length:0;
 const diff=cur&&!cur.note&&mean?(totals[at!]-mean)/mean:null;
 const parts=cur&&series.length>1?cur.values.map((v,k)=>({v,k})).filter(p=>p.v>0).sort((a,b)=>b.v-a.v).slice(0,3):[];

 /* ring and tooltip: placed at once when they appear, glide after */
 const ringX=useMotionValue(0),ringY=useMotionValue(0),ringH=useMotionValue(0),tipX=useMotionValue(0),tipY=useMotionValue(0);
 const tipBox=useRef<HTMLDivElement>(null);
 const was=useRef(false);
 const on=cur!==null,L=on?left(at!):0,up=on&&seen?layout[at!].top:0;
 /* beside the column: right while it fits there, else left */
 const right=L+bw+8,tx=right+TIP_W<=W||L-8-TIP_W<0?Math.max(0,Math.min(W-TIP_W,right)):L-8-TIP_W;
 const y=height-LIFT-up-3,h=up+6;
 /* level with the top of the hovered column, so a short bar keeps its tooltip close; held inside the plot */
 const tipH=tipBox.current?.offsetHeight??72,ty=Math.max(0,Math.min(height-tipH,y-4));
 useEffect(()=>{
  if(!on){was.current=false;return;}
  const go=(mv:MotionValue<number>,v:number)=>{if(!was.current||still)mv.set(v);else animate(mv,v,GLIDE);};
  go(ringX,L-3);go(ringY,y);go(ringH,h);go(tipX,tx);go(tipY,ty);
  was.current=true;
 },[on,L,y,h,tx,ty,still,ringX,ringY,ringH,tipX,tipY]);

 if(!points.length)return null;

 const pick=(e:React.PointerEvent<HTMLDivElement>)=>{
  const b=e.currentTarget.getBoundingClientRect();
  if(!b.width)return;
  setAt(clamp(Math.floor((e.clientX-b.left)/b.width*n),0,n-1));
 };
 const key=(e:React.KeyboardEvent)=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const d=e.key==='ArrowRight'?1:-1;setAt(a=>a===null||a>=n?(d>0?0:n-1):clamp(a+d,0,n-1));}
  else if(e.key==='Home'){e.preventDefault();setAt(0);}
  else if(e.key==='End'){e.preventDefault();setAt(n-1);}
  else if(e.key==='Escape')setAt(null);
 };
 const colour=(k:number)=>({['--c' as string]:series[k]?.color??`var(--stb-c${k%6+1})`}) as CSSProperties;
 /* a few dates under the plot: the first and the last, and what fits between them */
 const marks=Math.min(n,clamp(Math.floor(W/150),2,6));
 const ticks=[...new Set([...Array(marks)].map((_,j)=>marks>1?Math.round(j*(n-1)/(marks-1)):0))];
 /* each under the middle of its bar, except where that would push it past the plot's edge */
 const tick=(i:number):CSSProperties=>{const c=left(i)+bw/2;return c<44?{left:0}:c>W-44?{right:0}:{left:c,transform:'translateX(-50%)'};};

 return <section ref={root} className="c-card bn-stb" data-scrub={cur?'':undefined} data-seen={seen||undefined}
  style={{['--stb-r' as string]:`${r}px`,['--stb-rr' as string]:`${r+3}px`,['--stb-foot' as string]:`${1+LIFT}px`} as CSSProperties}>
  <div className="c-card-head bn-stb-head">
   <h2>{title}</h2>
   {byWeek&&<div className="bn-stb-seg" data-mode={mode} role="group" aria-label="Group by">
    <span className="bn-stb-thumb" aria-hidden="true"/>
    {(['Day','Week'] as const).map(m=><button key={m} type="button" className="bn-stb-tab" aria-pressed={mode===m} disabled={m==='Day'&&!dayFits}
     onClick={()=>{setChoice(m);setAt(null);}}>{m}</button>)}
   </div>}
  </div>

  <div className="bn-stb-figure">
   <span className="sr-only">{format(total)}</span>
   <span className="bn-stb-num" aria-hidden="true">
    {format(total).split('').map((ch,i)=><span key={`${shown.gen}-${seen?1:0}-${i}`} className="bn-stb-digit" data-pop={seen||undefined} style={{['--i' as string]:i} as CSSProperties}>{ch}</span>)}
   </span>
   {unit&&<span className="bn-stb-unit">{unit}</span>}
   {caption&&<span className="bn-stb-cap">{caption}</span>}
  </div>

  {series.length>1&&<div className="bn-stb-legend" aria-hidden="true">{series.map((s,k)=><span key={s.name}><i style={colour(k)}/>{s.name}</span>)}</div>}

  <div ref={plot} className="bn-stb-plot" style={{height:height+1}} tabIndex={0} role="group"
   aria-label={`${title}. Use the left and right arrow keys to read each ${mode==='Week'?'week':'period'}.`} aria-describedby={id}
   onPointerDown={e=>{try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* scripted */}pick(e);}}
   onPointerMove={pick}
   onPointerUp={e=>{try{e.currentTarget.releasePointerCapture(e.pointerId);}catch{/* scripted */}if(e.pointerType!=='mouse')setAt(null);}}
   onPointerCancel={()=>setAt(null)} onPointerLeave={()=>setAt(null)} onBlur={()=>setAt(null)} onKeyDown={key}>
   <span className="bn-stb-base" style={{top:height}}/>
   {W>0&&bars.map((b,i)=><div key={`${mode}-${b.key}`} className="bn-stb-col" aria-hidden="true" data-on={cur&&at===i||undefined} data-partial={b.note?'':undefined}
    style={{left:left(i),width:bw,['--d' as string]:`${Math.round(i*beat)}ms`} as CSSProperties}>
    {layout[i].segs.map((s,k)=><span key={k} className="bn-stb-bar" style={{...colour(k),bottom:1+LIFT+(seen?s.bottom:0),height:seen?s.h:0}}/>)}
   </div>)}

   <motion.span className="bn-stb-ring" aria-hidden="true" style={{x:ringX,y:ringY,height:ringH,width:bw+6}}/>

   <motion.div ref={tipBox} className="bn-stb-tip" role="status" style={{x:tipX,y:tipY,width:TIP_W}}>
    {cur&&<>
     <div className="bn-stb-tip-head"><span>{cur.label}</span><b>{format(totals[at!])}</b></div>
     {parts.map(({v,k})=><div className="bn-stb-tip-row" key={k}><i style={colour(k)}/><span>{series[k].name}</span><b>{format(v)}</b></div>)}
     {cur.note?<div className="bn-stb-tip-note">{cur.note}</div>
      :diff!==null&&Math.abs(diff)>=.005&&<div className="bn-stb-tip-note">{Math.round(Math.abs(diff)*100)}% {diff>0?'above':'below'} average</div>}
    </>}
   </motion.div>
  </div>

  <div className="bn-stb-axis" aria-hidden="true">
   {W>0&&ticks.map(i=><span key={bars[i].key} style={tick(i)}>{bars[i].short}</span>)}
  </div>

  <div className="sr-only" id={id}><table><caption>{title}</caption>
   <thead><tr><th scope="col">{mode==='Week'?'Week':'Period'}</th>{series.map(s=><th key={s.name} scope="col">{s.name}</th>)}{series.length>1&&<th scope="col">Total</th>}</tr></thead>
   <tbody>{bars.map((b,i)=><tr key={b.key}><th scope="row">{b.label}{b.note?` (${b.note})`:''}</th>{series.map((s,k)=><td key={s.name}>{format(b.values[k]??0)}</td>)}{series.length>1&&<td>{format(totals[i])}</td>}</tr>)}</tbody>
  </table></div>
 </section>;
}
