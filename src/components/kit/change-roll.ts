// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
import {useEffect} from 'react';

/**
 * A choice settles in instead of snapping. When the viewer picks a dropdown option, a switch, a filter or a
 * checkbox, the parts of the page's cards that changed because of it roll in with the refresh's motion
 * (shell/refresh-roll), shorter and lighter: a few pixels up from below, out of a soft smear, a beat apart from
 * card to card. Only what changed moves: a card whose figures stayed the same stays still, and the part of a
 * card holding the control that was used never moves under the pointer. Changes that arrive a little later
 * (a filter that loads) still settle in, as long as they land within the moment after the choice.
 * With reduced motion nothing moves.
 */
const CARDS='.c-kpi,.c-card,.c-strip';
const TRIGGERS='[role=option],[role=menuitemradio],[role=menuitemcheckbox],[role=radio],[role=tab],.c-seg button,.c-kpi-eye,input[type=checkbox],input[type=radio],select';
const WINDOW=1500,STAGGER=35,MAX_DELAY=280;

// What a part of a card shows: its words and the shape of anything it draws.
function signature(el:Element){
 let marks='';
 el.querySelectorAll('path,rect,circle,polyline').forEach(m=>{marks+=(m.getAttribute('d')?.length??0)+(m.getAttribute('height')??'')+(m.getAttribute('points')?.length??'')+',';});
 return el.textContent+'|'+el.childElementCount+'|'+marks;
}

function cardsIn(root:Element){
 const all=[...root.querySelectorAll<HTMLElement>(CARDS)];
 return all.filter(el=>!all.some(o=>o!==el&&o.contains(el)));
}

export function useChangeRoll(){
 useEffect(()=>{
  const still=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let round:{at:number;control:Element;before:Map<Element,string>;rolled:WeakSet<Element>;order:number}|null=null;
  let mo:MutationObserver|null=null,frame=0,stop=0;

  const check=()=>{
   frame=0;
   const r=round;if(!r)return;
   const root=document.querySelector('main');if(!root)return;
   const seen=cardsIn(root).map(el=>({el,box:el.getBoundingClientRect()})).filter(({box})=>box.width>0&&box.bottom>0&&box.top<window.innerHeight)
    .sort((a,b)=>Math.round(a.box.top/12)-Math.round(b.box.top/12)||a.box.left-b.box.left);
   for(const {el:card} of seen){
    // a card the refresh is rolling out is the refresh's to bring back
    if(card.dataset.roll)continue;
    const parts=[...card.children].filter(c=>!r.rolled.has(c)&&!c.contains(r.control)&&!c.matches('.c-seg,.c-controls,.c-card-head:has(.c-seg)'));
    // a part that is new rolls in; so does a card that appeared because of the choice, unless the choice was a tab, which opens a page of its own
    const fresh=!r.before.has(card)&&!r.control.matches('[role=tab]');
    const moved=parts.filter(c=>r.before.has(c)?r.before.get(c)!==signature(c):r.before.has(card)||fresh);
    if(!moved.length)continue;
    const delay=Math.min(MAX_DELAY,r.order++*STAGGER);
    for(const c of moved){
     r.rolled.add(c);
     (c as HTMLElement).animate(
      [{transform:'translateY(10px)',filter:'blur(3px)',opacity:0},{transform:'translateY(0)',filter:'blur(0)',opacity:1}],
      {duration:440,delay,easing:'cubic-bezier(.3,1.2,.4,1)',fill:'backwards'});
    }
   }
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(check);};

  const end=()=>{mo?.disconnect();mo=null;round=null;cancelAnimationFrame(frame);frame=0;};
  const begin=(control:Element)=>{
   const root=document.querySelector('main');
   if(!root||still())return;
   end();
   const before=new Map<Element,string>();
   for(const card of cardsIn(root)){before.set(card,'');for(const c of card.children)before.set(c,signature(c));}
   round={at:performance.now(),control,before,rolled:new WeakSet(),order:0};
   mo=new MutationObserver(schedule);
   mo.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['d','height','points']});
   clearTimeout(stop);stop=window.setTimeout(end,WINDOW);
  };

  const onPick=(e:Event)=>{
   const t=e.target as Element|null;
   if(e instanceof KeyboardEvent&&e.key!=='Enter'&&e.key!==' ')return;
   const control=t?.closest?.(TRIGGERS);
   // a choice inside a dialog (a form, a setting) changes the dialog, not the page behind it
   if(control&&!control.closest('dialog,[role=dialog]')||control?.closest('.c-sel-list,.c-menu'))begin(control);
  };
  document.addEventListener('pointerdown',onPick,true);
  document.addEventListener('keydown',onPick,true);
  return()=>{end();clearTimeout(stop);document.removeEventListener('pointerdown',onPick,true);document.removeEventListener('keydown',onPick,true);};
 },[]);
}
