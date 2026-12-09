import {ChevronRight} from './icons';

/**
 * Setup instructions as short numbered steps, one action each. In a step's text, {Name} marks a button, tab or
 * field as the user sees it on screen (drawn as a small label), and " › " goes one level deeper in a menu
 * (drawn as a chevron), so "{Admin} › {Account settings}" reads as a path, not as prose full of arrows.
 */
export function UiText({text}:{text:string}){
 return <>{text.split(/(\{[^}]+\}| › )/).filter(Boolean).map((part,i)=>part===' › '?<ChevronRight key={i} className="ui-sep" size={12} aria-label="then"/>
  :part.startsWith('{')&&part.endsWith('}')?<b key={i} className="ui-name">{part.slice(1,-1)}</b>:part)}</>;
}

export function Steps({items,className=''}:{items:readonly string[];className?:string}){
 return <ol className={`ui-steps ${className}`}>{items.map((text,i)=><li key={i}><span className="ui-step-n" aria-hidden="true">{i+1}</span><span className="ui-step-text"><UiText text={text}/></span></li>)}</ol>;
}
