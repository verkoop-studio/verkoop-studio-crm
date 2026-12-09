// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
// Line illustrations for the setup's big choice cards: a drawn scene in the accent with one
// highlight in green, instead of a small icon in a tile. Strokes use currentColor (the card's accent); fills use
// --art-fill (a pale tint) and --art-hi (the highlight), so a chosen card can deepen them in CSS.
export type Art={className?:string};
const base={width:64,height:64,viewBox:'0 0 64 64',fill:'none',stroke:'currentColor',strokeWidth:1.6,strokeLinecap:'round' as const,strokeLinejoin:'round' as const,'aria-hidden':true};

/** A shop front with a striped awning and a rising chart in its window: my own business. */
export function OwnBusinessArt({className}:Art){
 return <svg {...base} className={className}>
  <path d="M10 26v28h44V26" fill="var(--art-fill)"/>
  <path d="M8 16h48l-2 10H10z" fill="var(--art-fill)"/>
  <path d="M10 26a5.5 5.5 0 0 0 11 0a5.5 5.5 0 0 0 11 0a5.5 5.5 0 0 0 11 0a5.5 5.5 0 0 0 11 0"/>
  <path d="M19 16l-2 10M30 16l-.6 10M41 16l.6 10M51 16l1.6 10" opacity=".55"/>
  <path d="M12 10h40v6H12z"/>
  <rect x="15" y="34" width="18" height="13" rx="2" fill="#fff"/>
  <path d="M18 44l4-4 3 2.5 5-5.5" stroke="var(--art-hi)" strokeWidth="1.8"/>
  <path d="M38 54V36h11v18"/>
  <circle cx="46" cy="45.5" r=".9" fill="currentColor"/>
  <path d="M6 54h52"/>
 </svg>;
}

/** Three clients joined to one hub: an agency with several businesses. */
export function AgencyArt({className}:Art){
 return <svg {...base} className={className}>
  <path d="M32 34L14 20M32 34l18-14M32 34v14" strokeDasharray="2.4 2.6" opacity=".6"/>
  <circle cx="32" cy="34" r="7" fill="var(--art-hi)" stroke="var(--art-hi)"/>
  <path d="M29 34.2l2.1 2.1 4-4.3" stroke="#fff" strokeWidth="1.8"/>
  {[[14,16],[50,16],[32,52]].map(([x,y])=><g key={`${x}-${y}`}>
   <circle cx={x} cy={y} r="9" fill="var(--art-fill)"/>
   <circle cx={x} cy={y-2.4} r="2.6"/>
   <path d={`M${x-4.4} ${y+5}a4.4 4.4 0 0 1 8.8 0`}/>
  </g>)}
 </svg>;
}

/** A browser window with a bag and orders climbing: an online store. */
export function OnlineStoreArt({className}:Art){
 return <svg {...base} className={className}>
  <rect x="6" y="10" width="46" height="36" rx="5" fill="var(--art-fill)"/>
  <path d="M6 18h46"/>
  <circle cx="11" cy="14" r=".9" fill="currentColor"/><circle cx="14.5" cy="14" r=".9" fill="currentColor"/><circle cx="18" cy="14" r=".9" fill="currentColor"/>
  <path d="M14 25h12l-1.4 13H15.4z" fill="#fff"/>
  <path d="M17 25v-1.5a3 3 0 0 1 6 0V25"/>
  <path d="M32 40V33M38 40V29M44 40V24" stroke="var(--art-hi)" strokeWidth="3.2"/>
  <rect x="36" y="38" width="22" height="18" rx="4" fill="#fff"/>
  <path d="M41 47h4M41 51h9" opacity=".6"/>
  <path d="M50 42.5l1.5 1.5 3-3.2" stroke="var(--art-hi)" strokeWidth="1.8"/>
 </svg>;
}

/** A funnel turning form leads into a won deal: leads and pipeline. */
export function LeadsArt({className}:Art){
 return <svg {...base} className={className}>
  <path d="M8 12h48L38 33v15l-12 6V33z" fill="var(--art-fill)"/>
  <path d="M14 18.5h36" opacity=".55"/>
  <circle cx="20" cy="6" r="2" fill="currentColor" stroke="none"/><circle cx="32" cy="4.5" r="2" fill="currentColor" stroke="none"/><circle cx="44" cy="6" r="2" fill="currentColor" stroke="none"/>
  <circle cx="50" cy="50" r="8" fill="var(--art-hi)" stroke="var(--art-hi)"/>
  <path d="M46.6 50.2l2.3 2.3 4.4-4.7" stroke="#fff" strokeWidth="1.8"/>
 </svg>;
}

/** A sheet with rows and a column being lifted out: a list you already have. */
export function ListArt({className}:Art){
 return <svg {...base} className={className}>
  <rect x="8" y="8" width="38" height="46" rx="5" fill="var(--art-fill)"/>
  <path d="M8 18h38M8 28h38M8 38h38M21 8v46" opacity=".55"/>
  <rect x="30" y="30" width="26" height="26" rx="6" fill="#fff"/>
  <path d="M43 50V37M38 42l5-5 5 5" stroke="var(--art-hi)" strokeWidth="1.8"/>
 </svg>;
}

/** A pencil writing the first row on an empty card: adding leads by hand. */
export function HandArt({className}:Art){
 return <svg {...base} className={className}>
  <rect x="6" y="12" width="44" height="40" rx="6" fill="var(--art-fill)"/>
  <path d="M14 24h20M14 32h12" opacity=".55"/>
  <path d="M14 42h8" stroke="var(--art-hi)" strokeWidth="2.4"/>
  <path d="M40 44l14-14 4 4-14 14-6 2z" fill="#fff"/>
  <path d="M50 34l4 4"/>
 </svg>;
}
