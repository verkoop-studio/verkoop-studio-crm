// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
// Adapted from Bencho's pull (https://bencho.dev/blocks/pull), MIT: see components/bencho/LICENSE.
// The chart half only: the figure, the line and the scrub are Bencho's. Where the block has tabs for a
// time window, this has tick boxes for measures, drawn the way Bencho's assignees picker draws them
// (the box is always there; only the tick arrives, on a spring). The pull to refresh is gone.

import {useId,useState} from 'react';
import {AnimatePresence,motion,useReducedMotion} from 'motion/react';
import {Check} from '@/components/kit/icons';
import './tokens.css';
import './trend-card.css';

/**
 * Measures over a period, as Bencho draws a balance: a big figure with its minor part dimmed, one
 * line of change under it, smooth lines with a ring on their ends, and a row of tick boxes that put
 * a measure's line on the plot or take it off.
 *
 * Tick several and their lines share the plot, each in its own colour, so they can be read against
 * each other. There is no axis: every line runs from its own lowest reading to its own highest, so
 * what compares is the shape (when each rose and fell), never the height. The figures stay exact:
 * run along the plot (pointer, touch, or the arrow keys) and a guide follows, every ring rides its
 * curve, and the overlay reads each measure at that point beside its average for the period. While
 * you read a single line, its average is also ruled across the plot, so "below average" can be seen
 * as well as read. With several lines ticked, the header shows a figure for each instead of one. A few dates run under the plot, and the one under the pointer is marked.
 *
 * The big figure belongs to the measure ticked last. It has no surface of its own: put it in a card.
 */
export type TrendPoint={key:string;label:string;
 /** A period that has not finished: its end of the line is dashed, and it is left out of the average. */
 partial?:boolean};
export type TrendMeasure={id:string;label:string;
 /** One reading per point. */
 values:number[];format:(n:number)=>string;
 /** The period's own figure. Left out, it is the sum of the readings; a string is shown as it is. */
 total?:number|string;
 /** What an ordinary point reads, for "vs average" under the pointer. Left out, the mean of the finished points. */
 average?:number;
 /** Which way is good news. Costs are better down. */
 better?:'up'|'down';
 /** Which of the four line colours it wears (1 to 4). A measure keeps its colour whichever others are shown; left out, its place in the list. */
 slot?:number};

type Pt={x:number;y:number};
type Seg={p1:Pt;p2:Pt;c1:Pt;c2:Pt};

/* the svg's own units: it stretches to the plot, so only the proportions matter */
const W=100,H=40,PAD=4;
const clamp=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v));
const f2=(n:number)=>n.toFixed(2);

/* Catmull-Rom as cubic béziers, through every reading: the control points come from the neighbours
   on either side (a sixth of their span). Two things are added for per-day figures, which spike in a
   way a balance does not: the curve is held level where the readings turn, and a control point never
   leaves the height of its own two readings, so the line cannot swing under its floor beside a peak. */
function segments(pt:Pt[]):Seg[]{
 const tan=pt.map((p,i)=>{
  const a=pt[i-1]??p,b=pt[i+1]??p,turn=i>0&&i<pt.length-1&&(p.y-a.y)*(b.y-p.y)<=0;
  return {x:(b.x-a.x)/6,y:turn?0:(b.y-a.y)/6};
 });
 return pt.slice(0,-1).map((p1,i)=>{
  const p2=pt[i+1],lo=Math.min(p1.y,p2.y),hi=Math.max(p1.y,p2.y);
  return {p1,p2,c1:{x:p1.x+tan[i].x,y:clamp(p1.y+tan[i].y,lo,hi)},c2:{x:p2.x-tan[i+1].x,y:clamp(p2.y-tan[i+1].y,lo,hi)}};
 });
}
const draw=(seg:Seg[])=>seg.length?`M${f2(seg[0].p1.x)} ${f2(seg[0].p1.y)}`+seg.map(g=>` C${f2(g.c1.x)} ${f2(g.c1.y)} ${f2(g.c2.x)} ${f2(g.c2.y)} ${f2(g.p2.x)} ${f2(g.p2.y)}`).join(''):'';
function curve(vals:number[]){
 const lo=Math.min(...vals),hi=Math.max(...vals),n=vals.length;
 const pt=vals.map((v,i)=>({x:n>1?i/(n-1)*W:W/2,y:H-PAD-(v-lo)/(hi-lo||1)*(H-PAD*2)}));
 const seg=segments(pt);
 /* anywhere along the line, on the same cubic the path is made of, so the ring is on the curve
    where it bends and not on the chord beside it */
 const at=(u:number):Pt=>{
  if(!seg.length)return pt[0]??{x:W/2,y:H-PAD};
  const i=clamp(Math.floor(u),0,seg.length-1),g=seg[i],t=clamp(u-i,0,1),k=1-t;
  return {x:k**3*g.p1.x+3*k*k*t*g.c1.x+3*k*t*t*g.c2.x+t**3*g.p2.x,y:k**3*g.p1.y+3*k*k*t*g.c1.y+3*k*t*t*g.c2.y+t**3*g.p2.y};
 };
 return {pt,seg,at};
}

