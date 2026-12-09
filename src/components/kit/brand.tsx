// Brand marks from the dashboard's shared UI: a platform's real logo, or a lettered tile in its colour.
import {Globe,HelpCircle,Mail,MousePointer2,ShoppingBag} from './icons';
import {DARK_INK,MARK_FOR,PLATFORM_MARKS} from './platform-marks';
export const COLORS:Record<string,string>={Meta:'#0a7cff',Google:'#34a853',TikTok:'var(--vsp-ch-tiktok)',OpenAI:'#10a37f',Email:'#7c3aed',Direct:'#94a3b8',Organic:'#14b8a6',Unattributed:'#cbd5e1'};
/**
 * The tile beside a channel, platform or source. A platform whose own mark we carry gets that mark
 * on a neutral chip, so the colour on screen is the brand's. Everything else — Direct, Organic,
 * Email, Unattributed, a site we only know by name — is a category, not a brand, and keeps its
 * neutral icon on the tinted chip rather than pretending to be one.
 * The box is the same size either way, so no table column moves.
 */
export function PlatformMark({name,size}:{name:string;size:number}){
 const key=MARK_FOR[name]??'',mark=PLATFORM_MARKS[key];
 if(!mark)return null;
 // Vendored static markup from shared/ui/platform-marks.ts, never anything a user or a provider sent.
 return <svg width={size} height={size} viewBox={mark.viewBox} fill={mark.fill} data-ink={DARK_INK.has(key)?'dark':undefined} role="presentation" dangerouslySetInnerHTML={{__html:mark.body}}/>;
}
export function Brand({channel,small=false}:{channel:string;small?:boolean}){
 const size=small?12:14,mark=MARK_FOR[channel];
 if(mark)return <span className={`c-brand mark ${small?'small':''}`} aria-hidden="true"><PlatformMark name={channel} size={size}/></span>;
 return <span className={`c-brand ${small?'small':''}`} style={{'--brand':COLORS[channel]??'#64748b'} as React.CSSProperties} aria-hidden="true">{channel==='Email'?<Mail size={size-1}/>:channel==='Shopify'?<ShoppingBag size={size-1}/>:channel==='Direct'?<MousePointer2 size={size-1}/>:channel==='Organic'?<Globe size={size-1}/>:channel==='Unattributed'?<HelpCircle size={size-1}/>:<Globe size={size-1}/>}</span>;
}
