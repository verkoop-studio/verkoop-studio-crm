// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
'use client';
// Marks that sit before a name in a row: a platform's logo (or a lettered tile when we carry no logo),
// a device icon, and a country's flag.
import {useEffect,useState} from 'react';
import {Brand} from './brand';
import {MARK_FOR} from './platform-marks';
import {Monitor,Smartphone,Tablet,Tv} from './icons';

// A lettered tile for a platform whose own mark we do not carry. The third entry is the glyph's
// colour: white reads below 4.5:1 on a light or mid fill, so those tiles take ink instead, and the
// email purple is one step darker than it was for the same reason (#8b5cf6 left white at 4.22:1).
const INK='#10131c';
export const PLATFORM_STYLE:Record<string,[string,string,string?]>={Facebook:['#1877f2','f'],Instagram:['#e1306c','ig'],'Audience Network':['#0866ff','an'],Messenger:['#0084ff','m'],Threads:['#111827','@'],Meta:['#0a7cff','∞'],Google:['#34a853','G'],Bing:['#0f7ad8','b'],TikTok:['var(--vsp-ch-tiktok)','♪'],YouTube:['#ff0000','▶'],Pinterest:['#e60023','p'],LinkedIn:['#0a66c2','in'],X:['#111827','x'],Snapchat:['#f7c600','s',INK],Mailchimp:['#7c3aed','@'],Klaviyo:['#7c3aed','@'],Resend:['#7c3aed','@'],Email:['#7c3aed','@'],Direct:['#94a3b8','→',INK],Other:['#64748b','·'],'Not tracked':['#cbd5e1','?',INK]};
export function SourceMark({platform}:{platform:string}){
 const [color,mark,ink]=PLATFORM_STYLE[platform]??PLATFORM_STYLE.Other;
 return MARK_FOR[platform]||['Email','Direct','Organic','Unattributed'].includes(platform)?<Brand channel={platform} small/>
  :<span className="c-platform-mark" style={{background:color,...(ink?{color:ink}:{})}} aria-hidden="true">{mark}</span>;
}

// Device names as GA4, Clarity, Meta and Google Ads report them: desktop, mobile, tablet, "iPhone", "Android phone", TV.
export function DeviceMark({device}:{device:string}){
 const d=device.toLowerCase(),Icon=/tablet|ipad/.test(d)?Tablet:/tv|television/.test(d)?Tv:/mobile|phone|android|ios/.test(d)?Smartphone:/desktop|computer|pc|mac/.test(d)?Monitor:null;
 return Icon?<span className="c-platform-mark real device" aria-hidden="true"><Icon size={13}/></span>:null;
}

// Flags are the country-flag-icons SVGs (MIT), one small file each, fetched the first time a country shows.
const FLAGS=import.meta.glob<string>('../../node_modules/country-flag-icons/3x2/*.svg',{query:'?url',import:'default'});
const CODES=Object.keys(FLAGS).map(k=>k.slice(-6,-4));
// GA4 and Clarity report countries by English name; a few differ from the standard name.
const ALIAS:Record<string,string>={'united states of america':'US',usa:'US',uk:'GB',england:'GB','great britain':'GB',turkey:'TR','türkiye':'TR',czechia:'CZ','czech republic':'CZ',russia:'RU','south korea':'KR',korea:'KR','north korea':'KP',vietnam:'VN',taiwan:'TW',iran:'IR',syria:'SY',laos:'LA',bolivia:'BO',venezuela:'VE',tanzania:'TZ',moldova:'MD','hong kong':'HK',macau:'MO','ivory coast':'CI',"côte d’ivoire":'CI','the netherlands':'NL',holland:'NL'};
let byName:Map<string,string>|null=null;
export function countryCode(name:string):string|null{
 const n=name.trim();if(!n||n==='(not set)')return null;
 if(/^[A-Za-z]{2}$/.test(n)&&CODES.includes(n.toUpperCase()))return n.toUpperCase();
 if(!byName){byName=new Map();try{const names=new Intl.DisplayNames(['en'],{type:'region'});for(const c of CODES){const label=names.of(c);if(label)byName.set(label.toLowerCase(),c);}}catch{}}
 const k=n.toLowerCase();return ALIAS[k]??byName.get(k)??null;
}
const loaded=new Map<string,string>();
export function CountryFlag({country}:{country:string}){
 const code=countryCode(country),key=code?`../../node_modules/country-flag-icons/3x2/${code}.svg`:'',[src,setSrc]=useState(()=>loaded.get(key)??'');
 useEffect(()=>{if(!key||loaded.has(key)||!FLAGS[key])return;let on=true;FLAGS[key]().then(u=>{loaded.set(key,u);if(on)setSrc(u);}).catch(()=>{});return()=>{on=false;};},[key]);
 if(!code)return <span className="c-flag empty" aria-hidden="true"/>;
 // a 20px decorative flag from our own bundle: next/image would add nothing
 // eslint-disable-next-line @next/next/no-img-element
 return <span className="c-flag" aria-hidden="true">{src&&<img src={src} alt="" width={20} height={14} loading="lazy" decoding="async"/>}</span>;
}
