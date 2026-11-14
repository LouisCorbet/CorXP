import React,{useState} from 'react';
import {Alert,Modal,Pressable,Text,TextInput,View} from 'react-native';
import Svg,{Circle,Rect,Path,Line,Ellipse} from 'react-native-svg';
import {ENTRETIEN_TASKS,ENTRETIEN_GROUPS,entretienGroupFor,ENTRETIEN_SKILLS,ENTRETIEN_LABELS,ENTRETIEN_ACHIEVEMENTS,ENTRETIEN_TIERS,entretienProgress,entretienBaseXp,calculateEntretien,type EntretienSkill,type EntretienTask,type EntretienEntry} from '../domain/entretien';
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
function Bar({xp,p}:{xp:number;p:UiPalette}){
 const progress=entretienProgress(xp);
 return <View style={{marginTop:5}}>
  <View style={{height:7,borderRadius:6,backgroundColor:p.raised,overflow:'hidden'}}><View style={{height:'100%',width:`${100*progress.earnedInLevel/progress.requiredForNext}%`,backgroundColor:p.accent}}/></View>
  <Text style={{fontSize:11,color:p.muted,marginTop:4}}>{Math.round(progress.earnedInLevel)} / {progress.requiredForNext} XP</Text>
 </View>;
}
function TaskRow({task,p,favorite,onStar,onPress}:{task:EntretienTask;p:UiPalette;favorite:boolean;onStar:()=>void;onPress?:()=>void}){
 return <View style={{flexDirection:'row',alignItems:'center',borderBottomWidth:1,borderColor:p.line,paddingVertical:9,gap:8}}>
  <Pressable accessibilityLabel={favorite?'Retirer des favoris':'Ajouter aux favoris'} onPress={onStar} style={{padding:6}}><Text style={{color:favorite?'#E8B34B':p.muted,fontSize:23}}>{favorite?'★':'☆'}</Text></Pressable>
  <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress?'button':undefined} accessibilityLabel={onPress?`Enregistrer ${task.name}`:undefined} style={{flex:1,flexDirection:'row',alignItems:'center',gap:8}}><View style={{flex:1}}><Text style={{color:p.text,fontSize:13,fontWeight:'600'}}>{task.name}</Text><Text style={{color:p.muted,fontSize:10}}>{ENTRETIEN_LABELS[task.skill]}</Text></View><Text style={{color:p.accent,fontWeight:'800',fontSize:12}}>{task.mode==='fixed'?`+${Math.round(task.xp*2.3)}`:'Variable'}</Text></Pressable>

 </View>;
}
export function EntretienDomain({p,entries,onEntry,onDelete,onAchievements,onCatalog}:{p:UiPalette;entries:EntretienEntry[];onEntry:(task?:EntretienTask,edit?:EntretienEntry)=>void;onDelete:(id:string)=>void;onAchievements:()=>void;onCatalog:()=>void}){
 const summary=calculateEntretien(entries),progress=entretienProgress(summary.domainXp);
 const [historyAll,setHistoryAll]=useState(false);
 return <View>
  <View style={{backgroundColor:p.card,borderColor:p.line,borderWidth:1,borderRadius:18,padding:15,marginBottom:14}}>
   <View style={{flexDirection:'row',alignItems:'center',gap:12}}><EntretienArt skill="domain" accent={p.accent} size={75}/>
    <View style={{flex:1}}><Text style={{fontSize:22,fontWeight:'900',color:p.text}}>Entretien · Niv. {progress.level}</Text><Text style={{color:p.muted}}>{Math.round(summary.domainXp).toLocaleString('fr-FR')} XP</Text></View></View>
   <Bar xp={summary.domainXp} p={p}/>
  </View>
  <Text style={{fontSize:19,color:p.text,fontWeight:'900',marginBottom:10}}>Compétences</Text>
  <View style={{gap:9,marginBottom:17}}>{ENTRETIEN_SKILLS.map(skill=><View key={skill} style={{flexDirection:'row',alignItems:'center',backgroundColor:p.card,borderWidth:1,borderColor:p.line,borderRadius:14,padding:10,gap:12}}>
   <EntretienArt skill={skill} size={52} accent={p.accent}/>
   <View style={{flex:1}}>
    <View style={{flexDirection:'row',justifyContent:'space-between'}}><Text style={{color:p.text,fontSize:15,fontWeight:'800'}}>{ENTRETIEN_LABELS[skill]}</Text><Text style={{color:p.accent,fontWeight:'800'}}>Niv. {entretienProgress(summary.skills[skill]).level}</Text></View>
    <Bar xp={summary.skills[skill]} p={p}/>
   </View>
  </View>)}</View>
  <View style={{flexDirection:'row',gap:9,marginBottom:16}}>
   <Pressable onPress={onAchievements} style={{flex:1,backgroundColor:p.card,borderColor:p.line,borderWidth:1,borderRadius:14,paddingVertical:16,alignItems:'center'}}><Text style={{color:p.accent,fontSize:23}}>✦</Text><Text style={{color:p.text,fontWeight:'800'}}>Succès</Text><Text style={{color:p.muted,fontSize:11}}>{summary.unlocks.length} / {ENTRETIEN_ACHIEVEMENTS.length}</Text></Pressable>
   <Pressable onPress={onCatalog} style={{flex:1,backgroundColor:p.card,borderColor:p.line,borderWidth:1,borderRadius:14,paddingVertical:16,alignItems:'center'}}><Text style={{color:p.accent,fontSize:23}}>▤</Text><Text style={{color:p.text,fontWeight:'800'}}>Activités</Text><Text style={{color:p.muted,fontSize:11}}>{ENTRETIEN_TASKS.length} activités</Text></Pressable>
  </View>
  <Text style={{color:p.text,fontSize:16,fontWeight:'800',marginTop:12,marginBottom:6}}>Historique récent</Text>
  {(historyAll?summary.entriesWithXp:summary.entriesWithXp.slice(-8)).slice().reverse().map(({entry,activityXp,achievementXp})=><View key={entry.id} style={{flexDirection:'row',justifyContent:'space-between',paddingVertical:7,borderBottomWidth:1,borderColor:p.line}}><Text style={{color:p.text,flex:1,fontSize:12}}>{entry.localDay} · {ENTRETIEN_TASKS.find(t=>t.id===entry.taskId)?.name}</Text><Text style={{color:p.accent,fontSize:12,fontWeight:'700'}}>+{activityXp+achievementXp} XP</Text><Pressable accessibilityLabel="Modifier l’activité" onPress={()=>{const task=ENTRETIEN_TASKS.find(t=>t.id===entry.taskId);if(task)onEntry(task,entry);}} style={{paddingHorizontal:9}}><Text style={{color:p.accent}}>✎</Text></Pressable><Pressable accessibilityLabel="Supprimer l’activité" onPress={()=>Alert.alert('Supprimer cette activité ?', 'Les XP et les succès seront recalculés.',[{text:'Annuler',style:'cancel'},{text:'Supprimer',style:'destructive',onPress:()=>onDelete(entry.id)}])} style={{paddingHorizontal:9}}><Text style={{color:p.muted}}>✕</Text></Pressable></View>)}
  {summary.entriesWithXp.length>8?<Pressable onPress={()=>setHistoryAll(v=>!v)} style={{paddingVertical:12}}><Text style={{color:p.accent,fontWeight:'700'}}>{historyAll?'Réduire l’historique':'Voir tout l’historique'}</Text></Pressable>:null}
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
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:7,marginBottom:9}}>{ENTRETIEN_GROUPS[category].map(item=><Pressable key={item.name} onPress={()=>setGroup(group===item.name?null:item.name)} style={{padding:9,borderWidth:1,borderColor:group===item.name?p.accent:p.line,borderRadius:11,backgroundColor:p.card}}><Text style={{color:p.text,fontSize:12}}>{item.name}</Text></Pressable>)}</View>
  <TextInput placeholder="Rechercher une activité…" placeholderTextColor={p.muted} value={search} onChangeText={setSearch} style={{backgroundColor:p.card,color:p.text,borderRadius:12,borderWidth:1,borderColor:p.line,padding:12,marginBottom:8}}/>
  {visible.map(task=><TaskRow key={task.id} task={task} p={p} favorite={favorites.includes(task.id)} onStar={()=>onToggle(task.id)}/>)}
 </View>;
}
export function EntretienAchievements({p,entries}:{p:UiPalette;entries:EntretienEntry[]}){
 const summary=calculateEntretien(entries),unlocked=new Set(summary.unlocks.map(u=>u.id));
 return <View>
  <Text style={{color:p.muted,marginBottom:14}}>{unlocked.size} / {ENTRETIEN_ACHIEVEMENTS.length} rangs débloqués · récompenses XP du domaine</Text>
  {ENTRETIEN_SKILLS.map(skill=><View key={skill} style={{marginBottom:18}}>
   <Text style={{color:p.text,fontSize:18,fontWeight:'900',marginBottom:8}}>{ENTRETIEN_LABELS[skill]}</Text>
   {ENTRETIEN_ACHIEVEMENTS.filter(a=>a.skill===skill).map(a=><View key={a.id} style={{backgroundColor:p.card,borderColor:unlocked.has(a.id)?p.accent:p.line,borderWidth:1,borderRadius:12,padding:12,marginBottom:7,opacity:unlocked.has(a.id)?1:.8}}>
    <View style={{flexDirection:'row',justifyContent:'space-between',gap:8}}><Text style={{color:p.text,fontWeight:'800',flex:1}}>{unlocked.has(a.id)?'✓  ':''}{a.title}</Text><Text style={{color:p.accent,fontWeight:'800'}}>+{a.rewardXp} XP</Text></View>
    <Text style={{color:p.muted,fontSize:12,marginTop:4}}>{a.description} · Objectif : {a.target}</Text>
   </View>)}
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
  {category?<><View style={{flexDirection:"row",flexWrap:"wrap",gap:7,marginBottom:9}}>{ENTRETIEN_GROUPS[category].map(item=><Pressable key={item.name} onPress={()=>setGroup(group===item.name?null:item.name)} style={{padding:9,borderWidth:1,borderColor:group===item.name?p.accent:p.line,borderRadius:11,backgroundColor:p.card}}><Text style={{color:p.text,fontSize:12}}>{item.name}</Text></Pressable>)}</View><TextInput placeholder="Rechercher une activité…" placeholderTextColor={p.muted} value={search} onChangeText={setSearch} style={{color:p.text,backgroundColor:p.card,borderWidth:1,borderColor:p.line,borderRadius:12,padding:12}}/>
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
