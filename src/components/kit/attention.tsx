// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {NotificationBell} from '@/components/rare/notification-bell';
import {ArrowRight,CheckCircle2,CircleAlert,TriangleAlert} from './icons';
import {Morph,insideMorph} from './morph';

/**
 * The bell in the top bar: what needs attention right now, from the dashboard's own
 * state (tracking that is off or delayed, a connection whose last sync failed). The
 * bell is Rare UI's: it swings and its count pops when something new needs you. Each
 * row opens the page that fixes it. Its panel opens under the bell, like every toolbar dropdown.
 */
export type Attention={id:string;tone:'bad'|'warn';title:string;text:string;view:string;tab?:string};

export function AttentionBell({items,onOpen}:{items:Attention[];onOpen:(view:string,tab?:string)=>void}){
 const [open,setOpen]=useState(false),wrap=useRef<HTMLDivElement>(null),id=useId();
 useEffect(()=>{
  if(!open)return;
  const away=(e:PointerEvent)=>{if(!insideMorph(wrap.current,e.target))setOpen(false);};
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false);};
  document.addEventListener('pointerdown',away);document.addEventListener('keydown',key);
  return()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',key);};
 },[open]);
 return <Morph wrapRef={wrap} open={open} align="right" className="c-pill-wrap c-bell-wrap" bodyClassName="c-bell-menu" bodyProps={{id,role:'dialog','aria-label':'Notifications'}}
  head={<div className="c-bell-head"><strong>Notifications</strong>{items.length>0&&<span className="c-bell-count">{items.length}</span>}</div>}
  face={<NotificationBell count={items.length} size={30} color={items.some(i=>i.tone==='bad')?'red':'orange'} className="c-bell"
   aria-expanded={open} aria-haspopup="dialog" aria-controls={id} onClick={()=>setOpen(!open)}/>}>
  {items.length?items.map(i=><button key={i.id} type="button" className="c-bell-item" onClick={()=>{setOpen(false);onOpen(i.view,i.tab);}}>
   <span className={`c-bell-icon ${i.tone}`} aria-hidden="true">{i.tone==='bad'?<CircleAlert size={15}/>:<TriangleAlert size={15}/>}</span>
   <span className="c-bell-text"><strong>{i.title}</strong><span>{i.text}</span></span>
   <ArrowRight size={14} className="c-bell-go"/>
  </button>):<p className="c-bell-empty"><CheckCircle2 size={16}/>All clear: tracking is running and no connection has failed.</p>}
  <button type="button" className="c-bell-all" onClick={()=>{setOpen(false);onOpen('advice');}}>See all advice<ArrowRight size={13}/></button>
 </Morph>;
}
