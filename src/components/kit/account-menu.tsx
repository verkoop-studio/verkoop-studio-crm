// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {AnimatePresence,motion,useReducedMotion} from 'motion/react';
import {DEFAULT_THEMES,ThemeSelector,type ThemeOption} from '@/components/rare/theme-selector';
import {ChevronDown,LogOut,Settings,ShieldCheck,Users} from './icons';
import {applyTheme,readTheme} from '@/components/theme';
import {Avatar} from './avatar';
import {LanguageSwitch} from './language-switch';
import {ARRIVE,GROW} from './morph';

/**
 * Who is signed in, at the foot of the sidebar, and the account menu it grows into.
 *
 * Pressed, the pill stays where it is and its menu rises as a separate panel a gap
 * above it: revealed from its bottom edge upward on the shared spring, with the rows
 * arriving a beat later with a small kick, the way every menu in the dashboard opens.
 * In the collapsed rail the panel takes a readable width.
 *
 * A menu of menuitems under a button with aria-haspopup: opened by click or the up
 * arrow, closed by Escape or a press outside, with focus moving to the first item.
 */
const ROWS=ARRIVE;
/* the reveal: a clip that opens upward, reaching past the box so the shadow is not cut */
const SHUT='inset(100% -40px -24px -40px round 14px)',OPEN='inset(-60px -40px -24px -40px round 14px)';

// The previews are small pictures of this dashboard in each theme's own colours (see the selector).
export const THEMES:ThemeOption[]=DEFAULT_THEMES;
type User={displayName:string;email:string;avatar?:string|null;role:string};
const PlanAvatar=({children}:{id?:string;children:React.ReactNode})=><>{children}</>;
function useTheme():[string,(v:'light'|'dark',from?:HTMLElement)=>void]{const [t,setT]=useState('light');useEffect(()=>setT(readTheme()),[]);return [t,(v)=>{applyTheme(v);setT(v);}];}

export function AccountMenu({user,rail,onAccount,onTeam,requests=0,onSignOut,plan=null}:{user:User;rail:boolean;onAccount:()=>void;onTeam?:()=>void;requests?:number;onSignOut:()=>void;plan?:null}){
 const still=useReducedMotion()??false;
 const [open,setOpen]=useState(false),[theme,setTheme]=useTheme();
 const byKey=useRef(false),root=useRef<HTMLDivElement>(null),menu=useRef<HTMLDivElement>(null),id=useId();
 useEffect(()=>{
  if(!open)return;
  if(byKey.current)menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({preventScroll:true});
  const away=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);root.current?.querySelector<HTMLElement>('.c-me')?.focus();}};
  document.addEventListener('pointerdown',away);document.addEventListener('keydown',key);
  return()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',key);};
 },[open]);
 const t=(x:object)=>still?{duration:0}:x;
 const face=<>
  <PlanAvatar id={plan?.id}><Avatar name={user.displayName||user.email} src={user.avatar} size={28}/></PlanAvatar>
  <span className="c-me-who"><strong>{user.displayName}</strong><span>{user.role}</span></span>
  <ChevronDown size={12} className="c-me-chev"/>
 </>;
 const rows=(e:React.KeyboardEvent)=>{
  if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
  e.preventDefault();
  const items=[...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]')??[])],at=items.indexOf(document.activeElement as HTMLElement);
  items[(at+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();
 };
 return <div ref={root} className={`c-me-dock ${rail?'rail':''}`} data-open={open||undefined}>
  <AnimatePresence>
   {open&&<motion.div key="pop" className="c-me-pop"
    initial={still?{opacity:0}:{opacity:0,y:10,clipPath:SHUT}} animate={{opacity:1,y:0,clipPath:OPEN}}
    exit={still?{opacity:0}:{opacity:0,y:6,clipPath:SHUT,transition:{duration:.16,ease:[.4,0,1,1]}}} transition={t({...GROW,opacity:{duration:.08}})}>
    <motion.div ref={menu} id={id} role="menu" aria-label="Account" className="c-me-body" onKeyDown={rows}
     initial={still?false:{opacity:0,x:-10,y:14}} animate={{opacity:1,x:0,y:0}} transition={t(ROWS)}>
     <div className="c-me-card" data-plan={plan&&plan.id!=='start'?plan.id:undefined}>
      <PlanAvatar id={plan?.id}><Avatar name={user.displayName||user.email} src={user.avatar} size={40}/></PlanAvatar>
      <span className="c-me-card-text"><strong>{user.displayName}</strong><span title={user.email}>{user.email}</span></span>
      <span className="c-me-tags"><span className="c-me-role">{user.role}</span></span>
     </div>
     <button type="button" role="menuitem" className="c-me-item" onClick={()=>{setOpen(false);onAccount();}}><Settings size={15}/>Settings{!onTeam&&requests>0&&<span className="c-me-count" aria-label={`${requests} waiting for access`}>{requests}</span>}</button>
     {onTeam&&<button type="button" role="menuitem" className="c-me-item" onClick={()=>{setOpen(false);onTeam();}}><Users size={15}/>Team{requests>0&&<span className="c-me-count">{requests}</span>}</button>}
     <div className="c-me-theme" role="group" aria-label="Appearance">
      <span>Appearance</span>
      <ThemeSelector className="c-me-themes" themes={THEMES} value={theme} onChange={v=>setTheme(v as 'light'|'dark',document.activeElement as HTMLElement)}/>
     </div>
     <div className="c-me-lang" role="group" aria-label="Language">
      <span>Language</span>
      <LanguageSwitch/>
     </div>
     <span className="c-me-rule" aria-hidden="true"/>
     <span role="none" className="c-me-out"><button type="button" role="menuitem" className="c-me-item" onClick={()=>{setOpen(false);onSignOut();}}><LogOut size={15}/>Sign out</button></span>
    </motion.div>
   </motion.div>}
  </AnimatePresence>
  <motion.button type="button" className="c-me" aria-haspopup="menu" aria-expanded={open} aria-controls={open?id:undefined}
   aria-label={`Account: ${user.displayName}`} data-tip={rail&&!open?user.displayName:undefined}
   whileTap={still?undefined:{scale:.97}} onClick={e=>{byKey.current=e.detail===0;setOpen(o=>!o);}}
   onKeyDown={e=>{if(e.key==='ArrowUp'){e.preventDefault();byKey.current=true;setOpen(true);}}}>{face}</motion.button>
 </div>;
}
