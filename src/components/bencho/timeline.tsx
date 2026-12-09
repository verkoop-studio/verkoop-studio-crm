// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
// Built in the manner of Bencho's stacked bars (https://bencho.dev/blocks/stacked-bars), MIT: see components/bencho/LICENSE.
// Bencho has no timeline block: the ring, the gliding tooltip, the stack colours and the grow-in curve are its; the rows and the time axis are new.

import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {animate,motion,useMotionValue,useReducedMotion,type MotionValue} from 'motion/react';
import './tokens.css';
import './timeline.css';
import {GLIDE,useSeen,useWidth} from './use-chart';

/**
 * Things that run from one day to another, one row each, on a shared time axis.
 *
 * The axis covers everything in view with a little air either side, never less than sixty
 * days, and always starts a week or more before today, so "now" is on it: a line marks
 * today, hairlines mark the first of each month. A bar takes its colour from its kind;
 * one that has ended is muted.
 *
 * Point at a row, or tab to its bar: a ring settles round the bar (and glides to the next
 * one on Bencho's spring), the others step back, and a tooltip glides beside it with the
 * dates and where it stands. The bars grow in from their start the first time the
 * timeline is on screen.
 */
export type TimelineItem={id:string;name:string;kind:string;start:string;end:string};

const DAY_MS=864e5;
const TOP=24;      // room above the rows for the "Today" tag
const AXIS=22;     // room under them for the months
const BAR=20;
const MIN_BAR=8;
const TIP_W=216;
const STATE={live:'Running',soon:'Scheduled',ended:'Ended'} as const;

const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const dayOf=(iso:string)=>Date.parse(iso+'T00:00:00Z');
const away=(n:number)=>n===0?'today':n===1?'tomorrow':n===-1?'yesterday':n>0?`in ${n} days`:`${-n} days ago`;

