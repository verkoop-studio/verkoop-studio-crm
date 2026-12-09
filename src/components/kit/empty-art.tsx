// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
// Drawings for empty states and promo boxes, in the setup's style (features/onboarding/onboarding-art.tsx): a scene in the accent
// with one highlight in green. Strokes use currentColor; fills use --art-fill (a pale tint) and --art-hi (the
// highlight), so a navy promo box can turn them light in CSS.
export type ArtName='money'|'box'|'megaphone'|'envelope'|'people'|'plug'|'chart';
const base={width:88,height:88,viewBox:'0 0 88 88',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round' as const,strokeLinejoin:'round' as const,'aria-hidden':true};

/** Notes and coins with a rising line: revenue and profit. */
function Money(){
 return <svg {...base}>
  <rect x="10" y="30" width="50" height="30" rx="5" fill="var(--art-fill)" transform="rotate(-8 35 45)"/>
  <rect x="16" y="36" width="50" height="30" rx="5" fill="var(--art-paper,#fff)"/>
  <circle cx="41" cy="51" r="7"/><path d="M41 47.5v7M39 49.2c0-1 1-1.6 2.2-1.6s2.1.6 2.1 1.4-1 1.3-2.1 1.5-2.2.6-2.2 1.6 1 1.6 2.2 1.6 2.2-.6 2.2-1.4"/>
  <path d="M22 42h4M56 60h4" opacity=".6"/>
  <ellipse cx="68" cy="70" rx="11" ry="4" fill="var(--art-fill)"/><path d="M57 70v-5c0 2.2 4.9 4 11 4s11-1.8 11-4v5c0 2.2-4.9 4-11 4s-11-1.8-11-4z" fill="var(--art-fill)"/>
  <ellipse cx="68" cy="65" rx="11" ry="4" fill="var(--art-paper,#fff)"/>
  <path d="M52 22l8-8 6 5 12-11" stroke="var(--art-hi)" strokeWidth="2.6"/><path d="M71 8h7v7" stroke="var(--art-hi)" strokeWidth="2.6"/>
 </svg>;
}
/** A parcel with a tick: orders. */
function Box(){
 return <svg {...base}>
  <path d="M14 30l30-14 30 14v32L44 76 14 62z" fill="var(--art-fill)"/>
  <path d="M14 30l30 14 30-14M44 44v32"/>
  <path d="M29 23l30 14v10" opacity=".7"/>
  <path d="M44 44l30-14" />
  <circle cx="70" cy="66" r="10" fill="var(--art-hi)" stroke="var(--art-hi)"/><path d="M65.6 66.2l3 3 5.6-6" stroke="#fff" strokeWidth="2.2"/>
 </svg>;
}
/** A megaphone with three waves: ads. */
function Megaphone(){
 return <svg {...base}>
  <path d="M16 38v14a4 4 0 0 0 4 4h6l30 14V20L26 34h-6a4 4 0 0 0-4 4z" fill="var(--art-fill)"/>
  <path d="M26 34v22M30 56l4 16h8l-3-13"/>
  <path d="M64 36c3 2 3 16 0 18M70 30c6 5 6 25 0 30M76 24c9 8 9 34 0 42" stroke="var(--art-hi)" strokeWidth="2.4"/>
 </svg>;
}
/** An envelope with a letter rising out: email. */
function Envelope(){
 return <svg {...base}>
  <rect x="24" y="12" width="40" height="34" rx="4" fill="var(--art-paper,#fff)"/><path d="M31 22h18M31 29h26M31 36h20" opacity=".55"/>
  <path d="M12 38l32 22 32-22v34a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z" fill="var(--art-fill)"/>
  <path d="M12 76l24-20M76 76L52 56"/>
  <circle cx="70" cy="18" r="9" fill="var(--art-hi)" stroke="var(--art-hi)"/><path d="M70 14v8M66 18h8" stroke="#fff" strokeWidth="2.2"/>
 </svg>;
}
/** Three people, the middle one in front: customers and audiences. */
function People(){
 return <svg {...base}>
  {[[22,40],[66,40]].map(([x,y])=><g key={x} opacity=".75"><circle cx={x} cy={y-10} r="7" fill="var(--art-fill)"/><path d={`M${x-12} ${y+18}a12 12 0 0 1 24 0`} fill="var(--art-fill)"/></g>)}
  <circle cx="44" cy="34" r="10" fill="var(--art-paper,#fff)"/><path d="M27 68a17 17 0 0 1 34 0z" fill="var(--art-paper,#fff)"/>
  <circle cx="62" cy="64" r="9" fill="var(--art-hi)" stroke="var(--art-hi)"/><path d="M58 64.3l2.8 2.8 5-5.4" stroke="#fff" strokeWidth="2.2"/>
 </svg>;
}
/** A plug meeting its socket: a source to connect. */
function Plug(){
 return <svg {...base}>
  <rect x="50" y="26" width="28" height="36" rx="8" fill="var(--art-fill)"/><path d="M60 38v4M68 38v4" strokeWidth="2.6"/>
  <path d="M10 60c10 0 12-16 22-16"/>
  <rect x="30" y="34" width="14" height="20" rx="4" fill="var(--art-paper,#fff)"/><path d="M44 38h8M44 50h8" strokeWidth="2.6"/>
  <path d="M56 70l4 4 8-8" stroke="var(--art-hi)" strokeWidth="2.6"/>
 </svg>;
}
/** Bars and a line on a card: a report. */
function Chart(){
 return <svg {...base}>
  <rect x="12" y="14" width="64" height="58" rx="7" fill="var(--art-paper,#fff)"/>
  <path d="M24 60V48M36 60V38M48 60V44M60 60V30" stroke="var(--art-fill-strong,currentColor)" strokeWidth="6" opacity=".35"/>
  <path d="M22 44l13-10 12 6 15-14" stroke="var(--art-hi)" strokeWidth="2.6"/>
  <path d="M20 22h16" opacity=".6"/>
 </svg>;
}
const ART:Record<ArtName,()=>React.ReactElement>={money:Money,box:Box,megaphone:Megaphone,envelope:Envelope,people:People,plug:Plug,chart:Chart};
export function EmptyArt({name}:{name:ArtName}){const A=ART[name];return <span className="c-art" aria-hidden="true"><A/></span>;}
