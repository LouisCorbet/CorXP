import { paletteFor, type ColorMode, type Theme } from '../domain/themes';
import React from 'react';
import Svg, { Ellipse, Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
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
/** Illustrations liées à la biomécanique du mouvement, pas une image répétée. */
export function ExerciseArt({size=64,accent='#B6A4FF',ink='#F7F4FF',id='',kind='weighted'}:ArtProps){
  const h=hash(id),left=h%2===0;
  const cardioBike=/velo|elliptique/.test(id);
  const cardioRun=/course|tapis|marche|stair|hiit|corde/.test(id);
  const cardioSwim=/natation/.test(id);
  const cardioRow=/rameur/.test(id);
  const bench=/^dc-|fly-|pec-deck|pompes|ecartes-poulie|developpe-poulie/.test(id);
  const pull=/traction|tirage-vertical|pullover/.test(id);
  const row=/rowing|tirage-horizontal|face-pull/.test(id);
  const curls=/curl|flexion-poignets|extension-poignets/.test(id);
  const press=/^dm-|elevations|oiseau|reverse-fly|shrugs|tirage-menton/.test(id);
  const legs=/squat|presse-cuisses|leg-extension|fentes|mollets|stair/.test(id);
  const hinge=/sdterre|good-morning|hip-thrust|glute|kickback|extensions-lombaires/.test(id);
  const plank=/gainage|bird-dog/.test(id);
  const abs=/crunch|releves-jambes|russian-twist|woodchopper/.test(id);
  const bars=/barre/.test(id);
  const machine=/machine|poulie|presse|pec-deck|convergente/.test(id);
  const person=(x:number,y:number)=><G>
    <Circle cx={x} cy={y} r="7" fill={accent}/>
    <Path d={`M${x} ${y+8} V${y+32}`} stroke={ink} strokeWidth="6" strokeLinecap="round"/>
  </G>;
  return <Svg width={size} height={size} viewBox="0 0 100 100">
    <Rect x="2" y="2" width="96" height="96" rx="19" fill={accent} opacity={0.1}/>
    {cardioBike?<G>
      <Circle cx="26" cy="72" r="16" stroke={accent} strokeWidth="4" fill="none"/>
      <Circle cx="75" cy="72" r="16" stroke={accent} strokeWidth="4" fill="none"/>
      <Path d="M26 72 L44 46 L61 72 L26 72 M44 46 L55 44 M61 72 L75 72 L64 46 M60 46 H70" stroke={ink} strokeWidth="4" fill="none"/>
      {person(45,20)}<Path d="M45 54 L61 60 M45 54 L32 68" stroke={accent} strokeWidth="5"/>
    </G>:cardioRun?<G>{person(50,17)}
      <Path d="M50 50 L32 64 L18 59 M50 50 L66 65 L83 78 M50 35 L71 40 L82 32 M50 35 L29 43" stroke={ink} strokeWidth="6" fill="none" strokeLinecap="round"/>
      <Path d="M14 88 H87" stroke={accent} strokeWidth="4"/>
    </G>:cardioSwim?<G>{person(35,30)}
      <Path d="M36 54 Q50 44 65 52 L80 47 M37 41 L17 55 M10 69 Q20 59 30 69 T50 69 T70 69 T90 69 M10 81 Q20 71 30 81 T50 81 T70 81 T90 81" stroke={ink} strokeWidth="5" fill="none"/>
    </G>:cardioRow?<G>
      <Path d="M15 79 H88 M24 71 L65 71" stroke={accent} strokeWidth="5"/>
      {person(45,28)}<Path d="M45 61 L65 72 M45 56 L23 48 M65 72 L82 72" stroke={ink} strokeWidth="5" fill="none"/>
    </G>:plank?<G><Circle cx="25" cy="45" r="8" fill={accent}/>
      <Path d="M32 51 L70 55 L83 78 M38 54 L32 76 M70 55 L79 76 M15 82 H88" stroke={ink} strokeWidth="6" fill="none" strokeLinecap="round"/>
    </G>:bench?<G>
      <Path d="M15 78 H86 M30 71 H69 M37 71 L29 88 M60 71 L70 88" stroke={accent} strokeWidth="5" fill="none"/>
      <Circle cx="26" cy="56" r="7" fill={accent}/>
      <Path d="M33 58 H64 L77 72 M43 56 L43 33 M63 56 L63 33" stroke={ink} strokeWidth="6" fill="none" strokeLinecap="round"/>
      <Path d="M19 29 H86" stroke={accent} strokeWidth={bars?5:3}/><Rect x="18" y="21" width={5} height="16" fill={accent}/><Rect x="81" y="21" width={5} height="16" fill={accent}/>
    </G>:pull?<G>
      <Path d="M13 19 H87" stroke={accent} strokeWidth="6" strokeLinecap="round"/>
      {person(50,27)}<Path d="M50 57 L35 81 M50 57 L65 81 M48 43 L25 19 M52 43 L75 19" stroke={ink} strokeWidth="5" fill="none" strokeLinecap="round"/>
    </G>:legs?<G>{person(50,20)}
      <Path d={left?"M50 53 L35 69 L20 69 M50 53 L72 66 L76 86":"M50 53 L28 67 L31 84 M50 53 L69 70 L85 72"} stroke={ink} strokeWidth="6" fill="none" strokeLinecap="round"/>
      <Path d="M50 44 L28 37 M50 44 L72 37 M16 38 H84" stroke={accent} strokeWidth="5" fill="none"/>
    </G>:curls?<G>{person(50,18)}
      <Path d="M50 54 L35 79 M50 54 L65 79 M50 37 L28 50 L34 32 M50 37 L72 50 L66 32" stroke={ink} strokeWidth="5" fill="none" strokeLinecap="round"/>
      <Path d="M23 29 H44 M58 29 H79" stroke={accent} strokeWidth="5"/>
    </G>:press?<G>{person(50,20)}
      <Path d="M50 54 L35 81 M50 54 L65 81 M50 36 L28 30 L27 16 M50 36 L72 30 L73 16 M17 13 H83" stroke={ink} strokeWidth="5" fill="none" strokeLinecap="round"/>
      <Path d="M16 13 H84" stroke={accent} strokeWidth="6"/>
    </G>:row||hinge?<G>{person(47,23)}
      <Path d="M47 48 L66 57 L81 78 M50 49 L35 74 M47 34 L28 46 L20 65" stroke={ink} strokeWidth="5" fill="none" strokeLinecap="round"/>
      <Path d="M14 65 H39 M12 60 V71 M41 60 V71" stroke={accent} strokeWidth="4"/>
    </G>:abs?<G>{person(26,36)}
      <Path d="M30 49 L51 65 L75 66 M51 65 L72 83 M35 54 L46 40 M18 84 H86" stroke={ink} strokeWidth="6" fill="none" strokeLinecap="round"/>
    </G>:<G>{person(49,22)}<Path d="M49 55 L32 82 M49 55 L67 82 M49 37 L25 47 M49 37 L74 47" stroke={ink} strokeWidth="6" fill="none"/></G>}
    {machine?<Path d="M10 13 V89 M90 13 V89 M10 13 H90" stroke={accent} strokeWidth="2" opacity={0.55} fill="none"/>:null}
    {kind==='cardio'&&!cardioBike&&!cardioRun&&!cardioSwim&&!cardioRow?<Circle cx="75" cy="23" r="9" fill={accent} opacity={0.65}/>:null}
  </Svg>;
}

const ANIMALS=['shark','sheep','fox','cat','panda','otter','owl','rabbit','penguin'];
export function AvatarArt({id,size=56}:{id:string;size?:number}){
  // Old saved IDs resolve to an animal without invalidating existing profiles.
  const legacy=['warrior','mage','ranger','athlete','monk','alchemist','◆'];
  const animal=ANIMALS.includes(id)?id:ANIMALS[Math.max(0,legacy.indexOf(id))%ANIMALS.length];
  const i=ANIMALS.indexOf(animal);
  const bg=['#B8E7F4','#E9D8F5','#F8DEAA','#D4E9CE','#D5E4F1','#F4D5C5','#DED5F5','#F5DCE3','#C5E8E8'][i];
  const fur=['#6197B7','#F9F5EC','#DD843F','#B68CBF','#FBFAF5','#A77753','#A88158','#F5F0EC','#344C62'][i];
  return <Svg width={size} height={size} viewBox="0 0 100 100">
    <Circle cx="50" cy="50" r="49" fill={bg}/>
    {animal==='shark'?<>
      <Path d="M19 65 Q12 37 40 34 L57 9 L64 35 Q88 42 84 66 L97 77 L77 78 Q48 97 23 76 L7 79Z" fill={fur}/>
      <Path d="M25 68 Q50 87 77 66 Q67 89 48 85 Q31 82 25 68Z" fill="#FFF9EB"/>
      <Path d="M63 46 L67 55 M70 47 L74 56" stroke="#34556F" strokeWidth="2"/>
      <Circle cx="35" cy="54" r="3" fill="#263646"/><Circle cx="58" cy="54" r="3" fill="#263646"/>
      <Path d="M34 65 Q47 72 61 64 L57 72 L52 68 L47 74 L42 69 L38 72Z" fill="white"/>
    </>:<>
      {animal==='rabbit'?<><Ellipse cx="35" cy="26" rx="10" ry="24" fill={fur}/><Ellipse cx="65" cy="26" rx="10" ry="24" fill={fur}/><Path d="M35 11 V36 M65 11 V36" stroke="#E7B1BC" strokeWidth="7" strokeLinecap="round"/></>:null}
      {['fox','cat','owl'].includes(animal)?<Path d="M20 50 L18 15 L43 35 H57 L82 15 L80 50Z" fill={fur}/>:null}
      {['panda','otter'].includes(animal)?<><Circle cx="26" cy="33" r="13" fill={animal==='panda'?'#34414D':fur}/><Circle cx="74" cy="33" r="13" fill={animal==='panda'?'#34414D':fur}/></>:null}
      {animal==='sheep'?<><Ellipse cx="23" cy="55" rx="15" ry="9" fill="#BFA58C"/><Ellipse cx="77" cy="55" rx="15" ry="9" fill="#BFA58C"/>{[25,40,55,70].map((x,j)=><Circle key={x} cx={x} cy={j%2?34:38} r="17" fill={fur}/>)}</>:null}
      <Ellipse cx="50" cy="61" rx="33" ry="31" fill={fur}/>
      {animal==='sheep'?<Ellipse cx="50" cy="64" rx="23" ry="25" fill="#C4AC95"/>:null}
      {['fox','cat','otter'].includes(animal)?<Path d="M22 58 Q29 60 50 71 Q71 60 78 58 Q77 86 50 89 Q23 86 22 58Z" fill="#FFF1DC"/>:null}
      {animal==='panda'?<><Ellipse cx="35" cy="55" rx="11" ry="14" fill="#34414D"/><Ellipse cx="65" cy="55" rx="11" ry="14" fill="#34414D"/></>:null}
      {['owl','penguin'].includes(animal)?<><Ellipse cx="36" cy="59" rx="17" ry="23" fill="#FFF2D7"/><Ellipse cx="64" cy="59" rx="17" ry="23" fill="#FFF2D7"/></>:null}
      <Circle cx="36" cy="57" r="3.5" fill={animal==='panda'?'#FFFFFF':'#293641'}/><Circle cx="64" cy="57" r="3.5" fill={animal==='panda'?'#FFFFFF':'#293641'}/>
      {['owl','penguin'].includes(animal)?<Path d="M44 66 H56 L50 77Z" fill="#E6A54F"/>:<><Path d="M45 68 Q50 65 55 68 L50 73Z" fill="#755550"/><Path d="M50 73 V77 M41 77 Q50 85 59 77" stroke="#755550" strokeWidth="2" fill="none" strokeLinecap="round"/></>}
      {animal==='cat'?<Path d="M12 65 L30 69 M11 73 H28 M70 69 L88 65 M72 73 H89" stroke="#755550" strokeWidth="1.5"/>:null}
    </>}
  </Svg>;
}

export function ThemeArt({theme,mode,size=100}:{theme:Theme;mode:ColorMode;size?:number}){
  // Vignettes cohérentes : aperçu d'interface avec vrais contrastes de chaque palette.
  const p=paletteFor(theme,mode);
  const t={bg:p.bg,surface:p.raised,accent:p.accent,secondary:p.secondary,ink:p.text};
  return <Svg width={size} height={size*0.68} viewBox="0 0 160 108">
    <Rect x="1" y="1" width="158" height="106" rx="12" fill={t.bg}/>
    <Rect x="11" y="10" width="138" height="15" rx="5" fill={t.surface}/>
    <Circle cx="21" cy="17.5" r="4" fill={t.accent}/><Rect x="32" y="15" width="51" height="5" rx="2.5" fill={t.ink} opacity={0.7}/>
    <Rect x="11" y="34" width="85" height="58" rx="8" fill={p.highlight}/>
    <Rect x="20" y="44" width="44" height="7" rx="3" fill={t.ink} opacity={0.85}/>
    <Rect x="20" y="57" width="66" height="4" rx="2" fill={t.ink} opacity={0.3}/>
    <Rect x="20" y="67" width="52" height="4" rx="2" fill={t.ink} opacity={0.3}/>
    <Rect x="20" y="78" width="53" height="8" rx="4" fill={t.accent}/>
    <Rect x="103" y="34" width="46" height="58" rx="8" fill={t.surface}/>
    <Circle cx="126" cy="53" r="12" fill={t.secondary} opacity={0.25}/>
    <Path d="M117 53 L124 61 L137 44" stroke={t.secondary} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <Rect x="111" y="76" width="30" height="5" rx="2.5" fill={t.ink} opacity={0.55}/>
    <Rect x="11" y="98" width="90" height="3" rx="1.5" fill={t.accent} opacity={0.8}/>
    <Rect x="104" y="98" width="45" height="3" rx="1.5" fill={t.secondary}/>
  </Svg>;
}
/** Miniatures de sous-catégories : silhouette anatomique stylisée et muscle mis en évidence. */
export function MuscleArt({muscle,size=40,accent='#B6A4FF',ink='#FFFFFF'}:{muscle:string;size?:number;accent?:string;ink?:string}){
  const upper=['pectoraux','epaules','dorsaux','trapezes','biceps','triceps','avant_bras'].includes(muscle);
  const lower=['quadriceps','ischio_jambiers','fessiers','adducteurs','mollets'].includes(muscle);
  const isCardio=muscle==='cardio';
  return <Svg width={size} height={size} viewBox="0 0 100 100">
    <Circle cx="50" cy="50" r="47" fill={accent} opacity={0.12}/>
    {isCardio?<G><Path d="M12 54 H30 L41 33 L52 73 L63 24 L74 54 H88" stroke={accent} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" fill="none"/><Circle cx="50" cy="50" r="43" stroke={ink} strokeWidth="2" opacity={0.35} fill="none"/></G>:<G>
      <Circle cx="50" cy="15" r="8" fill={ink} opacity={0.8}/>
      <Path d="M38 26 Q50 22 62 26 L68 53 L58 62 L57 89 H45 L42 62 L32 53Z" fill={ink} opacity={0.45}/>
      <Path d="M38 29 L21 49 M62 29 L79 49" stroke={ink} strokeWidth="9" strokeLinecap="round" opacity={0.45}/>
      {upper?<Path d={muscle==='pectoraux'?'M37 29 Q50 26 63 29 L59 43 L50 47 L41 43Z':muscle==='epaules'?'M29 30 Q35 20 41 29 L37 42 L28 39Z M59 29 Q65 20 71 30 L72 39 L63 42Z':muscle==='dorsaux'?'M36 34 L50 42 L64 34 L61 57 L50 61 L39 57Z':muscle==='trapezes'?'M37 23 L50 30 L63 23 L60 37 L40 37Z':muscle==='biceps'?'M26 34 L35 39 L30 51 L22 47Z M65 39 L74 34 L78 47 L70 51Z':muscle==='triceps'?'M35 39 L28 52 L20 49 L26 36Z M65 39 L72 52 L80 49 L74 36Z':'M19 49 L29 52 L26 63 L15 58Z M71 52 L81 49 L85 58 L74 63Z'} fill={accent}/>:null}
      {lower?<Path d={muscle==='fessiers'?'M39 50 Q50 45 61 50 L61 64 L50 69 L39 64Z':muscle==='mollets'?'M43 73 L48 73 L47 90 L41 90Z M54 73 L60 73 L60 90 L54 90Z':muscle==='adducteurs'?'M46 62 L50 63 L49 82 L45 82Z M51 63 L55 62 L57 82 L53 82Z':muscle==='ischio_jambiers'?'M40 62 L47 65 L47 82 L43 82Z M53 65 L60 62 L57 82 L53 82Z':'M39 61 L48 64 L47 79 L42 79Z M52 64 L61 61 L58 79 L53 79Z'} fill={accent}/>:null}
      {!upper&&!lower?<Path d={muscle==='abdominaux'?'M42 35 H58 V57 H42Z':muscle==='obliques'?'M37 36 L43 39 L42 58 L35 54Z M57 39 L63 36 L65 54 L58 58Z':'M41 36 H59 V58 H41Z'} fill={accent}/>:null}
    </G>}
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

