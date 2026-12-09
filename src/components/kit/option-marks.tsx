import {CountryFlag,SourceMark} from './source-mark';

// Marks for dropdown options (Select's `mark`): what a reader recognises before the words.

const CURRENCY_FLAG:Record<string,string>={EUR:'EU',USD:'US',GBP:'GB',CAD:'CA',AUD:'AU'};
/** A currency's flag: the euro gets the EU's. */
export function currencyMark(code:string){const c=CURRENCY_FLAG[code];return c?<CountryFlag country={c}/>:null;}

const TOOL_ALIAS:Record<string,string>={Custom:'Direct',instagram:'Instagram',tiktok:'TikTok',youtube:'YouTube',facebook:'Facebook',email:'Email',other:'Direct'};
/** A platform's logo, for store, email and traffic-source options. "None" and empty values get no mark. */
export function toolMark(value:string){if(!value||value==='None')return null;return <SourceMark platform={TOOL_ALIAS[value]??value}/>;}
