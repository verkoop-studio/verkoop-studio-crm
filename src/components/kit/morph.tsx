// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
import {useCallback,useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {AnimatePresence,motion,useReducedMotion} from 'motion/react';

/**
 * How every dropdown opens: one family of springs, shared by the sidebar menus that grow in
 * place and the toolbar menus that open as a panel under their control.
 *
 * First built for the account menu, now shared. The box you pressed stretches out from
 * its corner, the control's face glides with the growth instead of stretching, and the
 * rows arrive a beat after the box with a small kick from the corner it grew out of.
 * Closing runs the same way back. With reduced motion everything simply appears.
 */
export const GROW={type:'spring' as const,bounce:.06,duration:.42};
export const GLIDE={type:'spring' as const,bounce:.1,duration:.42};
export const ARRIVE={type:'spring' as const,bounce:.08,duration:.4,delay:.05};

/**
 * A control with a menu that opens as its own panel under it.
 *
 * The control stays exactly as it is in its row. The panel is a separate window that drops
 * from just under the control: it is revealed from its top edge downward on the box's
 * spring, and its rows arrive a beat later with the same small kick. Closing draws it back
 * up. (The sidebar's account and business menus still grow in place; this is for controls
 * in a toolbar, where the control should stay readable while its menu is open.)
 * - `face` is the control.
 * - `head` is a title row at the top of the panel (the bell's "Notifications").
 * - `align` is the edge of the control the panel lines up with.
 */
export function Morph({open,align='left',face,head,children,className='',bodyClassName='',bodyProps,wrapRef}:{
 open:boolean;align?:'left'|'right';face:React.ReactNode;head?:React.ReactNode;children:React.ReactNode;className?:string;bodyClassName?:string;
 bodyProps?:{id?:string;role?:string;'aria-label'?:string};wrapRef?:React.Ref<HTMLDivElement>;
}){
 const still=useReducedMotion()??false,t=(x:object)=>still?{duration:0}:x;
 const owner=useId(),box=useRef<HTMLDivElement>(null),win=useRef<HTMLDivElement>(null);
 const [spot,setSpot]=useState<Spot|null>(null);
 // The panel lives at the top of the page, not inside the control's card, side panel or table, so no
 // container can cut it off. It lines up with the control, opens upward when there is no room below,
 // slides sideways to stay on screen, and follows the control while the page scrolls.
 const place=useCallback(()=>{
  const face=box.current,panel=win.current;if(!face)return;
  const r=face.getBoundingClientRect(),vw=window.innerWidth,vh=window.innerHeight,gap=8,edge=12;
  const w=panel?.offsetWidth??0,h=panel?.scrollHeight??0;
  const phone=vw<=900&&!!face.closest('.c-controls');
  const below=vh-r.bottom-gap-edge,above=r.top-gap-edge,up=h>below&&above>below;
  const room=Math.max(160,up?above:below);
  let left=align==='right'?r.right-w:r.left;
  if(left+w>vw-edge)left=r.right-w;
  if(left<edge)left=r.left;
  left=Math.max(edge,Math.min(left,vw-w-edge));
  setSpot(phone?{left:16,right:16,top:r.bottom+gap,up:false,room:vh-r.bottom-gap-16,side:'left'}
   :{left,top:up?undefined:r.bottom+gap,bottom:up?vh-r.top+gap:undefined,up,room,side:left+w/2<r.left+r.width/2?'right':'left'});
 },[align]);
 useLayoutEffect(()=>{if(!open){setSpot(null);return;}place();const f=requestAnimationFrame(place);return()=>cancelAnimationFrame(f);},[open,place]);
 useEffect(()=>{
  if(!open)return;
  let frame=0;const again=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(place);};
  window.addEventListener('scroll',again,true);window.addEventListener('resize',again);
  const grow=typeof ResizeObserver!=='undefined'&&win.current?new ResizeObserver(again):null;if(grow&&win.current)grow.observe(win.current);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',again,true);window.removeEventListener('resize',again);grow?.disconnect();};
 },[open,place]);
 const up=spot?.up??false,kick=spot?.side==='right'?10:-10;
 // The reveal is a clip that opens away from the control; it reaches past the box so the shadow is not cut.
 const shut=up?'inset(100% -40px -24px -40px round 12px)':'inset(-24px -40px 100% -40px round 12px)',wide='inset(-24px -40px -60px -40px round 12px)';
 const style:React.CSSProperties={position:'fixed',left:spot?.left??-9999,right:spot?.right,top:spot?.top,bottom:spot?.bottom,
  width:spot?.right!=null?'auto':undefined,maxHeight:spot?spot.room:undefined,visibility:spot?undefined:'hidden',transformOrigin:up?'bottom':'top'};
 return <div ref={wrapRef} className={`c-morph ${className}`} data-open={open||undefined} data-morph={owner}>
  <div ref={box} className="c-morph-face">{face}</div>
  {typeof document!=='undefined'&&createPortal(<div className="c-shell c-shell-portal"><AnimatePresence>
   {open&&<motion.div ref={win} key="window" data-morph-of={owner} className={`c-morph-window ${spot?.side??align}${up?' up':''}`} style={style}
    initial={still?{opacity:0}:{opacity:0,y:up?10:-10,clipPath:shut}} animate={{opacity:1,y:0,clipPath:wide}}
    exit={still?{opacity:0}:{opacity:0,y:up?6:-6,clipPath:shut,transition:{duration:.16,ease:[.4,0,1,1]}}} transition={t({...GROW,opacity:{duration:.08}})}>
    {head&&<div className="c-morph-head">{head}</div>}
    <motion.div {...bodyProps} className={`c-morph-body ${bodyClassName}`}
     initial={still?false:{opacity:0,x:kick,y:up?14:-14}} animate={{opacity:1,x:0,y:0}} transition={t(ARRIVE)}>{children}</motion.div>
   </motion.div>}
  </AnimatePresence></div>,document.body)}
 </div>;
}

