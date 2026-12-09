/**
 * A person's avatar: their photo when there is one, otherwise their initials on one of Bencho's
 * soft radial orbs (https://bencho.dev/blocks/picker, MIT: see components/bencho/LICENSE), picked
 * from their name, so the same person always gets the same orb. A company gets the same on a
 * rounded square, so a person and a company are told apart at a glance.
 */
/* a saturated middle opening out through a neighbouring hue to a lighter rim, sized to the circle */
const ORBS:string[]=[
 'radial-gradient(circle closest-side,#f03c97 0%,#f4518f 34%,#f97c7c 68%,#fdb06b 100%)',
 'radial-gradient(circle closest-side,#8b3cf0 0%,#a24fe6 34%,#d071c8 68%,#f6a0b8 100%)',
 'radial-gradient(circle closest-side,#3c5df0 0%,#4f7cf0 34%,#5fb0f2 68%,#7fe0f0 100%)',
 'radial-gradient(circle closest-side,#12b5a0 0%,#2fc39a 34%,#7bd88a 68%,#c8ec7a 100%)',
 'radial-gradient(circle closest-side,#4a3cf0 0%,#6a4fe8 34%,#a874d8 68%,#f0a2c8 100%)',
 'radial-gradient(circle closest-side,#ff4f6e 0%,#ff6a78 34%,#ff9a8a 68%,#ffcf9e 100%)',
 'radial-gradient(circle closest-side,#b03cf0 0%,#9c55ee 34%,#7d86f0 68%,#6fb6f6 100%)',
 'radial-gradient(circle closest-side,#10b981 0%,#26c39a 34%,#5fd6c6 68%,#9eeaf0 100%)',
 'radial-gradient(circle closest-side,#2f9bf0 0%,#4cb0ee 34%,#7fd0d8 68%,#b4f0c8 100%)',
 'radial-gradient(circle closest-side,#d63cf0 0%,#e351c8 34%,#f07f96 68%,#fbb46e 100%)',
 'radial-gradient(circle closest-side,#2443d6 0%,#4d5de2 34%,#8b8ae8 68%,#c9b8f4 100%)',
 'radial-gradient(circle closest-side,#0e7490 0%,#1d8fa8 34%,#4fbcc0 68%,#9ee6d8 100%)',
];
function hash(s:string){let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h);}
export function initialsOf(name:string){return name.trim().split(/[\s@._-]+/).filter(Boolean).map(w=>w[0]).join('').slice(0,2).toUpperCase()||'?';}

export function Avatar({name,src,size=28,ring=false,square=false,className=''}:{name:string;src?:string|null;size?:number;ring?:boolean;square?:boolean;className?:string}){
 return <span className={`c-av ${ring?'is-ring':''} ${square?'square':''} ${className}`} aria-hidden="true"
  style={{width:size,height:size,fontSize:Math.max(9,Math.round(size*.38)),backgroundImage:src?undefined:ORBS[hash(name.toLowerCase())%ORBS.length]}}>
  {src?<img src={src} alt="" width={size} height={size}/>:initialsOf(name)}
 </span>;
}

