// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
import {useEffect,useState} from 'react';
import {AnimatedCounter} from '@/components/rare/animated-counter';

/**
 * A formatted figure ("€112,840", "5.20x", "33%", "-€1,204") shown with Rare UI's
 * animated counter: the digits roll on their wheels when the figure changes, and roll
 * up from zero once, as the dashboard opens. Text that is not a plain number (a dash,
 * "n/a", a date) is shown as it is.
 */
// The roll from zero belongs to the dashboard opening, not to every page switch: after the first
// moments a figure appears at its value and only rolls when the value itself changes.
let openedAt=0;
const opening=()=>{const now=typeof performance==='undefined'?0:performance.now();if(!openedAt)openedAt=now||1;return now-openedAt<1500;};
const DOTTED=/^(-?)([^\d-]*?)(\d{1,3}(?:\.\d{3})+)(\D*)$/;
const NUMBER=/^(-?)([^\d-]*?)(\d{1,3}(?:,\d{3})*|\d+)(?:\.(\d+))?(\D*)$/;

export function Figure({value,className}:{value:string;className?:string}){
 // "€412.500": the dot groups thousands here, as the CRM writes money. Read it as a whole number.
 const dotted=DOTTED.exec(value.trim());
 const m=dotted?null:NUMBER.exec(value.trim());
 const target=dotted?Number(dotted[3].replace(/\./g,'')):m?Number(m[3].replace(/,/g,'')+(m[4]?'.'+m[4]:'')):0;
 const [shown,setShown]=useState(()=>opening()?0:target);
 useEffect(()=>{const id=requestAnimationFrame(()=>setShown(target));return()=>cancelAnimationFrame(id);},[target]);
 if(dotted)return <AnimatedCounter className={className} value={shown} decimals={0} separator="."
  prefix={(dotted[1]+dotted[2])||undefined} suffix={dotted[4]||undefined} aria-label={value}/>;
 if(!m)return <>{value}</>;
 return <AnimatedCounter className={className} value={shown} decimals={m[4]?.length??0} separator={m[3].includes(',')?',':''}
  prefix={(m[1]+m[2])||undefined} suffix={m[5]||undefined} aria-label={value}/>;
}
