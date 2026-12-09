// @ts-nocheck: copied from the dashboard as is; tightened to this repo's stricter settings after the redesign.
/**
 * The dashboard's icon set: Untitled UI line icons (MIT). Small, thin and quiet: 14px by default with a 1.4px line, in the
 * muted text colour unless the control they sit in says otherwise.
 *
 * Arrows are angled, never a plain horizontal or vertical line: up-right opens something or
 * marks growth, down-right marks a fall, and a corner arrow marks a tab under its page.
 *
 * Every file imports icons from here, under the names the code already uses, so the set
 * can change in one place.
 */
import type {FC,SVGProps} from 'react';
import {AlertCircle,AlertTriangle as UAlertTriangle,Announcement02,BarChartSquare02,Beaker02,BellRinging01,Building02,Calendar as UCalendar,Camera01,Check as UCheck,CheckCircle,ChevronDown as UChevronDown,ChevronUp as UChevronUp,ChevronLeft as UChevronLeft,ChevronRight as UChevronRight,ChevronSelectorVertical,Clock as UClock,Edit02,Flag01,Gift01,Tag01,Zap as UZap,Hourglass01,Columns01,Repeat04,LayersThree01,Columns03,Copy01,CornerDownLeft as UCornerDownLeft,CornerDownRight as UCornerDownRight,CreditCard01,Cursor01,CursorClick01,Dataflow01,Dataflow03,Download01,Eye as UEye,EyeOff as UEyeOff,Fingerprint04,Globe02,HelpCircle as UHelpCircle,Image01,ImageX,InfoCircle,Key01,Lightbulb02,Link01,LinkExternal01,Dotpoints01,Signal02 as USignal02,Lock01,LogOut01,Mail01,MarkerPin01,Menu01,Monitor01,Moon01,Phone01,Tablet01,Tv01,Package as UPackage,Palette as UPalette,Play as UPlay,Plus as UPlus,Printer as UPrinter,RefreshCcw01,RefreshCw01,Scales01,SearchMd,Send01,Server01,Settings01,ShieldTick,ShoppingBag01,Signal01,Stars02,Sun as USun,Table,Target04,ThumbsDown as UThumbsDown,ThumbsUp as UThumbsUp,Trash01,Trophy01,Upload01,UserPlus01,Users01,Wallet02,XCircle,XClose} from '@untitledui/icons';

export type IconProps=Omit<SVGProps<SVGSVGElement>,'ref'>&{size?:number|string};
type Source=FC<SVGProps<SVGSVGElement>&{size?:number;color?:string}>;

// Every icon is drawn with the same 1.4px line whatever its size (14px icons with a 1.4
// stroke): the stroke is set on the 24 grid so that it
// comes out at 1.4px on screen.
function make(Source:Source,name:string,flip?:boolean){
 const Icon=({size=14,strokeWidth,className,style,...rest}:IconProps)=>{
  const px=Number(size)||14;
  return <Source size={px} strokeWidth={strokeWidth??Math.round(1.4*24/px*100)/100} className={className?`c-ico ${className}`:'c-ico'} focusable="false"
   style={flip?{transform:'scaleX(-1)',...style}:style} {...rest}/>;
 };
 Icon.displayName=name;
 return Icon;
}

