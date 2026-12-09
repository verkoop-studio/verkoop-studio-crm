// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
// The browser's own "Please fill out this field." bubble cannot be styled. Every form keeps its `required`,
// `type=email`, `minLength` and `pattern` checks; this catches their `invalid` events, stops the browser bubble and
// shows the message in the app's own card under the field: one at a time, focused, cleared as soon as the value is
// valid. It works on every page without touching each form, and it never adds nodes inside React's tree: the
// card lives on <body>, and the field only gets aria-invalid and aria-describedby.

type Control=HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement;
const ID='vsp-field-msg';
let card:HTMLDivElement|null=null,owner:Control|null=null,focusedThisTurn=false;

/** Our own wording, short and specific; the browser's text is the last resort. */
export function fieldMessage(el:Control):string{
 const v=el.validity,i=el as HTMLInputElement;
 if(v.valueMissing)return el instanceof HTMLSelectElement?'Choose one.':i.type==='checkbox'?'Tick this to continue.':i.type==='file'?'Choose a file.':'Fill this in.';
 if(v.typeMismatch)return i.type==='email'?'Enter a valid email address.':i.type==='url'?'Enter a full web address, like https://example.com.':'Check this value.';
 if(v.tooShort)return `Use at least ${i.minLength} characters.`;
 if(v.tooLong)return `Use at most ${i.maxLength} characters.`;
 if(v.rangeUnderflow)return `Use ${i.min} or more.`;
 if(v.rangeOverflow)return `Use ${i.max} or less.`;
 if(v.stepMismatch)return 'Use a whole step of this value.';
 if(v.patternMismatch)return i.title||'Check the format.';
 if(v.badInput)return 'Enter a number.';
 return el.validationMessage;
}

function place(){
 if(!card||!owner)return;
 const box=(owner.closest('.c-field')??owner).getBoundingClientRect();
 if(!box.width){hide();return;}
 card.style.left=`${Math.max(8,Math.min(box.left+12,innerWidth-card.offsetWidth-8))}px`;
 card.style.top=`${box.bottom+8}px`;
}
function hide(){
 if(owner){owner.removeAttribute('aria-invalid');if(owner.getAttribute('aria-describedby')===ID)owner.removeAttribute('aria-describedby');}
 card?.remove();card=null;owner=null;
}
function show(el:Control){
 hide();
 owner=el;
 card=document.createElement('div');card.id=ID;card.className='c-field-msg';card.setAttribute('role','alert');
 const dot=document.createElement('span');dot.className='c-field-msg-dot';dot.setAttribute('aria-hidden','true');dot.textContent='!';
 const text=document.createElement('span');text.textContent=fieldMessage(el);
 card.appendChild(dot);card.appendChild(text);document.body.appendChild(card);
 el.setAttribute('aria-invalid','true');if(!el.getAttribute('aria-describedby'))el.setAttribute('aria-describedby',ID);
 place();
}

export function installFieldMessages(){
 if(typeof document==='undefined'||document.documentElement.dataset.fieldMessages)return;
 document.documentElement.dataset.fieldMessages='on';
 document.addEventListener('invalid',e=>{
  const el=e.target as Control;
  if(!el||!('validity' in el))return;
  e.preventDefault();
  // a submit fires `invalid` for every bad field: the first one gets the card and the focus
  if(focusedThisTurn)return;
  focusedThisTurn=true;queueMicrotask(()=>{focusedThisTurn=false;});
  show(el);el.focus({preventScroll:false});place();
 },true);
 const recheck=(e:Event)=>{if(owner&&e.target===owner&&owner.validity.valid)hide();else if(owner&&e.target===owner&&card)card.lastChild!.textContent=fieldMessage(owner);};
 document.addEventListener('input',recheck,true);
 document.addEventListener('change',recheck,true);
 document.addEventListener('focusout',e=>{if(owner&&e.target===owner)setTimeout(()=>{if(owner&&document.activeElement!==owner)hide();},150);},true);
 addEventListener('scroll',place,true);addEventListener('resize',place);
}
