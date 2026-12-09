/**
 * Eases in what a tab, filter or segmented control adds to a container, and nothing else.
 * Call it just before the change: it watches the container until the next frame, then fades
 * up only the elements that arrived (the outermost of each). What stays on the page stays
 * still, so a tab change never looks like the page loading again.
 */
const EASE='cubic-bezier(.22,1,.36,1)';

export function easeNew(el:Element|null|undefined){
 if(!el||typeof MutationObserver==='undefined'||typeof requestAnimationFrame==='undefined')return;
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 const added=new Set<HTMLElement>();
 const take=(list:MutationRecord[])=>{for(const r of list)r.addedNodes.forEach(n=>{if(n instanceof HTMLElement)added.add(n);});};
 const watch=new MutationObserver(take);
 watch.observe(el,{childList:true,subtree:true});
 requestAnimationFrame(()=>{
  take(watch.takeRecords());watch.disconnect();
  const all=[...added].filter(n=>n.isConnected);
  const outer=all.filter(n=>!all.some(o=>o!==n&&o.contains(n)));
  outer.slice(0,12).forEach((n,i)=>n.animate?.([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:340,delay:Math.min(i,4)*40,easing:EASE,fill:'backwards'}));
 });
}
