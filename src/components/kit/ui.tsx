// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
import {createContext,useContext,useEffect,useId,useRef,useState,useSyncExternalStore} from 'react';
import {motion,useReducedMotion} from 'motion/react';
import {easeNew} from './swap';
import {Figure} from './figure';
import {ArrowDown,ArrowUp,Eye,EyeOff,Globe,HelpCircle,Lightbulb,Mail,MousePointer2,ShoppingBag,X} from './icons';
import {DARK_INK,MARK_FOR,PLATFORM_MARKS} from './platform-marks';
import {Info,InfoFor} from './info';
import {EmptyArt,type ArtName} from './empty-art';
const formatMoney=(currency:string,n:number,{compact=false}:{compact?:boolean}={})=>new Intl.NumberFormat('en-GB',{style:'currency',currency,maximumFractionDigits:0,...(compact&&Math.abs(n)>=10000?{notation:'compact'}:{})}).format(n);

// Shared building blocks for the simple layout. Keep pages visually identical by using only these.
/** An order's number as people say it: one # in front, whether or not the store's own number already carries one. */
export const orderNo=(o:{display_id?:string;id:string})=>'#'+String(o.display_id??o.id).replace(/^#+/,'');
/** The Credit menu's names for the attribution models; every screen that names a model uses these. */
export const CREDIT_NAMES={first:'First ad',last:'Last ad',linear:'Split evenly',decay:'Time decay'} as const;
/* A channel's colour in a picture of parts (the Overview meter): fixed per channel, never by rank, so a filter
   that drops one channel never repaints the others. Bencho's five hues first, then a cyan for ChatGPT; Direct and
   Unattributed are not channels and stay two clearly different strengths of grey. */
export const PART_COLORS:Record<string,string>={Meta:'#3d7bff',Google:'#d77bf2',TikTok:'#ff7a1a',Email:'#ffbe1a',Organic:'#34c759',OpenAI:'#22b8cf',Direct:'color-mix(in srgb,var(--bencho-fill-on) 55%,transparent)',Unattributed:'color-mix(in srgb,var(--bencho-fill-on) 22%,transparent)'};
export const COLORS:Record<string,string>={Meta:'#0a7cff',Google:'#34a853',TikTok:'var(--vsp-ch-tiktok)',OpenAI:'#10a37f',Email:'#7c3aed',Direct:'#94a3b8',Organic:'#14b8a6',Unattributed:'#cbd5e1'};
/**
 * The tile beside a channel, platform or source. A platform whose own mark we carry gets that mark
 * on a neutral chip, so the colour on screen is the brand's. Everything else — Direct, Organic,
 * Email, Unattributed, a site we only know by name — is a category, not a brand, and keeps its
 * neutral icon on the tinted chip rather than pretending to be one.
 * The box is the same size either way, so no table column moves.
 */
export function PlatformMark({name,size}:{name:string;size:number}){
 const key=MARK_FOR[name]??'',mark=PLATFORM_MARKS[key];
 if(!mark)return null;
 // Vendored static markup from shared/ui/platform-marks.ts, never anything a user or a provider sent.
 return <svg width={size} height={size} viewBox={mark.viewBox} fill={mark.fill} data-ink={DARK_INK.has(key)?'dark':undefined} role="presentation" dangerouslySetInnerHTML={{__html:mark.body}}/>;
}
export function Brand({channel,small=false}:{channel:string;small?:boolean}){
 const size=small?12:14,mark=MARK_FOR[channel];
 if(mark)return <span className={`c-brand mark ${small?'small':''}`} aria-hidden="true"><PlatformMark name={channel} size={size}/></span>;
 return <span className={`c-brand ${small?'small':''}`} style={{'--brand':COLORS[channel]??'#64748b'} as React.CSSProperties} aria-hidden="true">{channel==='Email'?<Mail size={size-1}/>:channel==='Shopify'?<ShoppingBag size={size-1}/>:channel==='Direct'?<MousePointer2 size={size-1}/>:channel==='Organic'?<Globe size={size-1}/>:channel==='Unattributed'?<HelpCircle size={size-1}/>:<Globe size={size-1}/>}</span>;
}
/**
 * Privacy mode: one flag, one treatment. "Hide amounts" blurs every figure that reports performance
 * — money, counts, percentages and ratios — so a screen can be shared or recorded without the
 * figures in it. Not dates, not identifiers, not step numbers: those say nothing about the business.
 *
 * It is React state, not a module global, so a toggle re-renders everything that depends on it and
 * no memoised sentence can hold a stale copy. The formatters always return the real text; blurring
 * is presentation, applied by the `hide-amounts` class on the shell and by Figures() inside prose.
 */
const Privacy=createContext(false);
export const PrivacyProvider=Privacy.Provider;
export const useAmountsHidden=()=>useContext(Privacy);

// A figure inside a sentence: money, a percentage, a multiple, or a plain number. Years and the day
// of a date are left alone — "5 Sept 2026" is not a figure about the business.
const FIGURE=/[€$£]\s?\d[\d.,]*[KMB]?|\d[\d.,]*\s?[KMB]?%|\d[\d.,]*[KMB]?x(?![a-z])|\d[\d.,]*[KMB]?/g;
const MONTHS=/(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*$/i;
const isDate=(text:string,at:number,token:string)=>/^(?:19|20)\d\d$/.test(token)||MONTHS.test(text.slice(Math.max(0,at-12),at))||/^\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(text.slice(at+token.length,at+token.length+5));
/** A sentence with each of its figures wrapped, so the figures blur and the words around them do not. */
export function Figures({text}:{text:string}){
 const out:React.ReactNode[]=[];let last=0,key=0;
 for(const m of text.matchAll(FIGURE)){
  const at=m.index??0;
  if(isDate(text,at,m[0]))continue;
  if(at>last)out.push(text.slice(last,at));
  out.push(<span key={key++} className="c-fig">{m[0]}</span>);
  last=at+m[0].length;
 }
 if(!key)return <>{text}</>;
 if(last<text.length)out.push(text.slice(last));
 return <>{out}</>;
}
export function formatters(currency:string){
 const money=(n:number,compact=false)=>formatMoney(currency,n,{compact});
 const count=(n:number|undefined|null,compact=false)=>n==null||!Number.isFinite(n)?'—':new Intl.NumberFormat('en-GB',{maximumFractionDigits:n%1?1:0,...(compact&&Math.abs(n)>=10000?{notation:'compact'}:{})}).format(n);
 const pct=(n:number|undefined|null,digits=1)=>n==null||!Number.isFinite(n)?'—':(n*100).toFixed(digits)+'%';
 const ratio=(a:number,b:number)=>b?(a/b).toFixed(2)+'x':'—';
 /** A money column read as one: whole euros for every row when any amount (or the total) reaches €1,000, cents for
  *  every row otherwise, so a column never shows "€2,578" above "€889.71". */
 const column=(values:(number|null|undefined)[])=>{const whole=values.some(v=>v!=null&&Math.abs(v)>=1000);
  const nf=new Intl.NumberFormat('en-GB',{style:'currency',currency,minimumFractionDigits:whole?0:2,maximumFractionDigits:whole?0:2});
  return (n:number)=>nf.format(n);};
 return {money,count,pct,ratio,column};
}
export function Delta({current,previous,inverse=false}:{current:number;previous:number;inverse?:boolean}){
 if(!previous)return null;
 const change=(current-previous)/previous*100,good=inverse?change<=0:change>=0;
 // A tiny previous period (e.g. ads just restarted) would show silly numbers like +23264.8%.
 return <span className={`c-delta ${good?'good':'bad'}`}>{change>=0?<ArrowUp size={11}/>:<ArrowDown size={11}/>}{Math.abs(change)>999?'>999':Math.abs(change).toFixed(1)}%</span>;
}
const DAY=86400000;
/** The period of the same length right before start..end (inclusive ISO dates). */
export function previousRange(start:string,end:string){
 const days=Math.max(1,Math.round((Date.parse(end)-Date.parse(start))/DAY)+1),iso=(t:number)=>new Date(t).toISOString().slice(0,10);
 return {start:iso(Date.parse(start)-days*DAY),end:iso(Date.parse(start)-DAY),days};
}
/** Percentage change versus the previous period, or null when there is nothing to compare with. */
export function periodChange(current:number,previous:number|null|undefined){
 if(previous==null||!Number.isFinite(previous)||previous===0||!Number.isFinite(current))return null;
 return Math.round((current-previous)/Math.abs(previous)*1000)/10;
}
/** Plain-words comparison: "+12% vs previous 30 days", "same as the previous 30 days", or "no data in the previous 30 days". */
export function changeText(current:number,previous:number|null|undefined,days:number){
 const period=days===1?'previous day':days===7?'previous week':`previous ${days} days`,change=periodChange(current,previous);
 if(change===null)return {text:`no data in the ${period}`,change:null};
 if(Math.abs(change)<0.5)return {text:`same as the ${period}`,change:0};
 return {text:`${change>0?'+':'−'}${Math.abs(change)>999?'>999':Math.abs(change).toFixed(Math.abs(change)>=10?0:1)}% vs ${period}`,change};
}
export type Vs={current:number;previous:number|null|undefined;days:number;inverse?:boolean};
// One line under a KPI saying how it moved against the previous period. `inverse`: a drop is good (spend, cost per lead).
export function Change({current,previous,days,inverse=false,compact=false}:Vs&{compact?:boolean}){
 const {text,change}=changeText(current,previous,days);
 const tone=change===null||change===0?'':(inverse?change<0:change>0)?'good':'bad';
 const arrow=change!==null&&change!==0&&(change>0?<ArrowUp size={11}/>:<ArrowDown size={11}/>);
 if(!compact)return <span className={`c-delta ${tone}`}>{arrow}{text}</span>;
 // Nothing to compare against is not a finding: the cell just shows its hint.
 if(change===null)return null;
 return <span className={`c-delta ${tone}`} title={text}>{arrow}{Math.abs(change)<0.5?'level':`${Math.abs(change)>999?'>999':Math.abs(change).toFixed(Math.abs(change)>=10?0:1)}%`}</span>;
}
// Per-viewer browser storage. The rebrand moved these keys from the old `current-`
// prefix to `vsp-`; each is read once under its old name and rewritten under the new
// one, so nobody loses a hidden KPI, a remembered business or a column choice.
export function storageKey(name:string,...legacy:string[]){
 const key=`vsp-${name}`;
 try{
  if(localStorage.getItem(key)===null){
   for(const old of [`current-${name}`,...legacy]){
    const value=localStorage.getItem(old);
    if(value!==null){localStorage.setItem(key,value);localStorage.removeItem(old);break;}
   }
  }
 }catch{}
 return key;
}
// Per-viewer hidden KPI cards (the eye on each card), by label, so "Revenue" stays hidden on every page.
const HIDDEN_KEY=storageKey('hidden-kpis'),NONE=new Set<string>(),listeners=new Set<()=>void>();
let hiddenKpis:Set<string>|null=null;
function readHidden(){if(!hiddenKpis){try{hiddenKpis=new Set(JSON.parse(localStorage.getItem(HIDDEN_KEY)??'[]') as string[]);}catch{hiddenKpis=new Set();}}return hiddenKpis;}
function toggleKpi(label:string){const next=new Set(readHidden());if(!next.delete(label))next.add(label);hiddenKpis=next;try{localStorage.setItem(HIDDEN_KEY,JSON.stringify([...next]));}catch{}listeners.forEach(l=>l());}
const subscribe=(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener);};};
// tone colours a card: good/bad for results judged against a target (ROAS vs break-even, profit), info for plain facts.
// The (i) after the label explains the figure: `info` when the card has its own explanation, else the glossary's entry.
/**
 * The shape of a figure over the period, inside its tile: a smooth line with a soft fill
 * under it and a dot on the latest day. The line draws itself in once. Each day keeps its
 * real value; the curve only rounds the corners between them.
 */
