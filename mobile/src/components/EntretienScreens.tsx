import { SkillTotalXpBar, SkillXpSwitch } from './SkillXpComparison';
import React,{useState} from 'react';
import {AchievementArt} from './Art';
import {Alert,Modal,Pressable,Text,TextInput,View} from 'react-native';
import Svg,{Circle,Rect,Path,Line,Ellipse} from 'react-native-svg';
import {ENTRETIEN_TASKS,ENTRETIEN_GROUPS,entretienGroupFor,ENTRETIEN_SKILLS,ENTRETIEN_LABELS,ENTRETIEN_ACHIEVEMENTS,entretienAchievementValue,entretienProgress,entretienBaseXp,entretienXpForBase,calculateEntretien,type EntretienSkill,type EntretienTask,type EntretienEntry} from '../domain/entretien';
import type {UiPalette} from './ExercisePicker';

export function EntretienArt({skill,size=88,accent='#9D8BFF'}:{skill:EntretienSkill|'domain';size?:number;accent?:string}){
 const ink='#F6F4FF',shade='#70C7B5';
 return <Svg width={size} height={size} viewBox="0 0 100 100">
  <Circle cx="50" cy="50" r="46" fill={accent} opacity={0.14}/>
  <Circle cx="50" cy="50" r="42" stroke={accent} strokeWidth="2" fill="none"/>
  {skill==='nettoyage'?<>
   <Path d="M25 62 L32 39 Q33 35 39 35 H64 Q70 35 71 41 L78 62 Z" fill={accent}/>
   <Rect x="22" y="62" width="59" height="9" rx="4" fill={ink}/>
   <Path d="M42 34 V25 Q42 20 47 20 H57 Q62 20 62 25 V34" stroke={ink} strokeWidth="5" fill="none"/>
   <Path d="M35 45 H67" stroke={ink} strokeWidth="3" opacity=".7"/>
   <Path d="M76 22 L79 31 L88 34 L79 37 L76 46 L73 37 L64 34 L73 31 Z" fill={shade}/>
  </>:skill==='rangement'?<>
   <Rect x="24" y="22" width="52" height="57" rx="5" fill={accent}/>
   <Rect x="29" y="27" width="42" height="47" rx="3" fill={ink} opacity=".9"/>
   <Path d="M29 48 H71" stroke={accent} strokeWidth="3"/>
   <Rect x="35" y="33" width="30" height="10" rx="3" fill={shade}/>
   <Rect x="35" y="54" width="30" height="13" rx="3" fill={accent} opacity=".8"/>
   <Path d="M44 58 H56" stroke={ink} strokeWidth="2" strokeLinecap="round"/>
  </>:skill==='maintenance'?<>
   <Path d="M29 26 Q43 18 51 30 L42 39 L49 46 L58 37 Q70 48 62 62 Q54 75 39 67 L23 83 L16 76 L33 59 Q24 44 29 26Z" fill={accent}/>
   <Circle cx="44" cy="52" r="5" fill={ink}/>
   <Path d="M62 23 L80 41 M71 17 L86 32" stroke={shade} strokeWidth="7" strokeLinecap="round"/>
   <Path d="M77 38 L86 47" stroke={ink} strokeWidth="4" strokeLinecap="round"/>
  </>:<>
   <Path d="M21 51 L50 26 L79 51 V78 H21 Z" fill={accent}/>
   <Path d="M17 51 L50 22 L83 51" fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
   <Rect x="43" y="53" width="15" height="25" rx="3" fill={ink}/>
   <Path d="M73 21 L76 29 L84 32 L76 35 L73 43 L70 35 L62 32 L70 29 Z" fill={shade}/>
  </>}
 </Svg>;
}
const dateNow=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
export function EntretienProgressBar({xp,p}:{xp:number;p:UiPalette}){
 const progress=entretienProgress(xp);
 return <View style={{marginTop:5}}>
  <View style={{height:9,borderRadius:6,backgroundColor:p.accent+'30',overflow:'hidden'}}><View style={{height:'100%',width:`${100*progress.earnedInLevel/progress.requiredForNext}%`,backgroundColor:p.accent}}/></View>
  <Text style={{fontSize:11,color:p.muted,marginTop:4}}>{Math.round(progress.earnedInLevel)} / {progress.requiredForNext} XP</Text>
 </View>;
}
function TaskRow({task,p,favorite,onStar,onPress}:{task:EntretienTask;p:UiPalette;favorite:boolean;onStar:()=>void;onPress?:()=>void}){
 const group=entretienGroupFor(task);
 return <Pressable accessibilityRole={onPress?'button':undefined}
  accessibilityLabel={onPress?`Enregistrer ${task.name}`:undefined} onPress={onPress}
  style={({pressed})=>({backgroundColor:pressed&&onPress?p.raised:p.card,borderRadius:14,
   borderColor:pressed&&onPress?p.accent:p.line,borderWidth:1,padding:9,marginBottom:7,
   flexDirection:'row',alignItems:'center',gap:10,transform:[{scale:pressed&&onPress?0.985:1}]})}>
  <SubcategoryArt name={group} accent={p.accent} size={58}/>
  <View style={{flex:1}}>
   <Text style={{color:p.text,fontWeight:'700',fontSize:15}}>{task.name}</Text>
   <Text style={{color:p.muted,fontSize:12}}>{ENTRETIEN_LABELS[task.skill]} · {task.mode==='fixed'?`+${entretienXpForBase(task.xp)} XP`:'XP variables'}</Text>
  </View>
  <Pressable accessibilityRole="button" accessibilityLabel={favorite?'Retirer des favoris':'Ajouter aux favoris'}
   onPress={event=>{event.stopPropagation();onStar();}}
   style={({pressed})=>({paddingHorizontal:9,paddingVertical:12,opacity:pressed?0.5:1})}>
   <Text style={{color:p.accent,fontSize:25}}>{favorite?'★':'☆'}</Text>
  </Pressable>
 </Pressable>;
}
export function EntretienDomain({p,entries,onHistory,onAchievements,onCatalog}:{p:UiPalette;entries:EntretienEntry[];onHistory:()=>void;onAchievements:()=>void;onCatalog:()=>void}){
 const [showTotalXp,setShowTotalXp]=useState(false);
 const summary=calculateEntretien(entries),progress=entretienProgress(summary.domainXp);
 const orderedSkills=showTotalXp
  ? [...ENTRETIEN_SKILLS].sort((a,b)=>summary.skills[b]-summary.skills[a])
  : ENTRETIEN_SKILLS;
 const maxSkillXp=Math.max(0,...ENTRETIEN_SKILLS.map(skill=>summary.skills[skill]));
 const shortcuts=[['Historique','▤',onHistory],['Succès','✦',onAchievements],['Activités','◆',onCatalog]] as const;
 return <View>
  <View style={{backgroundColor:p.highlight,borderWidth:1,borderColor:p.accent,borderRadius:17,padding:11,marginBottom:12}}>
   <View style={{flexDirection:'row',alignItems:'center',gap:10}}>
    <EntretienArt skill="domain" accent={p.accent} size={52}/>
    <View style={{flex:1}}>
     <Text style={{color:p.text,fontSize:18,fontWeight:'900'}}>Niveau {progress.level}</Text>
     <Text style={{color:p.muted,fontSize:12}}>{Math.round(summary.domainXp).toLocaleString('fr-FR')} XP cumulées</Text>
    </View>
   </View>
   <EntretienProgressBar xp={summary.domainXp} p={p}/>
  </View>
  <View style={{flexDirection:'row',marginBottom:14}}>
   {shortcuts.map(([label,icon,onPress])=><Pressable key={label} onPress={onPress} style={({pressed})=>({flex:1,backgroundColor:pressed?p.raised:p.card,borderColor:pressed?p.accent:p.line,borderWidth:1,borderRadius:14,marginHorizontal:3,paddingVertical:13,alignItems:'center',transform:[{scale:pressed?0.96:1}]})}>
    <Text style={{color:p.accent,fontSize:26}}>{icon}</Text>
    <Text style={{color:p.text,fontWeight:'800',fontSize:12,marginTop:4}}>{label}</Text>
   </Pressable>)}
  </View>
  <Text style={{color:p.text,fontSize:19,fontWeight:'900',marginBottom:10}}>Compétences</Text>
  <SkillXpSwitch p={p} total={showTotalXp} onChange={setShowTotalXp}/>
  <View style={{backgroundColor:p.card,borderWidth:1,borderColor:p.line,borderRadius:16,padding:14}}>
   {orderedSkills.map((skill,index)=><View key={skill} style={{marginBottom:index===orderedSkills.length-1?0:15}}>
    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
     <Text style={{color:p.text,fontWeight:'700',fontSize:13}}>{ENTRETIEN_LABELS[skill]}</Text>
     <Text style={{color:p.accent,fontWeight:'800',fontSize:12}}>Niv. {entretienProgress(summary.skills[skill]).level}</Text>
    </View>
    {showTotalXp?<SkillTotalXpBar xp={summary.skills[skill]} maxXp={maxSkillXp} p={p}/>:<EntretienProgressBar xp={summary.skills[skill]} p={p}/>}
   </View>)}
  </View>
 </View>;
}
export function EntretienHistory({p,entries,onEntry,onDelete}:{p:UiPalette;entries:EntretienEntry[];onEntry:(task?:EntretienTask,edit?:EntretienEntry)=>void;onDelete:(id:string)=>void}){
 const summary=calculateEntretien(entries);
 return <View>
  <Text style={{color:p.muted,marginBottom:13}}>{entries.length} activité(s) enregistrée(s) · suppression et modification des activités à durée ou taille.</Text>
  {summary.entriesWithXp.length===0?<Text style={{color:p.muted}}>Aucune activité enregistrée.</Text>:null}
  {summary.entriesWithXp.slice().reverse().map(({entry,activityXp,achievementXp})=><View key={entry.id} style={{flexDirection:'row',alignItems:'center',paddingVertical:12,borderBottomWidth:1,borderColor:p.line,gap:6}}>
   <View style={{flex:1}}>
    <Text style={{color:p.text,fontWeight:'700',fontSize:13}}>{ENTRETIEN_TASKS.find(t=>t.id===entry.taskId)?.name??'Activité'}</Text>
    <Text style={{color:p.muted,fontSize:11,marginTop:3}}>{entry.localDay} · +{activityXp+achievementXp} XP</Text>
   </View>
   {ENTRETIEN_TASKS.find(t=>t.id===entry.taskId)?.mode!=='fixed'?<Pressable accessibilityLabel="Modifier l’activité" onPress={()=>{const task=ENTRETIEN_TASKS.find(t=>t.id===entry.taskId);if(task)onEntry(task,entry);}} style={{padding:10}}><Text style={{color:p.accent,fontSize:17}}>✎</Text></Pressable>:null}
   <Pressable accessibilityLabel="Supprimer l’activité" onPress={()=>Alert.alert('Supprimer cette activité ?','Les XP et les succès seront recalculés.',[{text:'Annuler',style:'cancel'},{text:'Supprimer',style:'destructive',onPress:()=>onDelete(entry.id)}])} style={{padding:10}}><Text style={{color:p.muted,fontSize:17}}>✕</Text></Pressable>
  </View>)}
 </View>;
}
/** Icônes de sous-catégories illustrant leur sujet, indépendamment du thème. */
function SubcategoryArt({name,accent,size=54}:{name:string;accent:string;size?:number}){
 const line={stroke:accent,strokeWidth:5,strokeLinecap:'round' as const,strokeLinejoin:'round' as const,fill:'none' as const};
 return <Svg width={size} height={size} viewBox="0 0 100 100">
  <Circle cx="50" cy="50" r="45" fill={accent} opacity={0.12}/>
  {name==='Sols et surfaces'?<><Path d="M24 70 L76 70 M30 31 L42 67 M25 26 L34 22 L52 64" {...line}/><Rect x="22" y="69" width="56" height="8" rx="3" fill={accent}/></>:
  name==='Cuisine et sanitaires'||name==='Cuisine'?<><Rect x="22" y="42" width="56" height="34" rx="5" {...line}/><Path d="M20 37 H80 M33 26 V38 M45 26 V38 M66 25 V38" {...line}/><Circle cx="50" cy="58" r="8" {...line}/></>:
  name==='Déchets et animaux'?<><Path d="M28 35 L34 77 H68 L74 35 M24 32 H78 M40 25 H61" {...line}/><Path d="M42 46 V65 M58 46 V65" {...line}/><Circle cx="75" cy="20" r="6" fill={accent}/></>:
  name==='Voiture et textiles'?<><Path d="M22 58 L30 37 H70 L79 58 V74 H22 Z M30 58 H72" {...line}/><Circle cx="34" cy="72" r="7" fill={accent}/><Circle cx="68" cy="72" r="7" fill={accent}/></>:
  name==='Linge'||name==='Linge et machines'?<><Rect x="25" y="22" width="50" height="60" rx="5" {...line}/><Circle cx="50" cy="58" r="17" {...line}/><Circle cx="35" cy="33" r="3" fill={accent}/><Path d="M46 53 L54 62" {...line}/></>:
  name==='Organisation'?<><Rect x="23" y="25" width="54" height="55" rx="4" {...line}/><Path d="M23 44 H77 M23 62 H77 M49 44 V62" {...line}/></>:
  name==='Réparations et travaux'?<><Path d="M28 25 L36 35 L46 29 L38 19 Q57 17 58 38 L78 69 L68 79 L42 47 Q21 46 28 25" {...line}/></>:
  <><Path d="M30 25 V69 M20 69 H80 M36 40 L49 30 L61 40 L75 29 M52 68 V79" {...line}/><Circle cx="76" cy="27" r="6" fill={accent}/></>}
 </Svg>;
}
function GroupChoices({p,skill,value,onChange}:{p:UiPalette;skill:EntretienSkill;value:string|null;onChange:(next:string|null)=>void}){
 const groups=ENTRETIEN_GROUPS[skill];
 // Chaque rangée occupe toute la largeur : 5 groupes = 3 + 2 ; 4 = 2 + 2.
 const rows=groups.length===5?[groups.slice(0,3),groups.slice(3)]:groups.length<=4
  ?Array.from({length:Math.ceil(groups.length/2)},(_,index)=>groups.slice(index*2,index*2+2))
  :Array.from({length:Math.ceil(groups.length/3)},(_,index)=>groups.slice(index*3,index*3+3));
 return <View style={{gap:9,marginBottom:13}}>
  {rows.map((row,index)=><View key={index} style={{flexDirection:'row',gap:9}}>
   {row.map(item=><Pressable key={item.name} accessibilityRole="button" accessibilityState={{selected:value===item.name}} onPress={()=>onChange(value===item.name?null:item.name)}
    style={({pressed})=>({flex:1,minWidth:0,minHeight:102,alignItems:'center',justifyContent:'center',gap:5,padding:8,borderWidth:1,
     borderColor:value===item.name||pressed?p.accent:p.line,borderRadius:13,
     backgroundColor:pressed||value===item.name?p.raised:p.card,opacity:pressed?0.85:1,
     transform:[{scale:pressed?0.97:1}]})}>
    <SubcategoryArt name={item.name} accent={p.accent}/>
    <Text style={{color:p.text,fontSize:12,fontWeight:value===item.name?'900':'700',textAlign:'center'}}>{item.name}</Text>
   </Pressable>)}
  </View>)}
 </View>;
}
export function EntretienCatalog({p,favorites,onToggle}:{p:UiPalette;favorites:string[];onToggle:(id:string)=>void}){
 const [category,setCategory]=useState<EntretienSkill>('nettoyage');
 const [search,setSearch]=useState(''),[group,setGroup]=useState<string|null>(null);
 const visible=ENTRETIEN_TASKS.filter(t=>t.skill===category&&(!group||entretienGroupFor(t)===group)&&t.name.toLowerCase().includes(search.toLowerCase()));
 return <View>
  <Text style={{color:p.muted,marginBottom:12}}>{ENTRETIEN_TASKS.length} activités · utilise l’étoile pour les ajouter à tes favoris.</Text>
  <View style={{flexDirection:'row',gap:6,marginBottom:12}}>{ENTRETIEN_SKILLS.map(skill=><Pressable key={skill} onPress={()=>{setCategory(skill);setGroup(null);setSearch('');}} style={{flex:1,alignItems:'center',borderWidth:1,borderColor:category===skill?p.accent:p.line,borderRadius:12,padding:5,backgroundColor:p.card}}>
   <EntretienArt skill={skill} size={48} accent={p.accent}/><Text style={{color:p.text,fontSize:11}}>{ENTRETIEN_LABELS[skill]}</Text>
  </Pressable>)}</View>
  <GroupChoices p={p} skill={category} value={group} onChange={setGroup}/>
  <TextInput placeholder="Rechercher une activité…" placeholderTextColor={p.muted} value={search} onChangeText={setSearch} style={{backgroundColor:p.card,color:p.text,borderRadius:12,borderWidth:1,borderColor:p.line,padding:12,marginBottom:8}}/>
  {visible.map(task=><TaskRow key={task.id} task={task} p={p} favorite={favorites.includes(task.id)} onStar={()=>onToggle(task.id)}/>)}
 </View>;
}
export function EntretienAchievements({p,entries}:{p:UiPalette;entries:EntretienEntry[]}){
 const summary=calculateEntretien(entries),unlocked=new Set(summary.unlocks.map(u=>u.id));
 const tierNames=['bronze','emeraude','saphir','rubis','diamant','diamant','diamant','diamant','diamant'] as const;
 return <View>
  <Text style={{color:p.muted,marginBottom:14}}>{unlocked.size} / {ENTRETIEN_ACHIEVEMENTS.length} rangs débloqués · récompenses XP du domaine</Text>
  {ENTRETIEN_SKILLS.map(skill=><View key={skill} style={{marginBottom:18}}>
   <Text style={{color:p.text,fontSize:18,fontWeight:'900',marginBottom:8}}>{ENTRETIEN_LABELS[skill]}</Text>
   {ENTRETIEN_ACHIEVEMENTS.filter(a=>a.skill===skill).map(a=>{
    const progress=entretienAchievementValue(entries,a),won=unlocked.has(a.id);
    return <View key={a.id} style={{backgroundColor:p.card,borderColor:won?p.accent:p.line,borderWidth:1,borderRadius:12,padding:12,marginBottom:7,opacity:won?1:.85}}>
     <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
      <AchievementArt tier={tierNames[a.rank]} locked={!won} size={65}/>
      <View style={{flex:1}}>
       <Text style={{color:p.text,fontWeight:'800'}}>{a.title} {won?'✓':''}</Text>
       <Text style={{color:p.muted,fontSize:12,marginTop:4}}>{a.description.replace(/\s*:\s*\d+$/,'')}</Text>
       <Text style={{color:p.accent,fontWeight:'800',marginTop:5}}>{progress.toLocaleString('fr-FR')} / {a.target.toLocaleString('fr-FR')} · +{a.rewardXp.toLocaleString('fr-FR')} XP</Text>
       <View style={{height:5,backgroundColor:p.line,borderRadius:5,marginTop:7,overflow:'hidden'}}><View style={{height:'100%',width:`${Math.min(100,100*progress/a.target)}%`,backgroundColor:p.accent}}/></View>
      </View>
     </View>
    </View>;
   })}
  </View>)}
 </View>;
}
export function EntretienEntryScreen({p,entries,favorites,onToggle,onCommit,initialTask,editing}:{p:UiPalette;entries:EntretienEntry[];favorites:string[];onToggle:(id:string)=>void;onCommit:(entry:EntretienEntry)=>void;initialTask?:EntretienTask|null;editing?:EntretienEntry|null}){
 const [category,setCategory]=useState<EntretienSkill|null>(null),[search,setSearch]=useState(''),[group,setGroup]=useState<string|null>(null);
 const [selected,setSelected]=useState<EntretienTask|null>(initialTask??null),[size,setSize]=useState<'small'|'medium'|'large'>(editing?.size??'small'),[minutes,setMinutes]=useState(String(editing?.minutes??30));
 const choose=(task:EntretienTask)=>{setSelected(task);setSize(editing?.taskId===task.id&&editing.size?editing.size:'small');setMinutes(String(editing?.taskId===task.id&&editing.minutes?editing.minutes:30));};
 const favTasks=favorites.map(id=>ENTRETIEN_TASKS.find(t=>t.id===id)).filter((t):t is EntretienTask=>!!t);
 const submit=()=>{
  if(!selected)return;
  const entry:EntretienEntry={id:editing?.id??`${Date.now()}-${Math.random().toString(36).slice(2)}`,createdAt:editing?.createdAt??new Date().toISOString(),localDay:editing?.localDay??dateNow(),taskId:selected.id,...(selected.mode==='size'?{size}:{}),...(selected.mode==='minutes'?{minutes:Number(minutes.replace(',','.'))}:{})};
  try{entretienBaseXp(entry);onCommit(entry);setSelected(null);}catch(e){Alert.alert('Saisie invalide',String(e));}
 };
 return <View>
  <Text style={{color:p.text,fontSize:20,fontWeight:'900',marginBottom:7}}>Favoris</Text>
  {favTasks.length?favTasks.map(task=><TaskRow key={task.id} task={task} p={p} favorite onStar={()=>onToggle(task.id)} onPress={()=>choose(task)}/>):<Text style={{color:p.muted,marginBottom:12}}>Ajoute des étoiles pour retrouver ici tes activités.</Text>}
  <Text style={{color:p.text,fontSize:20,fontWeight:'900',marginTop:20,marginBottom:10}}>Autres activités</Text>
  <View style={{flexDirection:'row',gap:7,marginBottom:12}}>{ENTRETIEN_SKILLS.map(skill=><Pressable key={skill} onPress={()=>{setCategory(category===skill?null:skill);setGroup(null);setSearch('');}} style={{flex:1,alignItems:'center',borderWidth:1,borderColor:category===skill?p.accent:p.line,borderRadius:13,padding:6,backgroundColor:p.card}}>
   <EntretienArt skill={skill} accent={p.accent} size={58}/><Text style={{color:p.text,fontSize:11,fontWeight:'700'}}>{ENTRETIEN_LABELS[skill]}</Text>
  </Pressable>)}</View>
  {category?<><GroupChoices p={p} skill={category} value={group} onChange={setGroup}/><TextInput placeholder="Rechercher une activité…" placeholderTextColor={p.muted} value={search} onChangeText={setSearch} style={{color:p.text,backgroundColor:p.card,borderWidth:1,borderColor:p.line,borderRadius:12,padding:12,marginBottom:10}}/>
   {ENTRETIEN_TASKS.filter(t=>t.skill===category&&(!group||entretienGroupFor(t)===group)&&t.name.toLowerCase().includes(search.toLowerCase())).map(task=><TaskRow key={task.id} task={task} p={p} favorite={favorites.includes(task.id)} onStar={()=>onToggle(task.id)} onPress={()=>choose(task)}/>)}</>:null}
  <Modal visible={!!selected} transparent animationType="fade" onRequestClose={()=>setSelected(null)}>
   <View style={{flex:1,backgroundColor:'#00000099',justifyContent:'center',padding:20}}>
    <View style={{backgroundColor:p.card,borderColor:p.accent,borderWidth:1,borderRadius:18,padding:18,gap:14}}>
     <Text style={{color:p.text,fontSize:19,fontWeight:'900'}}>{selected?.name}</Text>
     {selected?.mode==='size'?<View style={{flexDirection:'row',gap:7}}>{(['small','medium','large'] as const).map((value,i)=><Pressable key={value} onPress={()=>setSize(value)} style={{flex:1,padding:12,borderRadius:12,borderWidth:1,borderColor:size===value?p.accent:p.line}}><Text style={{color:p.text,textAlign:'center'}}>{['Petite','Moyenne','Grande'][i]}</Text></Pressable>)}</View>:null}
     {selected?.mode==='minutes'?<TextInput keyboardType="numeric" value={minutes} onChangeText={setMinutes} placeholder="Durée en minutes (1 à 1440)" placeholderTextColor={p.muted} style={{color:p.text,borderColor:p.line,borderWidth:1,borderRadius:12,padding:12}}/>:null}
     <Text style={{color:p.muted,fontSize:12}}>Confirmer {editing?'la modification':'l’enregistrement'} de cette activité ?</Text>
     <View style={{flexDirection:'row',justifyContent:'flex-end',gap:12,alignItems:'center'}}>
      <Pressable onPress={()=>setSelected(null)} style={{padding:10}}><Text style={{color:p.muted,fontWeight:'700'}}>Annuler</Text></Pressable>
      <Pressable onPress={submit} style={{backgroundColor:p.accent,paddingHorizontal:17,paddingVertical:10,borderRadius:10}}><Text style={{color:p.bg,fontWeight:'800'}}>Confirmer</Text></Pressable>
     </View>
    </View>
   </View>
  </Modal>
  {entries.length?<Text style={{color:p.muted,marginTop:24}}>{entries.length} activités enregistrées</Text>:null}
 </View>;
}