type Spot={left:number;right?:number;top?:number;bottom?:number;up:boolean;room:number;side:'left'|'right'};

/** True when a pointer landed on the control or on its panel, wherever on the page the panel is. */
export function insideMorph(wrap:HTMLElement|null|undefined,target:EventTarget|null){
 if(!wrap||!(target instanceof Node))return false;
 if(wrap.contains(target))return true;
 const owner=wrap.dataset.morph,el=target instanceof Element?target:target.parentElement;
 return !!owner&&!!el?.closest(`[data-morph-of="${CSS.escape(owner)}"]`);
}

/**
 * The same motion for a section that opens in place (an advice item, a setup step, a
 * connection row): the space grows open on the box's spring, and the content arrives a
 * beat later with the same small kick. Closing folds it away again.
 */
export function Unfold({open,children}:{open:boolean;children:React.ReactNode}){
 const still=useReducedMotion()??false;
 return <AnimatePresence initial={false}>
  {/* One calm motion, no bounce: the height eases open while the contents settle a few pixels down into place;
      closing, the contents fade first and the height folds after them, so nothing is clipped mid-move. */}
  {open&&<motion.div key="unfold" className="c-unfold"
   initial={still?{opacity:0}:{height:0,opacity:0}} animate={{height:'auto',opacity:1}}
   exit={still?{opacity:0}:{height:0,opacity:0,transition:{height:{duration:.3,ease:[.4,0,.2,1],delay:.04},opacity:{duration:.16,ease:'easeOut'}}}}
   transition={still?{duration:0}:{height:{duration:.38,ease:[.22,1,.36,1]},opacity:{duration:.18}}}>
   <motion.div initial={still?false:{opacity:0,y:-6}} animate={{opacity:1,y:0}} exit={still?undefined:{opacity:0,y:-4,transition:{duration:.14,ease:'easeIn'}}}
    transition={still?{duration:0}:{duration:.32,ease:[.22,1,.36,1],delay:.06}}>{children}</motion.div>
  </motion.div>}
 </AnimatePresence>;
}
