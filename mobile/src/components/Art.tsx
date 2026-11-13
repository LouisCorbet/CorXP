import React from 'react';
import Svg, { Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import type { Contribution } from '../domain/musculation';
import type { ExerciseKind } from '../domain/exercises';

const colors=['#B58BD6','#5BA59B','#D59868','#7898D7','#CBAA58','#C87D86','#8EA875','#967FD4','#84ABB6','#AC9370','#B6A4E0','#E1A98D','#668F96','#B8B17A','#B18575','#E9C88D'];
function hash(s:string):number { let n=0;for(const c of s)n=(n*31+c.charCodeAt(0))>>>0;return n; }
type ArtProps={size?:number;accent?:string;ink?:string;id?:string;kind?:ExerciseKind;label?:string};
export function DomainArt({size=76,accent='#B6A4FF',ink='#F7F4FF'}:ArtProps){
  return <Svg width={size} height={size} viewBox="0 0 100 100">
    <Circle cx="50" cy="50" r="44" fill={accent} opacity={0.14}/>
    <Circle cx="50" cy="50" r="39" fill="none" stroke={accent} strokeWidth="2"/>
    <Line x1="20" y1="50" x2="80" y2="50" stroke={ink} strokeWidth="8" strokeLinecap="round"/>
    {[22,30,70,78].map((x,i)=><Rect key={i} x={x-3} y={i===0||i===3?35:30} width={6} height={i===0||i===3?30:40} rx={2} fill={accent}/>)}
    <Path d="M38 67 L50 76 L62 67" fill="none" stroke={accent} strokeWidth="3" strokeLinecap="round"/>
  </Svg>;
}
export function ExerciseArt({size=64,accent='#B6A4FF',ink='#F7F4FF',id='',kind='weighted',label=''}:ArtProps){
  const h=hash(id),a=h%4,b=(h>>>4)%4;
  return <Svg width={size} height={size} viewBox="0 0 100 100">
    <Rect x="2" y="2" width="96" height="96" rx="21" fill={accent} opacity={0.12}/>
    <Circle cx={a*3+45} cy={18+b} r="10" fill="none" stroke={accent} strokeWidth="5"/>
    <Path d={kind==='cardio'?'M23 68 L41 46 L58 60 L76 31 M18 76 H82':kind==='timed'?'M35 24 H65 M50 24 V32 M50 32 A27 27 0 1 1 49.9 32 M50 45 V59 L64 68':'M24 60 L39 46 L58 55 L74 43 M20 79 L31 66 M69 65 L80 79'} fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
    {kind==='weighted'||kind==='bodyweight'?<G>
      <Line x1="17" y1="44" x2="82" y2="44" stroke={accent} strokeWidth="4"/>
      <Rect x="17" y="34" width={8+a*1.5} height="20" rx="2" fill={accent}/>
      <Rect x="74" y="34" width={8+a*1.5} height="20" rx="2" fill={accent}/>
    </G>:null}
    <SvgText x="50" y="94" fill={ink} fontSize="10" fontWeight="bold" textAnchor="middle">{(label||id).slice(0,12).toUpperCase()}</SvgText>
  </Svg>;
}

/** Icônes vectorielles dédiées aux 4 familles d'exercices. */
export function ZoneArt({zone,size=52,accent='#B6A4FF',ink='#FFFFFF'}:{zone:string;size?:number;accent?:string;ink?:string}){
  const cardio=zone==='Cardio',trunk=zone==='Tronc',lower=zone==='Bas du corps';
  return <Svg width={size} height={size} viewBox="0 0 100 100">
    <Circle cx="50" cy="50" r="47" fill={accent} opacity={0.13}/>
    {cardio?<Path d="M10 52 H28 L38 35 L49 73 L61 24 L72 52 H90" fill="none" stroke={accent} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round"/>:
    lower?<G>
      <Path d="M35 13 Q44 8 55 18 L62 42 L52 65 L55 89 L41 91 L37 63 L28 46 Z" fill={accent} opacity={0.85}/>
      <Path d="M62 42 L72 58 L67 87 L56 87 L56 63 L52 48" fill="none" stroke={ink} strokeWidth={5} strokeLinecap="round"/>
      <Path d="M37 37 L56 43 M39 65 L53 62" stroke={ink} strokeWidth={3} strokeLinecap="round"/>
    </G>:trunk?<G>
      <Path d="M31 15 Q50 23 69 15 L65 83 Q50 89 35 83 Z" fill={accent} opacity={0.75}/>
      {[35,51,67].map(y=><Path key={y} d={`M38 ${y} Q50 ${y+6} 62 ${y}`} fill="none" stroke={ink} strokeWidth={4}/>)}
      <Path d="M50 28 V78" stroke={ink} strokeWidth={3}/>
    </G>:<G>
      <Path d="M15 48 Q20 21 35 20 Q44 19 50 31 Q56 19 65 20 Q80 21 85 48 L72 55 L69 78 L31 78 L28 55 Z" fill={accent} opacity={0.8}/>
      <Path d="M26 39 Q37 30 48 46 L50 56 L52 46 Q63 30 74 39 M50 56 V78" stroke={ink} strokeWidth={4} fill="none" strokeLinecap="round"/>
    </G>}
  </Svg>;
}

const tierColors:Record<string,string>={bronze:'#B87C50',argent:'#BCC6CE',or:'#F1C66E',platine:'#A6C8C9',emeraude:'#65BB8E',saphir:'#5F9DE0',rubis:'#D96F79',diamant:'#B3E6EC'};
export function AchievementArt({size=62,tier='bronze',locked=false}:{size?:number;tier?:string;locked?:boolean}){
  const color=locked?'#85858B':tierColors[tier]??tierColors.bronze;
  return <Svg width={size} height={size} viewBox="0 0 100 100">
    <Circle cx="50" cy="50" r="46" fill={color} opacity={locked?.10:.20}/>
    <Path d="M32 10 L45 31 L50 42 L55 31 L68 10" fill="none" stroke={color} strokeWidth="11" strokeLinejoin="round"/>
    <Circle cx="50" cy="58" r="32" fill={color}/>
    <Circle cx="50" cy="58" r="25" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity={0.6}/>
    <Polygon points="50,36 69,53 61,77 39,77 31,53" fill={locked?'#555963':'#FFFFFF'} opacity={locked?.5:.85}/>
    <Polygon points="50,36 50,77 39,77 31,53" fill={color} opacity={0.55}/>
    {locked?<SvgText x="50" y="65" textAnchor="middle" fontSize="18" fontWeight="bold" fill="#222">?</SvgText>:null}
  </Svg>;
}
export function MusclePie({parts,size=180,background='#1D2336',ink='#FFFFFF'}:{parts:Contribution;size?:number;background?:string;ink?:string}){
  const data=Object.entries(parts).filter(([,v])=>(v??0)>0);
  const r=72,c=2*Math.PI*r;
  let sum=0;
  return <Svg width={size} height={size} viewBox="0 0 200 200">
    <Circle cx="100" cy="100" r={r} fill="none" stroke={background} strokeWidth={40}/>
    {data.map(([key,value],i)=>{
      const pct=(value??0)/100,strokeDasharray=`${Math.max(0,c*pct-1)} ${c}`,offset=-c*sum;
      sum+=pct;
      return <Circle key={key} cx="100" cy="100" r={r} stroke={colors[i%colors.length]} strokeWidth="40" fill="none"
        strokeDasharray={strokeDasharray} strokeDashoffset={offset} rotation={-90} originX={100} originY={100}/>;
    })}
    <Circle cx="100" cy="100" r="45" fill={background}/>
    <SvgText x="100" y="106" textAnchor="middle" fontSize="20" fontWeight="bold" fill={ink}>100%</SvgText>
  </Svg>;
}
export function artColor(index:number):string{return colors[index%colors.length]}

/** Motif végétal/papier discret utilisé par le thème clair. */
export function PaperTexture({size=110}:{size?:number}){
  return <Svg width={size} height={size} viewBox="0 0 110 110">
    <Path d="M12 94 Q55 70 92 14 M38 72 Q16 60 20 41 Q43 44 48 59 M60 45 Q85 35 91 55 Q75 67 59 57" fill="none" stroke="#729A7C" opacity={0.34} strokeWidth="3" strokeLinecap="round"/>
    {[8,21,39,65,87,99].map((x,i)=><Circle key={i} cx={x} cy={(x*7)%100} r="1.7" fill="#B45E43" opacity={0.25}/>)}
  </Svg>;
}
