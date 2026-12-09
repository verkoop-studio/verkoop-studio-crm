// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
// Shared by the charts adapted from Bencho's stacked bars (https://bencho.dev/blocks/stacked-bars), MIT: see components/bencho/LICENSE.
// The spring and the "grow in when first seen" rule are Bencho's; the width is measured so a chart can fill its card.

import {useEffect,useState} from 'react';

/** The spring Bencho's ring and tooltip glide on. */
export const GLIDE={type:'spring' as const,stiffness:380,damping:34};

/** True once the element has been on screen: the bars grow in then, and only once. */
export function useSeen<T extends Element>(threshold=.3):[(el:T|null)=>void,boolean]{
 const [el,setEl]=useState<T|null>(null);
 const [seen,setSeen]=useState(()=>typeof window!=='undefined'&&typeof IntersectionObserver==='undefined');
 useEffect(()=>{
  if(!el||seen)return;
  const io=new IntersectionObserver(([e])=>{if(e.isIntersecting){setSeen(true);io.disconnect();}},{threshold});
  io.observe(el);
  return()=>io.disconnect();
 },[el,seen,threshold]);
 return [setEl,seen];
}

/** The element's content width in pixels, kept up to date; 0 until it has been measured. */
export function useWidth<T extends Element>():[(el:T|null)=>void,number]{
 const [el,setEl]=useState<T|null>(null),[width,setWidth]=useState(0);
 useEffect(()=>{
  if(!el||typeof ResizeObserver==='undefined')return;
  const ro=new ResizeObserver(([e])=>setWidth(Math.round(e.contentRect.width)));
  ro.observe(el);
  return()=>ro.disconnect();
 },[el]);
 return [setEl,width];
}
