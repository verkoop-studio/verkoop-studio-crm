// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
import {useLayoutEffect,useRef,useState} from 'react';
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
 const box=useRef<HTMLDivElement>(null),[top,setTop]=useState<number>(),[side,setSide]=useState(align);
 const kick=side==='right'?10:-10;
 // On phones the top bar scrolls sideways, so the panel is pinned to the screen just under its control.
 useLayoutEffect(()=>{if(open&&box.current){const r=box.current.getBoundingClientRect();setTop(r.bottom+8);setSide(align==='left'&&r.left>window.innerWidth*.62?'right':align);}},[open,align]);
 // The reveal is a clip that opens downward; it reaches past the box so the shadow is not cut.
 const shut='inset(-24px -40px 100% -40px round 12px)',wide='inset(-24px -40px -60px -40px round 12px)';
 return <div ref={wrapRef} className={`c-morph ${className}`} data-open={open||undefined} style={top==null?undefined:{'--morph-top':`${top}px`} as React.CSSProperties}>
  <div ref={box} className="c-morph-face">{face}</div>
  <AnimatePresence>
   {open&&<motion.div key="window" className={`c-morph-window ${side}`}
    initial={still?{opacity:0}:{opacity:0,y:-10,clipPath:shut}} animate={{opacity:1,y:0,clipPath:wide}}
    exit={still?{opacity:0}:{opacity:0,y:-6,clipPath:shut,transition:{duration:.16,ease:[.4,0,1,1]}}} transition={t({...GROW,opacity:{duration:.08}})}>
    {head&&<div className="c-morph-head">{head}</div>}
    <motion.div {...bodyProps} className={`c-morph-body ${bodyClassName}`}
     initial={still?false:{opacity:0,x:kick,y:-14}} animate={{opacity:1,x:0,y:0}} transition={t(ARRIVE)}>{children}</motion.div>
   </motion.div>}
  </AnimatePresence>
 </div>;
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
