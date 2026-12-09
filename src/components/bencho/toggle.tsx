'use client';
// Adapted from Bencho's toggle (https://bencho.dev/blocks/liq-toggle), MIT: see components/bencho/LICENSE.
// The droplet and its springs are Bencho's, drawn at a form-row size and driven by the caller's state.

import {useEffect} from 'react';
import {animate,motion,useMotionValue,useReducedMotion,useSpring,useTransform,useVelocity} from 'motion/react';
import './tokens.css';
import './toggle.css';

/**
 * A switch whose thumb is a droplet: it stretches along the track as it slides and comes
 * back round as it lands, keeping its area (wider means flatter). The track turns to ink
 * when on. It swells a hair under the pointer. A real switch: Space or Enter toggles it,
 * a label around it toggles it, and the state is the caller's.
 */
const TRACK=40,THUMB=16,PAD=3,SHUT=PAD,OPEN=TRACK-THUMB-PAD;
// Bencho's rest spring (speed 50) and its velocity smoothing, unchanged.
const SETTLE={type:'spring' as const,stiffness:170,damping:21.5,mass:.9};
const STRETCH=.36;

export function Toggle({checked,onChange,disabled,className='',...rest}:{checked:boolean;onChange:(checked:boolean)=>void;disabled?:boolean;className?:string}&Omit<React.ButtonHTMLAttributes<HTMLButtonElement>,'onChange'|'role'|'type'>){
 const still=useReducedMotion()??false;
 const x=useMotionValue(checked?OPEN:SHUT),vel=useVelocity(x),eased=useSpring(vel,{stiffness:380,damping:34,mass:.6});
 // The travel here is 18px against the block's 46, so speeds are scaled to match its stretch.
 const lengthen=(v:number)=>1+Math.min(.4,Math.abs(v)/240)*STRETCH;
 const wide=useTransform(eased,v=>lengthen(v)),tall=useTransform(eased,v=>1/lengthen(v));
 useEffect(()=>{const run=animate(x,checked?OPEN:SHUT,still?{duration:0}:SETTLE);return()=>run.stop();},[checked,still,x]);
 return <button {...rest} type="button" role="switch" aria-checked={checked} disabled={disabled} data-on={checked} className={`bn-toggle ${className}`}
  onClick={e=>{rest.onClick?.(e);if(!e.defaultPrevented)onChange(!checked);}}>
  <motion.span className="bn-toggle-thumb" aria-hidden="true" style={still?{x}:{x,scaleX:wide,scaleY:tall}}/>
 </button>;
}