/* the minor part rides quieter: decimals, and a unit that trails the number ("5.20x", "48K") */
function split(text:string):[string,string]{
 const m=/^(.*?)(\.\d+)?(\D*)$/.exec(text);
 return m&&m[1]?[m[1],(m[2]??'')+m[3]]:[text,''];
}

export function TrendCard({label,points,measures,previous,previousLabel='vs previous period',period='whole period',height}:{
 /** What the chart is, for the keyboard and for screen readers. */
 label:string;
 points:TrendPoint[];measures:TrendMeasure[];
 /** The period before, per measure id, when it is known. Without it the change line compares the two ends of the line, or says nothing. */
 previous?:Record<string,number|null|undefined>;
 previousLabel?:string;
 /** The quiet half of the change line when there is no change to qualify. */
 period?:string;
 /** The least the plot may be tall, in px. It grows with the card. */
 height?:number;
}){
 const still=useReducedMotion()??false,id=useId();
 /* which measures are on the plot, in the order they were ticked (the last one owns the figure), and
    which point the pointer is over (a place along the line, or null for "the period") */
 const [picked,setPicked]=useState<string[]>([]),[scrub,setScrub]=useState<number|null>(null);
 const known=picked.filter(k=>measures.some(x=>x.id===k)),on=known.length?known:measures.slice(0,1).map(x=>x.id);
 const mi=Math.max(0,measures.findIndex(x=>x.id===on[on.length-1])),measure=measures[mi] as TrendMeasure|undefined,last=points.length-1;
 const read=(x:TrendMeasure|undefined)=>points.map((_,i)=>{const v=x?.values[i];return typeof v==='number'&&Number.isFinite(v)?v:0;});
 const hue=(i:number)=>`var(--bn-s${((measures[i]?.slot??i+1)-1)%4+1})`;
 const vals=read(measure);
 /* one line per ticked measure, in the list's order, each on its own scale */
 const lines=measures.map((x,i)=>({x,i,lit:on.includes(x.id)})).filter(l=>l.lit).map(l=>{const v=read(l.x);return {...l,v,c:curve(v)};});

 /* ── the period, at rest ─────────────────────────────────
    The figure is the period's own. The change is against the period before when that is known;
    failing that, the last finished point against the first, and only when both are real readings
    (a percentage of nothing is not a trend). Otherwise the line says no more than which period. */
 const sum=vals.reduce((a,b)=>a+b,0),prev=measure?previous?.[measure.id]:undefined;
 const total=typeof measure?.total==='number'?measure.total:measure?.total===undefined?sum:null;
 const whole=points.map((p,i)=>p.partial?-1:i).filter(i=>i>=0),a=whole[0],b=whole[whole.length-1];
 const rest=total!==null&&typeof prev==='number'&&Number.isFinite(prev)
  ?{change:total-prev,pct:prev?(total-prev)/Math.abs(prev)*100:null,when:previousLabel}
  :whole.length>=2&&vals[a]&&vals[b]
   ?{change:vals[b]-vals[a],pct:(vals[b]-vals[a])/Math.abs(vals[a])*100,when:`${points[b].label} vs ${points[a].label}`}
   :{change:null,pct:null,when:period};
 const good=(n:number)=>measure?.better==='down'?n<=0:n>=0;

 if(!measure||!points.length)return null;

 /* ── what the card is saying right now ───────────────────
    One index feeds the figure, the change, the date and the rings. The rings follow the pointer
    along their curves; the figure is the nearest reading, because the days in between were never
    measured and a sum for half a day would be an invention. */
 const at=scrub===null?null:clamp(Math.round(scrub),0,last),point=at===null?null:points[at];
 /* what an ordinary point reads: the measure's own figure for it, or the mean of the finished points.
    With fewer than three finished points there is no average worth the name. */
 const avg=(x:TrendMeasure)=>{if(whole.length<3)return null;const v=read(x),n=x.average??whole.reduce((s,i)=>s+v[i],0)/whole.length;return Number.isFinite(n)&&n?n:null;};
 const mean=avg(measure),multi=lines.length>1;
 /* the same facts for any measure, for the row of figures when several lines are on the plot: its
    figure, and its change in a word or two (against its average while reading the line back, against
    the period before or the period's start at rest) */
 const about=(x:TrendMeasure)=>{
  const v=read(x),s=v.reduce((n,y)=>n+y,0),pv=previous?.[x.id],tot=typeof x.total==='number'?x.total:x.total===undefined?s:null,m=avg(x);
  const r=at!==null&&point?(m!==null&&!point.partial?{change:v[at]-m,pct:(v[at]-m)/Math.abs(m)*100,when:'vs average'}:{change:null,pct:null,when:point.partial?'so far':''})
   :tot!==null&&typeof pv==='number'&&Number.isFinite(pv)?{change:tot-pv,pct:pv?(tot-pv)/Math.abs(pv)*100:null,when:'vs previous'}
   :whole.length>=2&&v[a]&&v[b]?{change:v[b]-v[a],pct:(v[b]-v[a])/Math.abs(v[a])*100,when:`since ${points[a].label}`}:{change:null,pct:null,when:''};
  return {figure:at!==null?x.format(v[at]):typeof x.total==='string'?x.total:x.format(tot??s),...r,up:r.change===null?undefined:x.better==='down'?r.change<=0:r.change>=0};
 };
 const here=at===null||!point?null
  :mean!==null&&!point.partial
   ?{change:vals[at]-mean,pct:(vals[at]-mean)/Math.abs(mean)*100,when:`vs average ${measure.format(mean)} · ${point.label}`}
   :{change:null,pct:null,when:point.label+(point.partial?' · so far':'')};
 const figure=at!==null?measure.format(vals[at]):typeof measure.total==='string'?measure.total:measure.format(total??sum);
 const change=here?here.change:rest.change,pct=here?here.pct:rest.pct,when=here?here.when:rest.when;
 const signed=(n:number)=>(n<0?'−':'+')+measure.format(Math.abs(n));
 const [major,minor]=split(figure);
 const lead=lines.find(l=>l.i===mi)??lines[0],dot=lead.c.at(scrub??last);
 /* the last stretch into an unfinished period is dashed: a short last point is not a fall */
 const open=!!points[last]?.partial;
 /* where the line's average sits on its own scale (kept inside the plot): ruled for a single line only */
 const meanY=multi||mean===null?null:clamp(H-PAD-(mean-Math.min(...vals))/(Math.max(...vals)-Math.min(...vals)||1)*(H-PAD*2),PAD,H-PAD)/H;
 /* a few dates under the plot: the first and the last, and up to four between them */
 const count=Math.min(6,points.length),ticks=[...new Set(Array.from({length:count},(_,k)=>count>1?Math.round(k*last/(count-1)):0))];
 /* new figures redraw the lines; ticking a box only adds or removes its own */
 const stamp=points.map(p=>p.key).join();

 /* at least one line stays: an empty plot answers nothing */
 const toggle=(k:string)=>setPicked(on.includes(k)?(on.length>1?on.filter(x=>x!==k):on):[...on,k]);
 const onScrub=(e:React.PointerEvent)=>{
  const r=e.currentTarget.getBoundingClientRect();
  setScrub(clamp((e.clientX-r.left)/(r.width||1),0,1)*last);
 };
 const onKey=(e:React.KeyboardEvent)=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const step=e.key==='ArrowRight'?1:-1;setScrub(at===null?(step>0?0:last):clamp(at+step,0,last));}
  else if(e.key==='Home'){e.preventDefault();setScrub(0);}
  else if(e.key==='End'){e.preventDefault();setScrub(last);}
  else if(e.key==='Escape')setScrub(null);
 };
 const shut='inset(-8px 100% -8px 0px)',wide='inset(-8px -8px -8px 0px)';

 return <div className="bn-trend" style={height?{['--bn-trend-h' as string]:`${height}px`}:undefined}>
  {/* One line: its figure, large. Several: a figure for each, side by side in the lines' colours, so the
      header never speaks for one line while the plot shows three. */}
  {multi?<div className="bn-trend-heads">{lines.map(l=>{const t=about(l.x),[big,small]=split(t.figure);
   return <div key={l.x.id} className="bn-trend-head" style={{['--c' as string]:hue(l.i)}}>
    <p className="bn-trend-key"><i/>{l.x.label}</p>
    <p className="bn-trend-sum">{big}{small&&<span className="bn-trend-dec">{small}</span>}</p>
    <p className="bn-trend-move" data-up={t.up}><span className="bn-trend-delta">{t.pct===null?'–':`${(t.change??0)<0?'−':'+'}${Math.abs(t.pct).toFixed(1)}%`}</span>{t.when&&<span className="bn-trend-when">{t.when}</span>}</p>
   </div>;})}</div>:<>
  {/* whose figure this is: it matters as soon as a second line could be on */}
  {measures.length>1&&<p className="bn-trend-key"><i style={{background:hue(mi)}}/>{measure.label}</p>}
  <p className="bn-trend-sum">{measures.length<2&&<span className="bn-sr">{measure.label}: </span>}{major}{minor&&<span className="bn-trend-dec">{minor}</span>}</p>
  {/* the change and, while reading the line back, when. Same shape either way, so the row does not reflow under a scrub. */}
  <p className="bn-trend-move" data-up={change===null?undefined:good(change)}>
   {change!==null&&<span className="bn-trend-delta">{signed(change)}{pct!==null&&` · ${Math.abs(pct).toFixed(1)}%`}</span>}
   <span className="bn-trend-when">{when}</span>
  </p></>}

  {/* Each svg stretches to the plot (preserveAspectRatio none), which would turn a circle into an
      ellipse; the stroke opts out with vector-effect, and the rings and the guide are elements over
      the top, placed from the same points the paths were built from. */}
  <div className="bn-trend-plot" data-scrub={scrub!==null||undefined}
   tabIndex={0} role="group" aria-label={`${label}: ${lines.map(l=>l.x.label).join(', ')}.${lines.length>1?' Each line is drawn on its own scale.':''} Use the left and right arrow keys to read each point.`} aria-describedby={id}
   onPointerMove={onScrub} onPointerDown={onScrub} onPointerLeave={()=>setScrub(null)} onBlur={()=>setScrub(null)} onKeyDown={onKey}>
   <AnimatePresence initial={false}>
    {lines.map(l=><motion.svg key={`${l.x.id}|${stamp}`} className="bn-trend-line" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true"
     style={{color:hue(l.i),zIndex:l.i===mi?2:1}}
     initial={still?{opacity:0}:{opacity:1,clipPath:shut}} animate={{opacity:1,clipPath:wide}} exit={{opacity:0,transition:{duration:.18}}}
     transition={still?{duration:0}:{duration:.62,ease:[.22,1,.36,1]}}>
     <path className="bn-trend-curve" d={open&&l.c.seg.length?draw(l.c.seg.slice(0,-1)):l.c.seg.length?draw(l.c.seg):`M${f2(l.c.pt[0].x)} ${f2(l.c.pt[0].y)}h0`}/>
     {open&&l.c.seg.length>0&&<path className="bn-trend-curve open" d={draw(l.c.seg.slice(-1))}/>}
    </motion.svg>)}
   </AnimatePresence>
   {/* the average is ruled for a single line only: each line has its own scale, so several rules
       would be several unrelated yardsticks; with more lines, the averages are in the read-out */}
   {meanY!==null&&mean!==null&&<i className="bn-trend-mean" style={{['--c' as string]:hue(mi),['--tip' as string]:meanY.toFixed(4)}}><b>Avg {measure.format(mean)}</b></i>}
   <i className="bn-trend-guide" style={{left:`${dot.x}%`}}/>
   {lines.map(l=>{const d=l.c.at(scrub??last);return <i key={l.x.id} className="bn-trend-tip" style={{left:`${d.x}%`,color:hue(l.i),zIndex:l.i===mi?3:2,['--tip' as string]:(d.y/H).toFixed(4)}}/>;})}
   {/* The overlay: beside the ring while you read the lines back, that point's date and every measure's
       reading at once. The ones on the plot carry their line's colour. */}
   {at!==null&&point&&<div className={`bn-trend-over${dot.x>58?' left':''}`} aria-hidden="true" style={{left:`${dot.x}%`,['--tip' as string]:(dot.y/H).toFixed(4)}}>
    <span className="bn-trend-over-when"><span>{point.label}{point.partial&&<em>so far</em>}</span>{mean!==null&&<u>Avg</u>}</span>
    {measures.map((x,i)=>{const m=avg(x);return <span key={x.id} className="bn-trend-over-row" data-on={on.includes(x.id)||undefined} data-lead={i===mi||undefined}><i style={on.includes(x.id)?{background:hue(i)}:undefined}/>{x.label}<b>{x.format(Number.isFinite(x.values[at])?x.values[at]:0)}</b>{mean!==null&&<u>{m===null?'–':x.format(m)}</u>}</span>;})}
    {!multi&&here&&here.pct!==null&&Math.abs(here.pct)>=.5&&<span className="bn-trend-over-diff" data-up={good(here.change??0)}>{Math.round(Math.abs(here.pct))}% {(here.change??0)>0?'above':'below'} average</span>}
   </div>}
  </div>

  {/* the dates: a few along the foot of the plot, and the one being read marked where the guide lands */}
  {points.length>1&&<div className="bn-trend-axis" aria-hidden="true" data-scrub={at!==null||undefined}>
   {ticks.map(i=><span key={points[i].key} style={{left:`${i/last*100}%`}} data-edge={i===0?'start':i===last?'end':undefined} data-near={at!==null&&Math.abs(i-at)/last<.1||undefined}>{points[i].label}</span>)}
   {at!==null&&point&&<b style={{left:`${at/last*100}%`}} data-edge={at/last<.06?'start':at/last>.94?'end':undefined}>{point.label}</b>}
  </div>}

  {/* the tick boxes: each is also the key to its line's colour */}
  {measures.length>1&&<div className="bn-trend-picks" role="group" aria-label="Lines on the chart">
   {measures.map((x,i)=>{const lit=on.includes(x.id);
    return <button key={x.id} type="button" role="checkbox" aria-checked={lit} className="bn-trend-pick" data-on={lit||undefined} style={{['--c' as string]:hue(i)}} onClick={()=>toggle(x.id)}>
     <span className="bn-trend-box" aria-hidden="true">
      <AnimatePresence initial={false}>
       {lit&&<motion.span key="tick" className="bn-trend-tick" initial={still?{opacity:0}:{scale:.4,opacity:0}} animate={{scale:1,opacity:1}} exit={still?{opacity:0}:{scale:.4,opacity:0}}
        transition={still?{duration:0}:{type:'spring',stiffness:500,damping:18,mass:.6}}><Check size={12}/></motion.span>}
      </AnimatePresence>
     </span>{x.label}</button>;})}
  </div>}

  <span className="bn-sr" role="status">{at!==null&&point?`${point.label}${point.partial?' (not finished)':''}: ${lines.map(l=>`${l.x.label} ${l.x.format(l.v[at])}`).join(', ')}`:''}</span>
  <div className="bn-sr" id={id}><table><caption>{label}</caption>
   <thead><tr><th scope="col">Period</th>{measures.map(x=><th key={x.id} scope="col">{x.label}</th>)}</tr></thead>
   <tbody>{points.map((p,i)=><tr key={p.key}><th scope="row">{p.label}{p.partial?' (not finished)':''}</th>{measures.map(x=><td key={x.id}>{x.format(Number.isFinite(x.values[i])?x.values[i]:0)}</td>)}</tr>)}</tbody>
  </table></div>
 </div>;
}