export const AlertTriangle=make(UAlertTriangle,'AlertTriangle');
export const TriangleAlert=AlertTriangle;
// The dashboard's arrow is the one in Bencho's slingshot (https://bencho.dev/blocks/slingshot, MIT: see
// components/bencho/LICENSE): one straight arrow with a 2px line, turned to point where it goes. A "go"
// arrow (on a button or link) sits in the slingshot's ball and, under the pointer, is pulled back a
// touch and let fly (styles in app/styles/parts/dropdown.css). Rises, falls and sort marks use the bare arrow.
function arrow(name:string,deg:number,ball:boolean,chevron=false){
 const rad=deg*Math.PI/180,dx=Math.round(Math.sin(rad)*100)/100,dy=Math.round(-Math.cos(rad)*100)/100;
 const Icon=({size=14,strokeWidth,className,style,...rest}:IconProps)=>{
  const px=Number(size)||14;
  return <svg viewBox="0 0 24 24" width={px} height={px} fill="none" stroke="currentColor" strokeWidth={strokeWidth??2} strokeLinecap="round" strokeLinejoin="round" focusable="false" aria-hidden="true"
   className={`c-ico c-arrow${ball?' ball':''}${className?' '+className:''}`} style={{['--dx' as string]:dx,['--dy' as string]:dy,...style}} {...rest}>
   {ball&&<circle className="c-arrow-ball" cx="12" cy="12" r="12" stroke="none" fill="currentColor"/>}
   <g className="c-arrow-shaft" transform={`rotate(${deg} 12 12)${ball?' translate(12 12) scale(.56) translate(-12 -12)':''}`}>{chevron?<path d="m6 15 6-6 6 6"/>:<><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></>}</g>
  </svg>;
 };
 Icon.displayName=name;
 return Icon;
}
export const ArrowDown=arrow('ArrowDown',180,false);
export const ArrowUp=arrow('ArrowUp',0,false);
// "go" is an angular chevron (>) in the ball; the link-out arrow keeps its shaft
export const ArrowRight=arrow('ArrowRight',90,true,true);
export const ArrowUpRight=arrow('ArrowUpRight',45,true);
export const BarChart3=make(BarChartSquare02,'BarChart3');
export const BellRing=make(BellRinging01,'BellRing');
export const Bot=make(Stars02,'Bot');
export const Building2=make(Building02,'Building2');
export const Calendar=make(UCalendar,'Calendar');
export const Camera=make(Camera01,'Camera');
export const Check=make(UCheck,'Check');
export const CheckCircle2=make(CheckCircle,'CheckCircle2');
export const ChevronDown=make(UChevronDown,'ChevronDown');
export const ChevronUp=make(UChevronUp,'ChevronUp');
export const Phone=make(Phone01,'Phone');
export const ChevronSort=make(ChevronSelectorVertical,'ChevronSort');
export const ChevronLeft=make(UChevronLeft,'ChevronLeft');
export const Clock=make(UClock,'Clock');
export const Pencil=make(Edit02,'Pencil');
export const Flag=make(Flag01,'Flag');
export const Gift=make(Gift01,'Gift');
export const Hourglass=make(Hourglass01,'Hourglass');
export const Columns=make(Columns01,'Columns');
export const Repeat=make(Repeat04,'Repeat');
export const Layers=make(LayersThree01,'Layers');
export const Tag=make(Tag01,'Tag');
export const Zap=make(UZap,'Zap');
export const ChevronRight=make(UChevronRight,'ChevronRight');
export const Monitor=make(Monitor01,'Monitor');
export const Smartphone=make(Phone01,'Smartphone');
export const Tablet=make(Tablet01,'Tablet');
export const Tv=make(Tv01,'Tv');
export const CircleAlert=make(AlertCircle,'CircleAlert');
export const CircleX=make(XCircle,'CircleX');
export const Copy=make(Copy01,'Copy');
export const CornerDownRight=make(UCornerDownRight,'CornerDownRight');
export const CornerDownLeft=make(UCornerDownLeft,'CornerDownLeft');
export const CreditCard=make(CreditCard01,'CreditCard');
export const Download=make(Download01,'Download');
export const ExternalLink=make(LinkExternal01,'ExternalLink');
export const Eye=make(UEye,'Eye');
export const EyeOff=make(UEyeOff,'EyeOff');
export const FileSpreadsheet=make(Table,'FileSpreadsheet');
export const Fingerprint=make(Fingerprint04,'Fingerprint');
export const FlaskConical=make(Beaker02,'FlaskConical');
export const GalleryHorizontalEnd=make(Columns03,'GalleryHorizontalEnd');
export const Globe=make(Globe02,'Globe');
export const HelpCircle=make(UHelpCircle,'HelpCircle');
export const ImageIcon=make(Image01,'ImageIcon');
export const ImageOff=make(ImageX,'ImageOff');
export const Info=make(InfoCircle,'Info');
export const KeyRound=make(Key01,'KeyRound');
export const Lightbulb=make(Lightbulb02,'Lightbulb');
export const Link2=make(Link01,'Link2');
export const LockKeyhole=make(Lock01,'LockKeyhole');
export const LogOut=make(LogOut01,'LogOut');
export const Mail=make(Mail01,'Mail');
export const Megaphone=make(Announcement02,'Megaphone');
export const Menu=make(Menu01,'Menu');
export const Moon=make(Moon01,'Moon');
export const MousePointer2=make(Cursor01,'MousePointer2');
export const MousePointerClick=make(CursorClick01,'MousePointerClick');
export const Package=make(UPackage,'Package');
export const Palette=make(UPalette,'Palette');
export const Play=make(UPlay,'Play');
export const Plug=make(Dataflow03,'Plug');
export const Plus=make(UPlus,'Plus');
export const Printer=make(UPrinter,'Printer');
export const Radar=make(Signal01,'Radar');
export const RefreshCw=make(RefreshCw01,'RefreshCw');
export const RotateCcw=make(RefreshCcw01,'RotateCcw');
export const Scale=make(Scales01,'Scale');
export const Search=make(SearchMd,'Search');
export const Send=make(Send01,'Send');
export const Server=make(Server01,'Server');
export const Settings=make(Settings01,'Settings');
export const ShieldCheck=make(ShieldTick,'ShieldCheck');
export const ShoppingBag=make(ShoppingBag01,'ShoppingBag');
export const Sun=make(USun,'Sun');
export const Target=make(Target04,'Target');
export const ThumbsDown=make(UThumbsDown,'ThumbsDown');
export const ThumbsUp=make(UThumbsUp,'ThumbsUp');
export const Trash2=make(Trash01,'Trash2');
export const Trophy=make(Trophy01,'Trophy');
export const Upload=make(Upload01,'Upload');
export const UserPlus=make(UserPlus01,'UserPlus');
export const Users=make(Users01,'Users');
export const Wallet=make(Wallet02,'Wallet');
export const MapPin=make(MarkerPin01,'MapPin');
export const ListOrdered=make(Dotpoints01,'ListOrdered');
export const Radio=make(USignal02,'Radio');
export const Webhook=make(Dataflow01,'Webhook');
export const Workflow=make(Dataflow01,'Workflow');
export const X=make(XClose,'X');