export function Timeline<T extends TimelineItem>({items,kinds,kindLabel,today,onSelect,label='Timeline'}:{
 items:T[];
 /** Every kind there is, in a fixed order: a kind keeps its colour whatever else is in view. */
 kinds:readonly string[];kindLabel?:Record<string,string>;
 /** Today as an ISO date. */
 today:string;onSelect?:(item:T)=>void;label?:string;
}){
 const still=useReducedMotion()??false;
 const [hover,setHover]=useState<number|null>(null),[focus,setFocus]=useState<number|null>(null);
 const [root,seen]=useSeen<HTMLDivElement>(.1),[body,rootW]=useWidth<HTMLDivElement>();
 const tip=useRef<HTMLDivElement>(null),marks=useRef<(HTMLElement|null)[]>([]);

 const rows=items.filter(i=>dayOf(i.end)>=dayOf(i.start)),n=rows.length;
 const t0=dayOf(today),year=today.slice(0,4);

 /* the axis: everything in view plus a little air, sixty days at least, today always on it */
 const first=Math.min(t0,...rows.map(i=>dayOf(i.start))),last=Math.max(t0,...rows.map(i=>dayOf(i.end)));
 const air=Math.max(3,Math.round((last-first)/DAY_MS*.04))*DAY_MS;
 const from=Math.min(first-air,t0-7*DAY_MS),to=Math.max(last+air,t0+7*DAY_MS,from+59*DAY_MS);
 const days=(to-from)/DAY_MS+1;

 /* layout, in the body's own pixels: names beside the track, or above each bar when narrow */
 const narrow=rootW>0&&rootW<560;
 const namesW=narrow?0:clamp(Math.round(rootW*.2),132,220);
 const X0=narrow?0:namesW+16,W=Math.max(0,rootW-X0);
 const ROW=narrow?46:36,barTop=(i:number)=>TOP+i*ROW+(narrow?22:(ROW-BAR)/2);
 const x=(t:number)=>X0+(t-from)/DAY_MS/days*W;
 const geo=rows.map((it,i)=>{
  const l=x(dayOf(it.start)),w=Math.max(MIN_BAR,x(dayOf(it.end)+DAY_MS)-l);
  return {left:Math.min(l,X0+W-w),width:w,top:barTop(i)};
 });
 const height=TOP+n*ROW+AXIS;

 /* the first of each month; labels thin out when months get narrower than a label */
 const months:number[]=[];
 for(let d=new Date(from),m=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1);m<=to;d=new Date(m),m=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1))months.push(m);
 const every=Math.max(1,Math.ceil(52/Math.max(1,W/days*30.4)));
 const monthText=(ms:number,withYear=false)=>{const d=new Date(ms);return d.toLocaleDateString('en-GB',{month:'short',timeZone:'UTC'})+(withYear||d.getUTCMonth()===0?` ${d.getUTCFullYear()}`:'');};
 const leads=months.length?x(months[0])-X0>=64:true; // room to name the month the axis starts in

 const dateText=(iso:string)=>new Date(dayOf(iso)).toLocaleDateString('en-GB',{day:'numeric',month:'short',...(iso.slice(0,4)!==year?{year:'numeric'}:{}),timeZone:'UTC'});
 const range=(it:T)=>it.start===it.end?dateText(it.start):`${dateText(it.start)} – ${dateText(it.end)}`;
 const stateOf=(it:T)=>it.end<today?'ended':it.start>today?'soon':'live';
 const standing=(it:T)=>{
  const s=stateOf(it),until=(iso:string)=>Math.round((dayOf(iso)-t0)/DAY_MS);
  return s==='ended'?`Ended ${away(until(it.end))}`:s==='soon'?`Scheduled · starts ${away(until(it.start))}`:`Running · ends ${away(until(it.end))}`;
 };
 const colour=(kind:string)=>{const k=kinds.indexOf(kind);return {['--c' as string]:k<0?'var(--bencho-ink-5)':`var(--tl-c${k%6+1})`} as CSSProperties;};

 /* ring and tooltip: placed at once when they appear, glide after */
 const at=hover??focus,cur=at!==null&&at<n&&W>0?rows[at]:null;
 const ringX=useMotionValue(0),ringY=useMotionValue(0),ringW=useMotionValue(0),tipX=useMotionValue(0),tipY=useMotionValue(0);
 const was=useRef(false);
 const on=cur!==null,gl=on?geo[at!].left:0,gw=on?geo[at!].width:0,gt=on?geo[at!].top:0;
 useEffect(()=>{
  if(!on){was.current=false;return;}
  const go=(mv:MotionValue<number>,v:number)=>{if(!was.current||still)mv.set(v);else animate(mv,v,GLIDE);};
  /* beside the bar: right while it fits there, else left, else under it; when narrow it is
     always under, so it never sits on the name of the row it describes */
  const th=tip.current?.offsetHeight??84,right=gl+gw+10,left=gl-10-TIP_W;
  const beside=narrow?null:right+TIP_W<=rootW?right:left>=0?left:null;
  go(ringX,gl-3);go(ringY,gt-3);go(ringW,gw+6);
  go(tipX,beside??clamp(gl,0,Math.max(0,rootW-TIP_W)));
  go(tipY,beside===null?gt+BAR+8:clamp(gt+BAR/2-th/2,0,Math.max(0,height-th)));
  was.current=true;
 },[on,gl,gw,gt,rootW,height,narrow,still,ringX,ringY,ringW,tipX,tipY]);

 if(!n)return null;

 const pick=(e:React.PointerEvent<HTMLDivElement>)=>{
  const i=Math.floor((e.clientY-e.currentTarget.getBoundingClientRect().top-TOP)/ROW);
  setHover(i>=0&&i<n?i:null);
 };
 const step=(e:React.KeyboardEvent,i:number)=>{
  const next=e.key==='ArrowDown'?i+1:e.key==='ArrowUp'?i-1:e.key==='Home'?0:e.key==='End'?n-1:-1;
  if(next<0||next>=n||next===i)return;
  e.preventDefault();marks.current[next]?.focus();
 };
 const used=kinds.filter(k=>rows.some(r=>r.kind===k));
 const todayX=x(t0)+W/days/2;

 return <div ref={root} className="bn-tl" role="group" aria-label={label} data-scrub={cur?'':undefined} data-seen={seen||undefined} data-narrow={narrow||undefined}>
  <div ref={body} className="bn-tl-body" style={{height}} onPointerMove={pick} onPointerDown={pick} onPointerLeave={()=>setHover(null)} onPointerCancel={()=>setHover(null)}>
   {W>0&&<>
    <div className="bn-tl-ticks" aria-hidden="true">
     {leads&&<span className="bn-tl-month" style={{left:X0}}>{monthText(from,true)}</span>}
     {months.map((m,j)=><span key={m} className="bn-tl-tick" style={{left:x(m)}}>{j%every===0&&x(m)<=X0+W-34&&<em>{monthText(m,!leads&&j===0)}</em>}</span>)}
     <span className="bn-tl-today" style={{left:todayX}}><em>Today</em></span>
    </div>

    {rows.map((it,i)=>{const g=geo[i],s=stateOf(it),nameStyle:CSSProperties=!narrow?{top:TOP+i*ROW,width:namesW,height:ROW,lineHeight:`${ROW}px`}
      :g.left+g.width/2<W/2?{top:TOP+i*ROW+2,left:g.left,maxWidth:W-g.left}:{top:TOP+i*ROW+2,right:W-(g.left+g.width),maxWidth:g.left+g.width};
     const shared={className:'bn-tl-bar','data-state':s,'data-on':cur&&at===i||undefined,'aria-label':`${it.name}, ${range(it)}, ${STATE[s]}`,
      style:{...colour(it.kind),left:g.left,top:g.top,width:seen?g.width:0,['--d' as string]:`${i*14}ms`} as CSSProperties,
      onFocus:()=>setFocus(i),onBlur:()=>setFocus(null),onKeyDown:(e:React.KeyboardEvent)=>step(e,i)};
     return <div key={it.id} className="bn-tl-row" data-on={cur&&at===i||undefined}>
      <span className="bn-tl-name" aria-hidden="true" title={it.name} style={nameStyle}>{it.name}</span>
      {onSelect?<button type="button" ref={el=>{marks.current[i]=el;}} {...shared} onClick={()=>onSelect(it)}/>
       :<span role="img" tabIndex={0} ref={el=>{marks.current[i]=el;}} {...shared}/>}
     </div>;})}

    <motion.span className="bn-tl-ring" aria-hidden="true" style={{x:ringX,y:ringY,width:ringW}}/>

    <motion.div ref={tip} className="bn-tl-tip" aria-hidden="true" style={{x:tipX,y:tipY,width:TIP_W}}>
     {cur&&<>
      <div className="bn-tl-tip-head">{cur.name}</div>
      <div className="bn-tl-tip-row"><i style={colour(cur.kind)}/><span>{kindLabel?.[cur.kind]??cur.kind}</span></div>
      <div className="bn-tl-tip-row"><span>{range(cur)}</span><b>{Math.round((dayOf(cur.end)-dayOf(cur.start))/DAY_MS)+1} {cur.start===cur.end?'day':'days'}</b></div>
      <div className="bn-tl-tip-note">{standing(cur)}</div>
     </>}
    </motion.div>
   </>}
  </div>

  {used.length>0&&<div className="bn-tl-legend" aria-hidden="true">{used.map(k=><span key={k}><i style={colour(k)}/>{kindLabel?.[k]??k}</span>)}</div>}
 </div>;
}