function Spark({values,tip}:{values:number[];tip?:(i:number)=>string}){
 const [at,setAt]=useState<number|null>(null);
 const id=useId(),W=100,H=32,top=Math.max(...values),low=Math.min(...values);
 const pts=values.map((v,i)=>[i/(values.length-1)*W,H-3-(v-low)/(top-low||1)*(H-7)] as const);
 // a curve through the midpoints, so no point is overshot
 let d=`M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
 for(let i=1;i<pts.length-1;i++){const [x,y]=pts[i],[nx,ny]=pts[i+1];d+=` Q${x.toFixed(2)},${y.toFixed(2)} ${((x+nx)/2).toFixed(2)},${((y+ny)/2).toFixed(2)}`;}
 const last=pts[pts.length-1];d+=` L${last[0].toFixed(2)},${last[1].toFixed(2)}`;
 const pick=(e:React.PointerEvent<HTMLSpanElement>)=>{const r=e.currentTarget.getBoundingClientRect();setAt(Math.max(0,Math.min(values.length-1,Math.round((e.clientX-r.left)/r.width*(values.length-1)))));};
 return <span className={`c-kpi-spark${tip?' live':''}`} aria-hidden="true" onPointerMove={tip?pick:undefined} onPointerLeave={tip?()=>setAt(null):undefined}><svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
  <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".3"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
  <path className="area" d={`${d} L${W},${H} L0,${H} Z`} fill={`url(#${id})`}/>
  <path className="line" d={d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
 </svg><i className="dot" style={at==null?{top:`${last[1]/H*100}%`}:{top:`${pts[at][1]/H*100}%`,left:`${pts[at][0]}%`,right:'auto',marginLeft:-3}}/>
  {at!=null&&tip&&<><i className="rule" style={{left:`${pts[at][0]}%`}}/><span className={`c-kpi-tip${pts[at][0]>55?' left':''}`} style={{left:`${pts[at][0]}%`}}>{tip(at)}</span></>}</span>;
}
export function Kpi({label,value,hint,delta,vs,tone,info,spark,sparkTip}:{spark?:number[];sparkTip?:(i:number)=>string;label:string;value:string;hint?:React.ReactNode;delta?:React.ReactNode;vs?:Vs;tone?:'good'|'bad'|'info';info?:React.ReactNode}){
 const hidden=useSyncExternalStore(subscribe,readHidden,()=>NONE).has(label);
 return <div className={`c-kpi ${hidden?'is-hidden':''} ${tone?'tone-'+tone:''}`}><span>{label}{info?<Info label={label}>{info}</Info>:<InfoFor term={label}/>}</span><button type="button" className="c-kpi-eye" aria-pressed={hidden} aria-label={hidden?`Show ${label}`:`Hide ${label}`} title={hidden?'Show':'Hide (for screen sharing)'} onClick={()=>toggleKpi(label)}>{hidden?<EyeOff size={14}/>:<Eye size={14}/>}</button><strong aria-hidden={hidden||undefined}>{hidden?value:<Figure value={value}/>}</strong>{(hint||delta||vs)&&<small aria-hidden={hidden||undefined}>{delta}{vs&&<Change {...vs} compact/>}{hint}</small>}{spark&&spark.length>2&&!hidden&&<Spark values={spark} tip={sparkTip}/>}</div>;
}
/**
 * Everything a modal <dialog> has to do beyond showing itself.
 *
 * Scroll: the page behind a modal must not move. The scrolling box is <html>, not <body> — setting
 * overflow on <body> does nothing here — and removing the scrollbar would shift the page, so its
 * width is given back as padding. Verify a fix for this with a real wheel over the backdrop:
 * scrollTo() and a synthetic WheelEvent both move (or fail to move) an element regardless.
 *
 * Focus: these dialogs close by unmounting rather than by calling close(), so the browser never
 * returns focus and a keyboard user restarts at the top of the document. Put it back on the control
 * that opened it.
 */
export function useModal(ref:React.RefObject<HTMLDialogElement|null>){
 useEffect(()=>{
  const opener=document.activeElement instanceof HTMLElement?document.activeElement:null;
  const root=document.documentElement,{overflow,paddingRight}=root.style;
  const bar=window.innerWidth-root.clientWidth;
  root.style.overflow='hidden';
  if(bar>0)root.style.paddingRight=`${bar}px`;
  ref.current?.showModal();
  return()=>{
   root.style.overflow=overflow;root.style.paddingRight=paddingRight;
   if(opener?.isConnected)opener.focus();
  };
 },[ref]);
}
/** Copies text and says so for two seconds. Resolves false when the browser blocks the clipboard. */
export function useCopy(){
 const [copied,setCopied]=useState(false);
 const copy=async(text:string)=>{try{await navigator.clipboard.writeText(text);setCopied(true);setTimeout(()=>setCopied(false),2000);return true;}catch{setCopied(false);return false;}};
 return [copied,copy] as const;
}
/** A modal with a title and a close button. It closes on Escape and on a click outside; the body is the caller's. */
export function Dialog({title,onClose,className,label,closeLabel='Close',children}:{title:string;onClose:()=>void;className?:string;label?:string;closeLabel?:string;children:React.ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);useModal(ref);
 return <dialog ref={ref} className={className?`c-dialog ${className}`:'c-dialog'} aria-label={label} onCancel={onClose} onClick={e=>{if(e.target===ref.current)onClose();}}><div className="c-dialog-head"><h2>{title}</h2><button type="button" className="c-icon-button" aria-label={closeLabel} onClick={onClose}><X size={18}/></button></div>{children}</dialog>;
}
// An option may carry a third entry, a brand drawn before its label ("Meta", "Shopify").
export function Segmented<T extends string>({value,options,onChange,label}:{value:T;options:readonly (readonly [T,string]|readonly [T,string,string])[];onChange:(v:T)=>void;label:string}){
 // The raised thumb slides to the chosen option, and the section this control belongs to eases its new contents in,
 // unless the control is a setting in a form or editor ([data-still]): there only the thumb moves.
 const id=useId(),box=useRef<HTMLDivElement>(null),still=useReducedMotion()??false;
 const pick=(k:T)=>{if(k===value)return;if(!box.current?.closest('form,[data-still]'))easeNew(box.current?.closest('section,.c-card'));onChange(k);};
 return <div ref={box} className="c-seg" role="group" aria-label={label}>{options.map(([key,text,brand])=><button key={key} type="button" aria-pressed={value===key} onClick={()=>pick(key)}>
  {value===key&&<motion.span layoutId={`seg-${id}`} className="c-seg-thumb" transition={still?{duration:0}:{type:'spring',stiffness:520,damping:40,mass:.6}}/>}<span className="c-seg-text">{brand&&<Brand channel={brand} small/>}{text}</span></button>)}</div>;
}
// The canvas's one-line callout: a tinted tile, the finding in plain words, and
// a way through to the full list. Used wherever a page has something to point at.
export function Standout({title='What stands out.',text,action}:{title?:string;text:React.ReactNode;action?:React.ReactNode}){
 return <aside className="c-standout">
  <span className="c-standout-icon" aria-hidden="true"><Lightbulb size={14}/></span>
  <p><strong>{title}</strong> <span>{typeof text==='string'?<Figures text={text}/>:text}</span></p>
  {action}
 </aside>;
}
// A connected source, named with its state, as the top bar shows it.
// `brand` puts that tool's logo before the label ("Search Console", "GA4", "Mailchimp").
export function SourceChip({label,state='good',title,brand}:{label:string;state?:'good'|'bad'|'off';title?:string;brand?:string}){
 return <span className={`c-source as-chip ${state}`} title={title}>{brand&&<Brand channel={brand} small/>}{label}<i/></span>;
}
// A period at a glance: the shape of one series beside its own summary, in a
// panel one row high. The busiest point takes the strongest step of the hue.
export function BarStrip({title,summary,note,points,format,unit,detail}:{title:string;summary?:string;note?:string;points:{key:string;value:number}[];format?:(n:number)=>string;
 /** the measure's name in the read-out ("Clicks") */
 unit?:string;
 /** the day's other measures for the read-out, each with its average over the strip */
 detail?:(index:number)=>{label:string;value:string;avg?:string}[]}){
 const [at,setAt]=useState<number|null>(null);
 if(points.length<2)return null;
 const peak=points.reduce((a,b)=>b.value>a.value?b:a),top=peak.value||1,now=at==null?null:points[at];
 const day=(k:string)=>/^\d{4}-\d\d-\d\d$/.test(k)?new Date(k+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'}):k;
 return <section className="c-strip">
  <div className="c-strip-head"><h2>{title}</h2><span className="c-strip-read">{now?<><strong>{format?format(now.value):now.value}</strong> on {day(now.key)}</>:summary}</span></div>
  <div className="c-strip-bars c-heat" aria-hidden="true" onPointerLeave={()=>setAt(null)}>
   {points.map((p,i)=><i key={p.key} className={p.value===peak.value?'peak':undefined} onPointerEnter={()=>setAt(i)}
    style={{['--i' as string]:i,background:`color-mix(in srgb,var(--vsp-accent) ${Math.round(10+p.value/top*90)}%,var(--vsp-chip))`}}/>)}
   {now&&(()=>{
    // The Performance graph's own read-out (components/bencho/trend-card): the day over an Avg column, the strip's
    // measure first with its colour, the day's other measures hollow, then how far the day sits from the average.
    const mean=points.reduce((n,p)=>n+p.value,0)/points.length,pct=mean?(now.value/mean-1)*100:0,show=(n:number)=>format?format(n):String(n);
    const long=/^\d{4}-\d\d-\d\d$/.test(now.key)?new Date(now.key+'T00:00:00Z').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}):now.key;
    // centred above the hovered day, pinned inward at the first and last days, its arrow on the day
    const x=(at!+.5)/points.length,edge=x<.15?' start':x>.85?' end':'';
    return <div className={`bn-trend-over c-strip-over${edge}`} aria-hidden="true" style={{left:`${x*100}%`}}>
     <span className="bn-trend-over-when"><span>{long}</span><u>Avg</u></span>
     <span className="bn-trend-over-row" data-on data-lead><i style={{background:'var(--vsp-accent)'}}/>{unit??title}<b>{show(now.value)}</b><u>{show(Math.round(mean))}</u></span>
     {detail?.(at!).map(r=><span key={r.label} className="bn-trend-over-row"><i/>{r.label}<b>{r.value}</b><u>{r.avg??'–'}</u></span>)}
     {Math.abs(pct)>=.5&&<span className="bn-trend-over-diff" data-up={pct>0}>{Math.round(Math.abs(pct))}% {pct>0?'above':'below'} average</span>}
    </div>;})()}
  </div>
  {note&&<span className="c-strip-note">{note}</span>}
 </section>;
}
// Empty states are a system, not a tone. Three reasons never share a message:
// something the viewer must do, something that only needs time, and something
// broken at our end. The reason is named, so the panel never just shrugs.
export type EmptyReason='your move'|'just time'|'our fault';
const REASON_CLASS:Record<EmptyReason,string>={'your move':'move','just time':'time','our fault':'fault'};
// What the badge says: the reason in plain professional terms.
const REASON_LABEL:Record<EmptyReason,string>={'your move':'Action needed','just time':'Waiting for data','our fault':'Issue on our side'};

/**
 * An empty state: a small illustration, a short title, two quiet lines and
 * the way out. The illustration is a fanned stack of three mini cards, each with a disc and
 * two lines, like the rows that will be here; the front card carries the page's icon. Pass
 * `marks` (platform logos, avatars) and the cards behind carry those instead of blank discs.
 */
export function Empty({icon,title,text,action,reason,marks,art}:{icon:React.ReactNode;title:string;text:string;action?:React.ReactNode;reason?:EmptyReason;marks?:React.ReactNode[];art?:ArtName}){
 return <div className={`c-empty${art?' has-art':''}`}>
  {art?<EmptyArt name={art}/>:<div className="c-empty-art" aria-hidden="true">
   <span className="c-empty-card back"><i>{marks?.[1]}</i><b/><b/></span>
   <span className="c-empty-card mid"><i>{marks?.[0]}</i><b/><b/></span>
   <span className="c-empty-card front"><i className="c-empty-icon">{icon}</i><b/><b/></span>
  </div>}
  {reason&&<span className={`c-reason ${REASON_CLASS[reason]}`}>{REASON_LABEL[reason]}</span>}
  <h3>{title}</h3><p>{text}</p>{action&&<div className="c-empty-actions">{action}</div>}
 </div>;
}



// Eight empty cells with eight buttons is a wall. One row, one sentence, one button.
/** A one-line empty state; with `art` it becomes a navy promo box with a drawing, for a page's first-run step. */
export function EmptyRow({head,body,action,secondary,art}:{head:string;body:string;action?:React.ReactNode;secondary?:React.ReactNode;art?:ArtName}){
 return <section className={`c-empty-collapsed${art?' promo':''}`}>
  {art&&<EmptyArt name={art}/>}
  <span><strong>{head}</strong><span>{body}</span></span>
  <span className="c-empty-collapsed-actions">{action}{secondary}</span>
 </section>;
}
export function ago(iso:string|null|undefined,now:number){
 if(!iso)return '';const s=Math.max(0,(now-Date.parse(iso))/1000);
 return s<60?'just now':s<3600?Math.floor(s/60)+' min ago':s<86400?Math.floor(s/3600)+' h ago':Math.floor(s/86400)+' d ago';
}
// Grid class for a KPI row of n cards so rows stay full: 2/3/4 in one row, 6 in one row (3+3 on smaller screens), 8 as 4+4.
// Pick the column count so every row is full: 5 in one row, 6 in one row,
// 8 as 4+4, 9 as 3+3+3, 10 as 5+5. A half-empty row reads as a missing panel.
export const kpiCols=(n:number)=>`c-kpis cols-${n<=5?Math.max(n,2):n===6?6:n===10?5:n%3===0&&n%4!==0?3:4}`;

/** A tally bar: a row of ticks filled up to the share, the filled
 *  ticks running red, amber, green along the scale, the rest grey. */
export function Tally({share,ticks=24,label}:{share:number;ticks?:number;label:string}){
 const on=Math.round(Math.max(0,Math.min(1,share))*ticks);
 return <span className="c-tally" role="img" aria-label={label}>{Array.from({length:ticks},(_,i)=><i key={i} data-tone={i>=on?undefined:i<ticks*.3?'low':i<ticks*.6?'mid':'high'}/>)}</span>;
}
/** A rate in a table cell: a short tally coloured by how high it is, then the figure. `best` fills the
 * tally against the table's highest rate instead of 100%, for rates that are small by nature (conversion). */
export function Score({value,label,best}:{value:number|null;label:string;best?:number}){
 if(value==null||!Number.isFinite(value))return <span className="c-score empty">—</span>;
 const pct=Math.max(0,Math.min(1,value)),fill=best?Math.min(1,pct/best):pct;
 // one decimal under 10%, so a 2.35% click rate reads 2.4%, not 2%
 return <span className="c-score"><Tally share={fill} ticks={10} label={label}/><span>{pct>0&&pct<.1?`${(pct*100).toFixed(1)}%`:`${Math.round(pct*100)}%`}</span></span>;
}
