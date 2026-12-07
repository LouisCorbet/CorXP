import { UpdateSettings, useAppUpdates } from './src/components/UpdateSettings';
import { ChallengePreferences } from './src/components/ChallengePreferences';
import { GOALS, EMPTY_CHALLENGE_CONTEXT, type ChallengeContext, type ChallengeSettings, type BodyMeasurement } from './src/domain/challengeGoals';
import { paletteFor } from './src/domain/themes';
import { openRestTimerOverlaySettings, syncRestTimerOverlay } from './src/services/restTimer';
import { SkillTotalXpBar, SkillXpSwitch } from './src/components/SkillXpComparison';
import { ChallengePanel, formatMultiplier } from './src/components/ChallengePanel';
import { advanceChallenges, challengeMultiplier, EMPTY_CHALLENGES, type ChallengeWindow } from './src/domain/challenges';
import React, { useEffect, useMemo, useState } from 'react';
import Svg, { Path, Line, Polyline } from 'react-native-svg';
import { Alert, Animated, AppState, BackHandler, Linking, Modal, Pressable, SafeAreaView, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Constants from 'expo-constants';
import { NavigationBar } from 'expo-navigation-bar';
import { getAppIconState, setAppIcon, supportsAlternateIcons } from 'expo-awesome-app-icon';
import { ACHIEVEMENTS, CHALLENGE_ACHIEVEMENTS, newId, calculateSummary, groupSessions, type ActivityEntry, type DaySession, type StoredProfile, type Achievement, type Summary, isTimedSet } from './src/domain/activity';
import { EXERCISES, type Exercise, getExercise } from './src/domain/exercises';
import { getExerciseDescription } from './src/domain/exerciseInstructions';
import { progressFromTotalXp, MUSCLES, type Skill } from './src/domain/musculation';
import { listEntryTemplates, saveEntryTemplate, prepareEntryDraft, loadChallenges, saveChallenges, ensureActivitySchema, listEntries, loadProfile, saveProfile, storeEntry, updateEntry, deleteEntry, loadReminder, saveReminder, DEFAULT_REMINDER, type ReminderSettings } from './src/data/activityStore';
import { scheduleMotivation, scheduleChallengeReminder, type ChallengeReminder } from './src/services/reminders';
import { ReminderSettingsPanel } from './src/components/ReminderSettingsPanel';
import ProgressWidget from './src/widgets/ProgressWidget';
import GlobalProgressWidget from './src/widgets/GlobalProgressWidget';
import EntretienProgressWidget from './src/widgets/EntretienProgressWidget';
import { globalProgressFromDomains } from './src/domain/globalProgress';
import { prepareDomainWidgetImages, prepareEntretienWidgetImages, prepareGlobalWidgetImage } from './src/services/widgetImages';
import { Action, ExercisePicker, titleCase, type UiPalette } from './src/components/ExercisePicker';
import { AchievementArt, DomainArt, ExerciseArt, MusclePie, artColor, AvatarArt, ThemeArt } from './src/components/Art';
import { ExerciseXpDetails } from './src/components/ExerciseXpDetails';
import { EntryScreen } from './src/components/EntryScreen';
import { RestTimer, useRestTimer } from './src/components/RestTimer';
import { ENTRY_DRAFT_KEY, ENTRY_TEMPLATE_SOURCE_KEY, TEMPLATE_EDITOR_KEY, replaceExercise, type EntryTemplate } from './src/domain/entryDraft';
import { clearDraft, loadDraft, saveDraft } from './src/data/draftStore';
import { EntretienArt, EntretienProgressBar, EntretienDomain, EntretienHistory, EntretienCatalog, EntretienAchievements, EntretienEntryScreen } from './src/components/EntretienScreens';
import { calculateEntretien, entretienProgress, ENTRETIEN_SKILLS, ENTRETIEN_ACHIEVEMENTS, ENTRETIEN_LABELS, type EntretienTask, type EntretienEntry } from './src/domain/entretien';
import { ensureEntretienSchema, listEntretienEntries, listEntretienFavorites, saveEntretienEntry, updateEntretienEntry, deleteEntretienEntry, toggleEntretienFavorite } from './src/data/entretienStore';

type Screen='home'|'profile'|'domain'|'entry'|'exercises'|'achievements'|'dashboard'|'templates'|'template-editor'|'changelog'|'entretien'|'entretien-entry'|'entretien-history'|'entretien-catalog'|'entretien-achievements';
const CHALLENGE_REMINDER_DEFAULTS:Record<ChallengeReminder,ReminderSettings>={
  daily:{...DEFAULT_REMINDER,weekdays:[1,2,3,4,5,6,7]},
  weekly:{...DEFAULT_REMINDER,weekdays:[2]},
};
const challengeReminderKey=(kind:ChallengeReminder)=>`challenge-reminder-${kind}`;
const fmt=(n:number)=>new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2}).format(n);
const dateLabel=(date:string)=>date.split('-').reverse().join('/');
const blank:StoredProfile={name:'',weightKg:70,avatar:'◆',theme:'dark',colorMode:'dark',favorites:[]};
const skills:Skill[]=[...MUSCLES,'cardio'];
function MeasurementCurve({p,values,label}:{p:UiPalette;values:{at:number;value:number}[];label:string}){
  if(!values.length)return null;
  const ordered=values.slice().reverse();
  const low=Math.min(...ordered.map(item=>item.value));
  const high=Math.max(...ordered.map(item=>item.value));
  const span=(ordered.at(-1)?.at??0)-ordered[0].at;
  const points=ordered.map(item=>`${span?8+264*(item.at-ordered[0].at)/span:140},${high===low?28:48-40*(item.value-low)/(high-low)}`).join(' ');
  return <View style={{marginTop:8}}>
    <Text style={{color:p.text,fontWeight:'800'}}>{label} · {fmt(values[0].value)}</Text>
    {values.length>1?<Svg width="100%" height={56} viewBox="0 0 280 56"><Polyline points={points} fill="none" stroke={p.accent} strokeWidth={2}/></Svg>:null}
  </View>;
}
function Progress({xp,p,compact=false}:{xp:number;p:UiPalette;compact?:boolean}){
  const value=progressFromTotalXp(xp),percent=100*value.earnedInLevel/value.requiredForNext;
  return <View style={{marginTop:compact?4:8}}>
    <View style={{height:compact?7:10,backgroundColor:p.raised,borderRadius:8,overflow:'hidden'}}><View style={{height:'100%',width:`${percent}%`,backgroundColor:compact?p.secondary:p.accent,borderRadius:8}}/></View>
    <Text style={{color:p.muted,marginTop:compact?4:7,fontSize:compact?11:12}}>{fmt(value.earnedInLevel)} / {fmt(value.requiredForNext)} XP · {fmt(value.requiredForNext-value.earnedInLevel)} restantes</Text>
  </View>;
}
function SessionIcon({kind,color}:{kind:'edit'|'delete';color:string}){
  return <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color}
    strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    {kind==='edit'?<>
      <Path d="M12 20h9"/>
      <Path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/>
    </>:<>
      <Path d="M3 6h18 M8 6V4h8v2 M5 6l1 14h12l1-14"/>
      <Line x1={10} y1={10} x2={10} y2={17}/>
      <Line x1={14} y1={10} x2={14} y2={17}/>
    </>}
  </Svg>;
}
function Card({children,p}:{children:React.ReactNode;p:UiPalette}){
  return <View style={{borderWidth:1,borderColor:p.line,backgroundColor:p.card,borderRadius:17,padding:15,marginBottom:12}}>{children}</View>;
}
function Heading({text,sub,p}:{text:string;sub?:string;p:UiPalette}){
  return <View style={{marginBottom:20}}><Text style={{color:p.text,fontSize:27,fontWeight:'900'}}>{text}</Text>{sub?<Text style={{color:p.muted,marginTop:5}}>{sub}</Text>:null}</View>;
}
function LinkCard({name,sub,p,onPress,mark}:{name:string;sub:string;p:UiPalette;onPress:()=>void;mark?:React.ReactNode}){
  return <Pressable onPress={onPress} accessibilityRole="button" style={({pressed})=>({backgroundColor:pressed?p.raised:p.card,borderColor:pressed?p.accent:p.line,borderWidth:1,borderRadius:17,padding:14,marginBottom:10,flexDirection:'row',alignItems:'center',gap:12,transform:[{scale:pressed?0.985:1}]})}>
    <View style={{width:48,alignItems:'center'}}>{mark??<Text style={{color:p.accent,fontSize:30}}>◈</Text>}</View>
    <View style={{flex:1}}><Text style={{color:p.text,fontWeight:'800',fontSize:16}}>{name}</Text><Text style={{color:p.muted,fontSize:12,marginTop:3}}>{sub}</Text></View>
    <Text style={{color:p.accent,fontSize:21}}>›</Text>
  </Pressable>;
}
const PROFILE_SECTIONS={
  identity:'Mon profil',avatar:'Avatar',theme:'Thème et apparence',preferences:'Défis et préférences',
  notifications:'Notifications',updates:'Mises à jour',measurement:'Ajouter une pesée',
} as const;
const PROFILE_THEMES=[
  ['dark','Violet'],['earth','Terre'],['ocean','Océan'],['forest','Forêt'],['ember','Braises'],['neon','Néon'],
] as const;

function ModalFrame({children,visible,onClose,p}:{children:React.ReactNode;visible:boolean;onClose:()=>void;p:UiPalette}){
  return <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
    <View style={{flex:1,backgroundColor:'#000A',justifyContent:'center',padding:16}}>
      <View style={{backgroundColor:p.card,borderColor:p.line,borderWidth:1,borderRadius:22,maxHeight:'88%',padding:18}}>
        <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
        <Action p={p} label="Fermer" onPress={onClose}/>
      </View>
    </View>
  </Modal>;
}
function musculationAchievementValue(a:Achievement,summary:Summary):number{
 const entries=summary.entriesWithXp.map(item=>item.entry);
 if(a.metric.startsWith('challenges'))return summary.challengeCounts?.[a.metric]??0;
 if(a.metric==='entries')return entries.length;
 if(a.metric==='days')return new Set(entries.map(entry=>entry.localDay)).size;
 if(a.metric==='kg')return summary.totalVolumeKg;
 if(a.metric==='unique')return new Set(entries.flatMap(entry=>entry.items.map(item=>item.exerciseId))).size;
 if(a.metric==='minutes')return summary.totalCardioMinutes;
 const records=summary.records.filter(record=>record.exerciseId===a.exerciseId);
 if(a.metric==='maxKg')return Math.max(0,...records.map(record=>record.weightKg));
 if(a.metric==='maxReps')return Math.max(0,...records.map(record=>record.reps));
 return 0;
}
const ALL_MUSCULATION_ACHIEVEMENTS=[...ACHIEVEMENTS,...CHALLENGE_ACHIEVEMENTS];
function AchievementList({p,summary}:{p:UiPalette;summary:Summary}){
  const unlocked=new Map(summary.unlocks.map(u=>[u.id,u]));
  const sorted=[...ALL_MUSCULATION_ACHIEVEMENTS].sort((a,b)=>Number(!!unlocked.get(b.id))-Number(!!unlocked.get(a.id)));
  return <View>{sorted.map(a=>{
    const win=unlocked.get(a.id);
    return <Card p={p} key={a.id}><View style={{flexDirection:'row',alignItems:'center',gap:12}}>
      <AchievementArt tier={a.tier} locked={!win} size={66}/>
      <View style={{flex:1}}>
        <Text style={{color:p.text,fontSize:16,fontWeight:'800'}}>{a.title} {win?'✓':'🔒'}</Text>
        <Text style={{color:p.muted,fontSize:13,marginTop:4}}>{a.description}</Text>
        <Text style={{color:p.accent,fontWeight:'700',marginTop:5}}>{fmt(musculationAchievementValue(a,summary))} / {fmt(a.target)} {a.metric==='kg'||a.metric==='maxKg'?'kg':a.metric==='minutes'?'min':''} · +{fmt(a.rewardXp)} XP domaine</Text>
        {win?<Text style={{color:p.muted,fontSize:12}}>Obtenu le {dateLabel(win.at.slice(0,10))}</Text>:null}
      </View>
    </View></Card>;
  })}</View>;
}
const SKILL_GROUPS:readonly {name:string;skills:Skill[]}[]=[
  {name:'Haut du corps',skills:['pectoraux','epaules','dorsaux','trapezes','biceps','triceps','avant_bras']},
  {name:'Tronc',skills:['abdominaux','obliques','lombaires']},
  {name:'Bas du corps',skills:['quadriceps','ischio_jambiers','fessiers','adducteurs','mollets']},
  {name:'Cardio',skills:['cardio']}
];
function DomainSkills({p,summary}:{p:UiPalette;summary:Summary}){
  const [mode,setMode]=useState<'list'|'pie'>('list');
  const [showTotalXp,setShowTotalXp]=useState(false);
  const skillGroups=showTotalXp?[{
    name:'',skills:SKILL_GROUPS.flatMap(group=>group.skills)
      .sort((a,b)=>(summary.skills[b]??0)-(summary.skills[a]??0)),
  }]:SKILL_GROUPS;
  const maxSkillXp=Math.max(0,...skills.map(skill=>summary.skills[skill]??0));
  const pieTotal=skills.reduce((n,m)=>n+(summary.skills[m]??0),0);
  const pie=Object.fromEntries(skills.map(m=>[m,pieTotal?100*(summary.skills[m]??0)/pieTotal:0]));
  return <View>
    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:10,flexWrap:'wrap'}}>
      <Text style={{color:p.text,fontSize:19,fontWeight:'900'}}>Compétences</Text>
      <View style={{flexDirection:'row'}}><Action p={p} small label="Liste" accent={mode==='list'} onPress={()=>setMode('list')}/><Action p={p} small label="Camembert" accent={mode==='pie'} onPress={()=>setMode('pie')}/></View>
    </View>
    {mode==='list'?<SkillXpSwitch p={p} total={showTotalXp} onChange={setShowTotalXp}/>:null}
    {mode==='list'?skillGroups.map(group=><Card key={group.name||'top'} p={p}>
      {group.name?<Text style={{color:p.accent,fontWeight:'900',fontSize:16,marginBottom:12}}>{group.name}</Text>:null}
      {group.skills.map(skill=>{
        const value=summary.skills[skill]??0,level=progressFromTotalXp(value);
        return <View key={skill} style={{marginBottom:10}}>
          <View style={{flexDirection:'row',justifyContent:'space-between'}}>
            <Text style={{color:p.text,fontWeight:'700',fontSize:13}}>{titleCase(skill)}</Text>
            <Text style={{color:p.accent,fontWeight:'800',fontSize:12}}>Niv. {level.level}</Text>
          </View>
          {showTotalXp?<SkillTotalXpBar xp={value} maxXp={maxSkillXp} p={p}/>:<Progress xp={value} p={p} compact/>}
        </View>;
      })}
    </Card>):<Card p={p}>
      <View style={{alignItems:'center',padding:12}}><MusclePie parts={pie} size={224} ink={p.text} background={p.card}/></View>
      <Text style={{color:p.muted,textAlign:'center',fontSize:12,marginBottom:10}}>Répartition des XP cumulées par compétence</Text>
      {skills.filter(s=>(summary.skills[s]??0)>0).map((skill,index)=><View key={skill} style={{flexDirection:'row',alignItems:'center',marginBottom:8,gap:8}}>
        <View style={{width:11,height:11,backgroundColor:artColor(index),borderRadius:3}}/>
        <Text style={{color:p.text,flex:1}}>{titleCase(skill)}</Text><Text style={{color:p.muted}}>{fmt(summary.skills[skill]??0)} XP</Text>
      </View>)}
      {pieTotal===0?<Text style={{color:p.muted,textAlign:'center'}}>Pas encore de données.</Text>:null}
    </Card>}
  </View>;
}
function Celebration({title,details,p,onClose}:{title:string;details:string[];p:UiPalette;onClose:()=>void}){
  const scale=React.useRef(new Animated.Value(0.7)).current;
  useEffect(()=>{Animated.spring(scale,{toValue:1,friction:5,tension:55,useNativeDriver:true}).start()},[scale]);
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <View style={{flex:1,justifyContent:'center',backgroundColor:'#000C',padding:22}}>
      <Animated.View style={{backgroundColor:p.card,borderColor:p.accent,borderWidth:2,borderRadius:24,padding:24,alignItems:'center',transform:[{scale}]}}>
        <Text style={{color:p.accent,fontSize:46,marginBottom:4}}>✦</Text>
        <Text style={{color:p.text,fontSize:25,fontWeight:'900',textAlign:'center'}}>{title}</Text>
        {details.map((d,i)=><Text key={i} style={{color:p.muted,fontSize:15,marginTop:11,textAlign:'center'}}>{d}</Text>)}
        <View style={{marginTop:22}}><Action p={p} accent label="Continuer" onPress={onClose}/></View>
      </Animated.View>
    </View>
  </Modal>;
}
function SessionChart({sessions,p}:{sessions:DaySession[];p:UiPalette}){
  const values=[...sessions.slice(0,7)].reverse();
  const max=Math.max(1,...values.map(v=>v.xp));
  return <Card p={p}>
    <Text style={{color:p.text,fontWeight:'900',fontSize:17,marginBottom:5}}>XP par séance</Text>
    <Text style={{color:p.muted,fontSize:12,marginBottom:12}}>Les 7 derniers jours d’activité</Text>
    {values.length?<View style={{flexDirection:'row',alignItems:'flex-end',height:148,gap:6}}>
      {values.map(day=><View key={day.day} style={{flex:1,justifyContent:'flex-end',alignItems:'center',height:'100%'}}>
        <Text style={{color:p.muted,fontSize:10}}>{fmt(day.xp)}</Text>
        <View style={{height:Math.max(4,99*day.xp/max),width:'85%',backgroundColor:values.indexOf(day)%2?p.secondary:p.accent,borderTopLeftRadius:6,borderTopRightRadius:6,marginTop:5}}/>
        <Text style={{color:p.muted,fontSize:10,marginTop:6}}>{day.day.slice(8,10)}/{day.day.slice(5,7)}</Text>
      </View>)}
    </View>:<Text style={{color:p.muted}}>Aucune séance enregistrée.</Text>}
  </Card>;
}
function ActivityDashboard({p,summary,onSession}:{p:UiPalette;summary:Summary;onSession:(session:DaySession)=>void}){
  const [tab,setTab]=useState<'sessions'|'records'>('sessions'),[filter,setFilter]=useState<Exercise|null>(null),[reps,setReps]=useState<number|null>(null),[picker,setPicker]=useState(false);
  const sessions=groupSessions(summary);
  const records=summary.records.filter(r=>(!filter||r.exerciseId===filter.id)&&(reps===null||r.reps===reps)).sort((a,b)=>a.exerciseId.localeCompare(b.exerciseId)||a.reps-b.reps);
  const timedRecords=summary.timedRecords.filter(r=>!filter||r.exerciseId===filter.id).sort((a,b)=>a.exerciseId.localeCompare(b.exerciseId));
  const repOptions=[...new Set(summary.records.filter(r=>!filter||r.exerciseId===filter.id).map(r=>r.reps))].sort((a,b)=>a-b);
  return <View>
    <View style={{flexDirection:'row',marginBottom:18}}><Action p={p} label="Mes séances" accent={tab==='sessions'} onPress={()=>setTab('sessions')}/><Action p={p} label="Mes perfs" accent={tab==='records'} onPress={()=>setTab('records')}/></View>
    {tab==='sessions'?<><SessionChart sessions={sessions} p={p}/>{sessions.length?sessions.map(session=><LinkCard key={session.day} p={p} name={dateLabel(session.day)}
      sub={`${session.entries.length} saisie(s) · ${session.exercises} exercices · ${fmt(session.xp)} XP`}
      onPress={()=>onSession(session)} mark={<Text style={{fontSize:29,color:p.accent}}>▤</Text>}/>):<Text style={{color:p.muted}}>Aucune séance enregistrée.</Text>}</>:<View>
      <View style={{flexDirection:'row',flexWrap:'wrap',marginBottom:10}}>
        <Action p={p} label={filter?filter.name:'Tous les exercices'} onPress={()=>setPicker(v=>!v)}/>
        {filter?<Action p={p} label="× Effacer" small onPress={()=>{setFilter(null);setReps(null)}}/>:null}
      </View>
      {picker?<Card p={p}><ExercisePicker p={p} onChoose={ex=>{setFilter(ex);setReps(null);setPicker(false)}}/></Card>:null}
      <Text style={{color:p.muted,fontWeight:'700'}}>Nombre de répétitions</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingVertical:6}}>
        <Action p={p} small label="Toutes" accent={reps===null} onPress={()=>setReps(null)}/>
        {repOptions.map(n=><Action key={n} p={p} small label={String(n)} accent={reps===n} onPress={()=>setReps(n)}/>)}
      </ScrollView>
      {records.length?records.map(r=><Card p={p} key={`${r.exerciseId}-${r.reps}`}>
        <Text style={{color:p.text,fontSize:16,fontWeight:'800'}}>{getExercise(r.exerciseId)?.name??r.exerciseId}</Text>
        <Text style={{color:p.accent,marginTop:6,fontSize:20,fontWeight:'800'}}>{fmt(r.weightKg)} kg × {r.reps} reps</Text>
        <Text style={{color:p.muted,marginTop:4}}>Record du {dateLabel(r.date)}</Text>
      </Card>):null}
      {reps===null?timedRecords.map(r=><Card p={p} key={`timed-${r.exerciseId}`}>
        <Text style={{color:p.text,fontSize:16,fontWeight:'800'}}>{getExercise(r.exerciseId)?.name??r.exerciseId}</Text>
        <Text style={{color:p.accent,marginTop:6,fontSize:20,fontWeight:'800'}}>{fmt(r.seconds/60)} minutes</Text>
        <Text style={{color:p.muted,marginTop:4}}>Record du {dateLabel(r.date)}{r.intensity?' · '+({low:'basse',medium:'moyenne',high:'haute'}[r.intensity]):''}</Text>
      </Card>):null}
      {!records.length&&(!timedRecords.length||reps!==null)?<Text style={{color:p.muted}}>Aucune performance pour ces filtres.</Text>:null}
    </View>}
  </View>;
}

export default function App(){
  const [challenges,setChallenges]=useState(EMPTY_CHALLENGES);
  const timer=useRestTimer();
  const [timerOffscreen,setTimerOffscreen]=useState(false);
  const timerBottom=React.useRef(0);
  const entryScrollOffset=React.useRef(0);
  const entryScroll=React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [screen,setScreen]=useState<Screen>('home'),[profile,setProfile]=useState<StoredProfile>(blank),[entries,setEntries]=useState<ActivityEntry[]>([]);
  const [challengeContext,setChallengeContext]=useState(EMPTY_CHALLENGE_CONTEXT);
  const [profileSection,setProfileSection]=useState<keyof typeof PROFILE_SECTIONS|null>(null);
  const [fatDraft,setFatDraft]=useState('');
  const [ready,setReady]=useState(false),[error,setError]=useState<string|null>(null),[info,setInfo]=useState(false);
  const [exerciseInfo,setExerciseInfo]=useState<Exercise|null>(null),[sessionInfo,setSessionInfo]=useState<DaySession|null>(null);
  const [nameDraft,setNameDraft]=useState(''),[weightDraft,setWeightDraft]=useState('70');
  const [challengeReminders,setChallengeReminders]=useState(CHALLENGE_REMINDER_DEFAULTS);
  const [reminder,setReminder]=useState<ReminderSettings>(DEFAULT_REMINDER);
  const [celebrations,setCelebrations]=useState<{key:string;title:string;details:string[]}[]>([]);
  const [editingEntry,setEditingEntry]=useState<ActivityEntry|null>(null);
  const [editingItemId,setEditingItemId]=useState<string|null>(null);
  const [templates,setTemplates]=useState<EntryTemplate[]>([]);
  const [templateEditor,setTemplateEditor]=useState<EntryTemplate|null>(null);
  const [templatePicker,setTemplatePicker]=useState(false);
  const entryDraftKey=editingEntry?`musculation-edit-${editingEntry.id}-${editingItemId}`:ENTRY_DRAFT_KEY;
  const [entretienEntries,setEntretienEntries]=useState<EntretienEntry[]>([]),[entretienFavorites,setEntretienFavorites]=useState<string[]>([]);
  const [entretienSelected,setEntretienSelected]=useState<EntretienTask|null>(null),[entretienEditing,setEntretienEditing]=useState<EntretienEntry|null>(null);
  const p=paletteFor(profile.theme,profile.colorMode);
  const updates=useAppUpdates(ready);
  const summary=useMemo(()=>calculateSummary(entries,challenges.bonuses),[entries,challenges.bonuses]);
  const progress=progressFromTotalXp(summary.domainXp);
  const entretienSummary=useMemo(()=>calculateEntretien(entretienEntries),[entretienEntries]);
  const entretienWidgetProgress=entretienProgress(entretienSummary.domainXp);
  const globalProgress=globalProgressFromDomains([summary.domainXp,entretienSummary.domainXp]);
  const recents=useMemo(()=>[...new Set(entries.slice().reverse().flatMap(e=>e.items.map(i=>i.exerciseId)))].slice(0,6),[entries]);
  useEffect(()=>{
    try{
      ensureActivitySchema();
      timer.restore();
      const loaded=loadProfile();
      setProfile(loaded);setNameDraft(loaded.name);setWeightDraft(String(loaded.weightKg));
      const savedEntries=listEntries();setEntries(savedEntries);
      setTemplates(listEntryTemplates());
      const savedChallenges=loadChallenges();
      const storedContext=loadDraft<ChallengeContext>('challenge-context');
      const context=storedContext??EMPTY_CHALLENGE_CONTEXT;
      setChallengeContext(context);
      const currentChallenges=advanceChallenges(savedChallenges,savedEntries,loaded.weightKg,Date.now(),undefined,context);
      if(currentChallenges!==savedChallenges)saveChallenges(currentChallenges);
      setChallenges(currentChallenges);
      const editTarget=loadDraft<{entryId:string;itemId:string}>('musculation-active-edit');
      if(editTarget){
        clearDraft(`musculation-edit-${editTarget.entryId}-${editTarget.itemId}`);
        clearDraft('musculation-active-edit');
      }
      setChallengeReminders({
        daily:loadDraft<ReminderSettings>(challengeReminderKey('daily'))??CHALLENGE_REMINDER_DEFAULTS.daily,
        weekly:loadDraft<ReminderSettings>(challengeReminderKey('weekly'))??CHALLENGE_REMINDER_DEFAULTS.weekly,
      });
      setReminder(loadReminder());ensureEntretienSchema();setEntretienEntries(listEntretienEntries());setEntretienFavorites(listEntretienFavorites());setReady(true);
    }catch(e){console.error('CorXP startup',e);setError(String(e));}
  },[]);
  useEffect(()=>{
    if(!ready)return;
    let active=true;
    // L'application prépare les images ; le widget reçoit seulement des URI.
    const palette={
      bgColor:p.bg,cardColor:p.raised,accentColor:p.accent,
      textColor:p.text,mutedColor:p.muted
    };
    void Promise.all([
      prepareDomainWidgetImages().catch(error=>{
        console.warn('CorXP widget domaine',error);
        return {accentIconUri:'',inkIconUri:''};
      }),
      prepareEntretienWidgetImages().catch(error=>{
        console.warn('CorXP widget entretien',error);
        return {accentIconUri:'',inkIconUri:'',shadeIconUri:''};
      }),
      prepareGlobalWidgetImage().catch(error=>{
        console.warn('CorXP widget global',error);
        return {crystalIconUri:''};
      })
    ]).then(([domainImages,entretienImages,globalImages])=>{
      if(!active)return;
      // Chaque widget conserve son propre snapshot et ses propres XP.
      ProgressWidget.updateSnapshot({
        level:progress.level,totalXp:summary.domainXp,earnedInLevel:progress.earnedInLevel,
        requiredForNext:progress.requiredForNext,...palette,...domainImages
      });
      EntretienProgressWidget.updateSnapshot({
        level:entretienWidgetProgress.level,totalXp:entretienSummary.domainXp,
        earnedInLevel:entretienWidgetProgress.earnedInLevel,
        requiredForNext:entretienWidgetProgress.requiredForNext,
        cardColor:palette.cardColor,accentColor:palette.accentColor,
        textColor:palette.textColor,mutedColor:palette.mutedColor,...entretienImages
      });
      GlobalProgressWidget.updateSnapshot({
        level:globalProgress.level,totalXp:globalProgress.totalXp,
        earnedInLevel:globalProgress.earnedInLevel,
        requiredForNext:globalProgress.requiredForNext,...palette,...globalImages
      });
    }).catch(error=>console.warn('CorXP widget snapshot',error));
    return ()=>{active=false};
  },[summary.domainXp,progress.level,progress.earnedInLevel,progress.requiredForNext,entretienSummary.domainXp,entretienWidgetProgress.level,entretienWidgetProgress.earnedInLevel,entretienWidgetProgress.requiredForNext,ready,profile.theme,profile.colorMode]);
  useEffect(()=>{
    if(!ready)return;
    const refreshTimer=()=>void syncRestTimerOverlay(loadDraft<number>('rest-timer-deadline'));
    const openTimerEntry=(url:string|null|undefined)=>{
      if(url==='corxp://rest-timer'){
        setInfo(false);setExerciseInfo(null);setSessionInfo(null);setScreen('entry');
        entryScroll.current?.scrollTo({y:0,animated:false});
      }
    };
    let mounted=true;
    void Linking.getInitialURL().then(url=>{if(mounted)openTimerEntry(url);})
      .catch(error=>console.warn('CorXP lien chrono',error));
    const links=Linking.addEventListener('url',event=>openTimerEntry(event.url));
    const activity=AppState.addEventListener('change',state=>{if(state==='active')refreshTimer();});
    refreshTimer();
    return ()=>{mounted=false;links.remove();activity.remove();};
  },[ready]);
  useEffect(()=>{
    if(!ready)return;
    const refresh=()=>{
      const next=advanceChallenges(challenges,entries,profile.weightKg,Date.now(),undefined,challengeContext);
      if(next===challenges)return;
      try{saveChallenges(next);setChallenges(next);}
      catch(e){console.warn('CorXP défis',e);}
    };
    const nextExpiry=Math.min(...Object.values(challenges.active).map(window=>window.endsAt));
    const timer=setTimeout(refresh,Math.max(0,nextExpiry-Date.now()));
    const subscription=AppState.addEventListener('change',state=>{if(state==='active')refresh();});
    return ()=>{clearTimeout(timer);subscription.remove();};
  },[ready,challenges,entries,profile.weightKg,challengeContext]);
  // Android actualise l'icône du lanceur quand l'app retourne en arrière-plan.
  // Cela évite qu'Android ferme brutalement l'activité pendant une saisie.
  useEffect(()=>{
    if(!ready || !supportsAlternateIcons())return;
    const selected=profile.theme==='dark'?null:profile.theme;
    if(getAppIconState().selected===selected)return;
    void setAppIcon(selected,{deferUntilBackground:true}).catch(e=>console.warn('CorXP icône',e));
  },[ready,profile.theme]);
  const updateProfile=(next:StoredProfile)=>{
    try{
      ensureActivitySchema();
      saveProfile(next);
      setProfile(next);
    }catch(e){console.error('CorXP profile save',e);Alert.alert('Impossible d’enregistrer le profil',String(e));}
  };
  useEffect(()=>{
    if(screen!=='entry'){
      entryScrollOffset.current=0;
      setTimerOffscreen(false);
    }
  },[screen]);
  const go=(next:Screen)=>{
    if(screen==='entry'&&next!=='entry'&&editingEntry){
      clearDraft(entryDraftKey);
      clearDraft('musculation-active-edit');
      setEditingEntry(null);
      setEditingItemId(null);
    }
    setScreen(next);
  };
  useEffect(()=>{
    if(screen!=='entry'||!editingEntry)return;
    const subscription=BackHandler.addEventListener('hardwareBackPress',()=>{
      go('dashboard');
      return true;
    });
    return ()=>subscription.remove();
  },[screen,editingEntry,entryDraftKey]);
  const toggleEntretien=(id:string)=>{try{toggleEntretienFavorite(id);setEntretienFavorites(listEntretienFavorites());}catch(e){Alert.alert('Favoris',String(e));}};
  const removeEntretien=(id:string)=>{try{deleteEntretienEntry(id);setEntretienEntries(listEntretienEntries());}catch(e){Alert.alert('Suppression impossible',String(e));}};
  const openEntretienEntry=(task?:EntretienTask,editing?:EntretienEntry)=>{setEntretienSelected(task??null);setEntretienEditing(editing??null);go('entretien-entry');};
  const saveEntretien=(entry:EntretienEntry)=>{
    try{
      const before=calculateEntretien(entretienEntries);
      const nextEntries=entretienEditing
        ?entretienEntries.map(previous=>previous.id===entry.id?entry:previous)
        :[...entretienEntries,entry];
      const after=calculateEntretien(nextEntries);
      if(entretienEditing)updateEntretienEntry(entry);
      else saveEntretienEntry(entry);
      setEntretienEntries(listEntretienEntries());
      // Même file de célébrations que Musculation : une popup par niveau et par succès.
      const newCelebrations:{key:string;title:string;details:string[]}[]=[];
      const previousDomainLevel=entretienProgress(before.domainXp).level;
      const nextDomainLevel=entretienProgress(after.domainXp).level;
      for(let level=previousDomainLevel+1;level<=nextDomainLevel;level++){
        newCelebrations.push({key:`entretien-domain-${level}`,title:'Niveau Entretien atteint !',
          details:[`Niveau ${level}`,`XP cumulées : ${fmt(after.domainXp)}`]});
      }
      for(const skill of ENTRETIEN_SKILLS){
        const previousLevel=entretienProgress(before.skills[skill]).level;
        const nextLevel=entretienProgress(after.skills[skill]).level;
        for(let level=previousLevel+1;level<=nextLevel;level++){
          newCelebrations.push({key:`entretien-skill-${skill}-${level}`,title:'Compétence améliorée !',
            details:[`${ENTRETIEN_LABELS[skill]} · niveau ${level}`]});
        }
      }
      const unlockedBefore=new Set(before.unlocks.map(u=>u.id));
      for(const unlock of after.unlocks.filter(u=>!unlockedBefore.has(u.id))){
        const achievement=ENTRETIEN_ACHIEVEMENTS.find(a=>a.id===unlock.id);
        if(achievement)newCelebrations.push({key:`entretien-achievement-${unlock.id}`,title:'Succès débloqué !',
          details:[achievement.title,ENTRETIEN_LABELS[achievement.skill],achievement.description,`+${fmt(achievement.rewardXp)} XP domaine`]});
      }
      if(newCelebrations.length)setCelebrations(queue=>[...queue,...newCelebrations]);
      if(entretienEditing){setEntretienEditing(null);go('entretien-history');}
    }catch(e){Alert.alert('Enregistrement impossible',String(e));}
  };
  const updateChallengeReminder=async(kind:ChallengeReminder,next:ReminderSettings)=>{
    await scheduleChallengeReminder(kind,next);
    saveDraft(challengeReminderKey(kind),next);
    setChallengeReminders(current=>({...current,[kind]:next}));
    Alert.alert('Rappel de défi enregistré',next.enabled?'Notification programmée.':'Notification désactivée.');
  };
  const updateReminder=async(next:ReminderSettings)=>{
    await scheduleMotivation(next,progress.level);
    saveReminder(next);
    setReminder(next);
    Alert.alert('Rappels enregistrés',next.enabled?'Notifications programmées pour les jours sélectionnés.':'Notifications désactivées.');
  };
  const musculationCelebrations=(updated:Summary)=>{
    const items:{key:string;title:string;details:string[]}[]=[];
    const beforeDomain=progressFromTotalXp(summary.domainXp).level;
    const afterDomain=progressFromTotalXp(updated.domainXp).level;
    for(let level=beforeDomain+1;level<=afterDomain;level++){
      items.push({key:`domain-${level}`,title:'Niveau Musculation atteint !',details:[`Niveau ${level}`,`XP cumulées : ${fmt(updated.domainXp)}`]});
    }
    for(const skill of skills){
      const previous=progressFromTotalXp(summary.skills[skill]??0).level;
      const current=progressFromTotalXp(updated.skills[skill]??0).level;
      for(let level=previous+1;level<=current;level++){
        items.push({key:`skill-${skill}-${level}`,title:'Compétence améliorée !',details:[`${titleCase(skill)} · niveau ${level}`]});
      }
    }
    const unlockedBefore=new Set(summary.unlocks.map(u=>u.id));
    for(const unlocked of updated.unlocks.filter(u=>!unlockedBefore.has(u.id))){
      const achievement=ALL_MUSCULATION_ACHIEVEMENTS.find(a=>a.id===unlocked.id);
      if(achievement)items.push({key:`achievement-${unlocked.id}`,title:'Succès débloqué !',
        details:[achievement.title,achievement.description,`+${fmt(achievement.rewardXp)} XP domaine`]});
    }
    if(items.length)setCelebrations(old=>[...old,...items]);
    if(reminder.enabled)void scheduleMotivation(reminder,afterDomain).catch(e=>console.warn('CorXP rappel',e));
  };
  const changeChallengeSettings=(settings:ChallengeSettings)=>{
    const context={...challengeContext,settings};
    saveDraft('challenge-context',context);
    setChallengeContext(context);
    const next=advanceChallenges(challenges,entries,profile.weightKg,Date.now(),undefined,context);
    if(next!==challenges){saveChallenges(next);setChallenges(next);}
  };
  const recordMeasurement=(weightKg:number)=>{
    const fat=fatDraft.trim()?Number(fatDraft.replace(',','.')):undefined;
    if(fat!==undefined&&(!Number.isFinite(fat)||fat<=0||fat>=100)){Alert.alert('Pourcentage invalide');return;}
    const item:BodyMeasurement={at:Date.now(),weightKg,fat};
    const context={...challengeContext,measurements:[item,...challengeContext.measurements]};
    try{
      const updatedProfile={...profile,weightKg};
      saveProfile(updatedProfile);
      saveDraft('challenge-context',context);
      setProfile(updatedProfile);
      setChallengeContext(context);
      setFatDraft('');
      setProfileSection(null);
      const next=advanceChallenges(challenges,entries,weightKg,Date.now(),undefined,context);
      if(next!==challenges){
        saveChallenges(next);
        setChallenges(next);
        musculationCelebrations(calculateSummary(entries,next.bonuses));
      }
    }catch(error){Alert.alert('Mesure non enregistrée',String(error));}
  };
  const confirmChallenge=(window:ChallengeWindow)=>{
    try{
      const current=loadChallenges();
      const next=advanceChallenges(current,entries,profile.weightKg,Date.now(),window,challengeContext);
      if(next===current)return;
      const updated=calculateSummary(entries,next.bonuses);
      saveChallenges(next);
      setChallenges(next);
      musculationCelebrations(updated);
    }catch(e){Alert.alert('Validation impossible',String(e));}
  };
  const saveEntry=(submitted:ActivityEntry)=>{
    const templateId=editingEntry?undefined:loadDraft<string>(ENTRY_TEMPLATE_SOURCE_KEY)??undefined;
    const entry=editingEntry&&editingItemId?replaceExercise(editingEntry,editingItemId,submitted.items):{...submitted,templateId};
    const next=editingEntry?entries.map(e=>e.id===entry.id?entry:e):[...entries,entry];
    const nextChallenges=advanceChallenges(challenges,next,profile.weightKg,Date.now(),undefined,challengeContext);
    const updated=calculateSummary(next,nextChallenges.bonuses);
    const challengeUpdate=nextChallenges===challenges?undefined:nextChallenges;
    if(editingEntry)updateEntry(entry,challengeUpdate);
    else{
      storeEntry(entry,challengeUpdate,true);
      setTemplates(listEntryTemplates());
    }
    setChallenges(nextChallenges);
    setEntries(next);
    go(editingEntry?'dashboard':'domain');
    musculationCelebrations(updated);
  };
  const openTemplates=(fromEntry:boolean)=>{
    setTemplatePicker(fromEntry);
    go('templates');
  };
  const closeTemplateEditor=()=>{
    clearDraft(TEMPLATE_EDITOR_KEY);
    setTemplateEditor(null);
    go('templates');
  };
  const editTemplate=(template?:EntryTemplate)=>{
    clearDraft(TEMPLATE_EDITOR_KEY);
    setTemplateEditor(template??{id:newId(),name:'',items:[]});
    go('template-editor');
  };
  const useTemplate=(template:EntryTemplate)=>{
    const start=()=>{
      try{
        prepareEntryDraft(template.items,template.id);
        setEditingEntry(null);setEditingItemId(null);
        go('entry');
      }catch(e){Alert.alert('Chargement impossible',String(e));}
    };
    if(loadDraft<unknown[]>(ENTRY_DRAFT_KEY)?.length||editingEntry)Alert.alert('Remplacer la saisie en cours ?',
      'Le chargement remplacera les modifications non enregistrées.',[
        {text:'Conserver',style:'cancel'},{text:'Charger',style:'destructive',onPress:start},
      ]);
    else start();
  };
  const beginEdit=(entry:ActivityEntry,itemId:string)=>{
    saveDraft('musculation-active-edit',{entryId:entry.id,itemId});
    setSessionInfo(null);setEditingEntry(entry);setEditingItemId(itemId);go('entry');
  };
  const repeatSession=(session:DaySession)=>{
    const start=()=>{
      prepareEntryDraft(session.entries.flatMap(entry=>entry.items));
      setEditingEntry(null);setEditingItemId(null);setSessionInfo(null);go('entry');
    };
    if(loadDraft<unknown[]>(ENTRY_DRAFT_KEY)?.length)Alert.alert('Remplacer la saisie en cours ?',
      'La séance choisie remplacera les exercices non enregistrés.',[
        {text:'Conserver',style:'cancel'},{text:'Remplacer',style:'destructive',onPress:start}]);
    else start();
  };
  const cancelEntry=()=>{
    if(!editingEntry){
      clearDraft(ENTRY_TEMPLATE_SOURCE_KEY);
      clearDraft(ENTRY_DRAFT_KEY);
    }
    go(editingEntry?'dashboard':'domain');
  };
  const removeExercise=(entry:ActivityEntry,itemId:string)=>{
    Alert.alert('Supprimer cet exercice ?', 'Ses séries et XP seront retirées de la séance.',[
      {text:'Conserver',style:'cancel'},
      {text:'Supprimer',style:'destructive',onPress:()=>{
        try{
          const changed={...entry,items:entry.items.filter(item=>item.id!==itemId)};
          const next=changed.items.length?entries.map(e=>e.id===entry.id?changed:e):entries.filter(e=>e.id!==entry.id);
          calculateSummary(next,challenges.bonuses);
          if(changed.items.length)updateEntry(changed);else deleteEntry(entry.id);
          clearDraft(`musculation-edit-${entry.id}-${itemId}`);
          setEntries(next);
          if(editingEntry?.id===entry.id&&editingItemId===itemId){
            setEditingEntry(null);setEditingItemId(null);clearDraft('musculation-active-edit');
          }else if(editingEntry?.id===entry.id)setEditingEntry(changed);
          setSessionInfo(groupSessions(calculateSummary(next,challenges.bonuses)).find(day=>day.day===entry.localDay)??null);
          if(reminder.enabled)void scheduleMotivation(reminder,progressFromTotalXp(calculateSummary(next,challenges.bonuses).domainXp).level)
            .catch(e=>console.warn('CorXP rappel',e));
        }catch(e){Alert.alert('Suppression impossible',String(e))}
      }}
    ]);
  };
  const closeModal=()=>{setInfo(false);setExerciseInfo(null);setSessionInfo(null)};
  if(error)return <SafeAreaView style={{flex:1,backgroundColor:p.bg,padding:28}}><Text style={{color:p.text,fontSize:22}}>Erreur de démarrage CorXP</Text><Text style={{color:p.muted}}>{error}</Text></SafeAreaView>;
  const latestFat=challengeContext.measurements.find(item=>item.fat!==undefined)?.fat;
  const profileRows=[
    ['identity',profile.name||'Sans nom'],['avatar',''],
    ['theme',PROFILE_THEMES.find(([id])=>id===profile.theme)?.[1]??''],
    ['preferences',GOALS[challengeContext.settings.goal]],['notifications',''],['updates',Constants.expoConfig?.version??''],
  ] as const;
  return <SafeAreaView style={{flex:1,backgroundColor:p.bg}}>
    <StatusBar hidden />
    <NavigationBar hidden />
    <View style={{paddingHorizontal:20,paddingTop:12,paddingBottom:10,flexDirection:'row',justifyContent:'space-between',alignItems:'center',borderBottomWidth:1,borderColor:p.line}}>
      <Pressable accessibilityLabel="Accueil" onPress={()=>go('home')}><Text style={{color:p.text,fontWeight:'900',fontSize:24}}>Cor<Text style={{color:p.accent}}>XP</Text></Text></Pressable>
      {screen!=='entry'&&loadDraft<unknown[]>(ENTRY_DRAFT_KEY)?.length?<Action p={p} small label="Reprendre saisie" onPress={()=>go('entry')}/>:null}
      <Pressable accessibilityLabel="Profil" onPress={()=>go('profile')} style={{backgroundColor:p.secondary,width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center',overflow:'hidden'}}><AvatarArt id={profile.avatar} size={44}/></Pressable>
    </View>
    <ScrollView key={screen==='entry'?'entry':'pages'} ref={screen==='entry'?entryScroll:undefined} style={{flex:1}}
      scrollEventThrottle={16} onScroll={screen==='entry'?event=>{
        entryScrollOffset.current=event.nativeEvent.contentOffset.y;
        setTimerOffscreen(timerBottom.current>0&&entryScrollOffset.current>=timerBottom.current);
      }:undefined} keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal:18,paddingTop:18,paddingBottom:125}}>
      {screen!=='home'?<View style={{flexDirection:'row',alignItems:'center',gap:8,marginBottom:16}}>
        <Action p={p} small label="← Retour" onPress={()=>{
          if(screen==='entry')go(editingEntry?'dashboard':'domain');
          else if(screen==='templates')go(templatePicker?'entry':'domain');
          else if(screen==='template-editor')Alert.alert('Quitter la saisie type ?', 'Les modifications non enregistrées seront perdues.',[
            {text:'Continuer',style:'cancel'},{text:'Quitter',style:'destructive',onPress:closeTemplateEditor},
          ]);
          else go(screen==='profile'||screen==='domain'||screen==='entretien'?'home':screen==='entretien-entry'||screen==='entretien-history'||screen==='entretien-catalog'||screen==='entretien-achievements'?'entretien':'domain');
        }}/>
        <Text style={{color:p.text,fontSize:23,fontWeight:'900',flex:1}} numberOfLines={1}>
          {{templates:'Saisies types','template-editor':'Éditer la saisie type',changelog:'Nouveautés',profile:'Mon profil',domain:'Musculation',entry:editingEntry?'Modifier l’exercice':'Saisie en cours',exercises:'Exercices',achievements:'Succès',dashboard:'Mon activité',entretien:'Entretien','entretien-entry':'Saisie Entretien','entretien-history':'Historique Entretien','entretien-catalog':'Activités Entretien','entretien-achievements':'Succès Entretien'}[screen]}
        </Text>
        {screen==='domain'?<Action p={p} small label="ⓘ" onPress={()=>setInfo(true)}/>:null}
      </View>:null}
      {screen==='home'?<View>
        <Heading p={p} text="Mes domaines" sub={profile.name?`Bienvenue, ${profile.name}`:undefined}/>
        <Pressable onPress={()=>go('domain')} style={({pressed})=>({backgroundColor:pressed?p.raised:p.highlight,borderColor:p.accent,borderWidth:1,borderRadius:23,padding:20,marginTop:5,overflow:'hidden',transform:[{scale:pressed?0.985:1}]})}>
          <View style={{flexDirection:'row',gap:15,alignItems:'center'}}>
            <DomainArt size={92} accent={p.accent} ink={p.text}/>
            <View style={{flex:1}}><Text style={{color:p.text,fontSize:24,fontWeight:'900'}}>Musculation</Text>
              <Text style={{color:p.accent,fontWeight:'800',fontSize:17}}>Niveau {progress.level}</Text>
              <Text style={{color:p.muted,fontSize:12}}>{fmt(summary.domainXp)} XP cumulées</Text>
            </View>
            <Text style={{color:p.accent,fontSize:25}}>›</Text>
          </View>
          <Progress xp={summary.domainXp} p={p}/>
        </Pressable>
        <Pressable onPress={()=>go('entretien')} style={({pressed})=>({backgroundColor:pressed?p.raised:p.highlight,borderColor:p.accent,borderWidth:1,borderRadius:23,padding:20,marginTop:13,overflow:'hidden'})}>
          <View style={{flexDirection:'row',gap:15,alignItems:'center'}}>
            <EntretienArt skill="domain" size={92} accent={p.accent}/>
            <View style={{flex:1}}><Text style={{color:p.text,fontSize:24,fontWeight:'900'}}>Entretien</Text>
              <Text style={{color:p.accent,fontWeight:'800',fontSize:17}}>Niveau {entretienProgress(calculateEntretien(entretienEntries).domainXp).level}</Text>
              <Text style={{color:p.muted,fontSize:12}}>{fmt(calculateEntretien(entretienEntries).domainXp)} XP cumulées</Text>
            </View><Text style={{color:p.accent,fontSize:25}}>›</Text>
          </View>
          <EntretienProgressBar xp={entretienSummary.domainXp} p={p}/>
        </Pressable>
      </View>:null}
      {screen==='changelog'?<View>
        <Heading text="Nouveautés" sub={`Version ${Constants.expoConfig?.version??'développement'}`} p={p}/>
        <Text style={{color:p.muted,marginBottom:12}}>Historique des changements de l'application, du plus récent au plus ancien.</Text>
        {(Constants.expoConfig?.extra?.changelog as {version:string;changes:string[]}[]|undefined)?.map(release=>
          <Card key={release.version} p={p}>
            <Text style={{color:p.accent,fontSize:17,fontWeight:'900',marginBottom:8}}>Version {release.version}</Text>
            {release.changes.map(change=><Text key={change} style={{color:p.text,lineHeight:21,marginBottom:6}}>• {change}</Text>)}
          </Card>
        )}
      </View>:null}
      {screen==='profile'?<View>
        <Card p={p}>
          <Text style={{color:p.text,fontWeight:'900',fontSize:17}}>Suivi corporel</Text>
          <Text style={{color:p.text,marginTop:8}}>Poids · {fmt(profile.weightKg)} kg</Text>
          <Text style={{color:p.text,marginTop:4}}>Masse grasse · {latestFat===undefined?'Non renseignée':fmt(latestFat)+' %'}</Text>
          <Action p={p} accent label="Ajouter une pesée" onPress={()=>{
            setWeightDraft(String(profile.weightKg));setFatDraft('');setProfileSection('measurement');
          }}/>
        </Card>
        {profileRows.map(([key,value])=><Pressable key={key} accessibilityRole="button"
          onPress={()=>{if(key==='identity')setNameDraft(profile.name);setProfileSection(key);}}>
          <Card p={p}><View style={{flexDirection:'row',alignItems:'center',gap:8}}>
            <Text style={{color:p.text,fontWeight:'800',flex:1}}>{PROFILE_SECTIONS[key]}</Text>
            {key==='avatar'?<AvatarArt id={profile.avatar} size={32}/>:<Text style={{color:p.muted,flexShrink:1}}>{value}</Text>}
            <Text style={{color:p.accent,fontWeight:'900'}}>›</Text>
          </View></Card>
        </Pressable>)}
        <Action p={p} label={`Nouveautés · ${Constants.expoConfig?.version??'développement'}`} onPress={()=>go('changelog')}/>
      </View>:null}
      {screen==='entretien'?<EntretienDomain p={p} entries={entretienEntries} onHistory={()=>go('entretien-history')} onAchievements={()=>go('entretien-achievements')} onCatalog={()=>go('entretien-catalog')}/>:null}
      {screen==='entretien-history'?<EntretienHistory p={p} entries={entretienEntries} onEntry={openEntretienEntry} onDelete={removeEntretien}/>:null}
      {screen==='entretien-catalog'?<EntretienCatalog p={p} favorites={entretienFavorites} onToggle={toggleEntretien}/>:null}
      {screen==='entretien-achievements'?<EntretienAchievements p={p} entries={entretienEntries}/>:null}
      {screen==='entretien-entry'?<EntretienEntryScreen key={entretienEditing?.id??'new'} p={p} entries={entretienEntries} favorites={entretienFavorites} onToggle={toggleEntretien} onCommit={saveEntretien} initialTask={entretienSelected} editing={entretienEditing}/>:null}
      {screen==='domain'?<View>
        <View style={{backgroundColor:p.highlight,borderWidth:1,borderColor:p.accent,borderRadius:17,padding:11,marginBottom:12}}>
          <View style={{flexDirection:'row',alignItems:'center',gap:10}}>
            <DomainArt size={52} accent={p.accent} ink={p.text}/>
            <View style={{flex:1}}>
              <Text style={{color:p.text,fontSize:18,fontWeight:'900'}}>Niveau {progress.level}</Text>
              <Text style={{color:p.muted,fontSize:12}}>{fmt(summary.domainXp)} XP cumulées</Text>
            </View>
          </View>
          <Progress xp={summary.domainXp} p={p} compact/>
        </View>
        <View style={{flexDirection:'row',marginBottom:14}}>
          {([
            ['Séances','dashboard','▤'],['Succès','achievements','✦'],['Exercices','exercises','◆']
          ] as const).map(([label,target,icon])=><Pressable key={target} onPress={()=>go(target)}
            style={({pressed})=>({flex:1,backgroundColor:pressed?p.raised:p.card,borderColor:pressed?p.accent:p.line,borderWidth:1,borderRadius:14,marginHorizontal:3,paddingVertical:13,alignItems:'center',transform:[{scale:pressed?0.96:1}]})}>
              <Text style={{color:p.accent,fontSize:26}}>{icon}</Text>
              <Text style={{color:p.text,fontWeight:'800',fontSize:12,marginTop:4}}>{label}</Text>
            </Pressable>)}
        </View>
        <Action p={p} label="Saisies types" onPress={()=>openTemplates(false)}/>
        <DomainSkills p={p} summary={summary}/>
      </View>:null}
      {screen==='templates'?<View>
        <Action p={p} accent label="Créer une saisie type" onPress={()=>editTemplate()}/>
        {templates.length===0?<Text style={{color:p.muted,marginTop:12}}>Aucune saisie type enregistrée.</Text>:
          templates.map(template=><Card p={p} key={template.id}>
            <Text style={{color:p.text,fontSize:18,fontWeight:'900'}}>{template.name}</Text>
            <Text style={{color:p.muted,marginVertical:5}}>
              {template.items.map(item=>getExercise(item.exerciseId)?.name??item.exerciseId).join(' · ')}
            </Text>
            <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
              <Action p={p} accent small label={templatePicker?'Charger':'Commencer la saisie'} onPress={()=>useTemplate(template)}/>
              <Action p={p} small label="Modifier" onPress={()=>editTemplate(template)}/>
            </View>
          </Card>)}
      </View>:null}
      {screen==='template-editor'&&templateEditor?<EntryScreen key={templateEditor.id}
        draftKey={TEMPLATE_EDITOR_KEY} p={p} previous={entries} favorites={profile.favorites} recents={recents}
        bodyweightKg={profile.weightKg} template={templateEditor} onCommit={saveEntry} onCancel={closeTemplateEditor}
        onSaveTemplate={template=>{
          saveEntryTemplate(template);setTemplates(listEntryTemplates());closeTemplateEditor();
        }}
        onToggleFavorite={id=>updateProfile({...profile,favorites:profile.favorites.includes(id)?profile.favorites.filter(x=>x!==id):[...profile.favorites,id]})}/>:null}
      {screen==='entry'&&ready?<View onLayout={event=>{
        const {y,height}=event.nativeEvent.layout;
        timerBottom.current=y+height;
        setTimerOffscreen(entryScrollOffset.current>=timerBottom.current);
      }} style={{marginBottom:12}}>
        <RestTimer p={p} timer={timer} inline/>
      </View>:null}
      {screen==='entry'?<EntryScreen key={entryDraftKey} draftKey={entryDraftKey} p={p} previous={entries.filter(e=>e.id!==editingEntry?.id)} favorites={profile.favorites} recents={recents}
        bodyweightKg={editingEntry?.bodyweightKg??profile.weightKg} editing={editingEntry?{...editingEntry,items:editingEntry.items.filter(item=>item.id===editingItemId)}:null} onCommit={saveEntry} onCancel={cancelEntry}
        onLoadTemplate={editingEntry?undefined:()=>openTemplates(true)}
        sourceName={editingEntry?undefined:templates.find(template=>template.id===loadDraft<string>(ENTRY_TEMPLATE_SOURCE_KEY))?.name}
        onToggleFavorite={id=>updateProfile({...profile,favorites:profile.favorites.includes(id)?profile.favorites.filter(x=>x!==id):[...profile.favorites,id]})}/>:null}
      {screen==='exercises'?<View>
        <Text style={{color:p.muted,marginBottom:12}}>{EXERCISES.length} exercices · touche une ligne pour consulter les détails, ou l’étoile pour les favoris.</Text>
        <ExercisePicker p={p} favorites={profile.favorites} recent={recents} onChoose={setExerciseInfo}
          onToggleFavorite={id=>updateProfile({...profile,favorites:profile.favorites.includes(id)?profile.favorites.filter(x=>x!==id):[...profile.favorites,id]})}/>
      </View>:null}
      {screen==='achievements'?<View><Text style={{color:p.muted,marginBottom:13}}>{summary.unlocks.length} succès débloqués sur {ALL_MUSCULATION_ACHIEVEMENTS.length} · récompenses XP domaine</Text><AchievementList p={p} summary={summary}/></View>:null}
      {screen==='dashboard'?<View>
        <Text style={{color:p.muted,marginBottom:13}}>{entries.length} saisies · {fmt(summary.totalVolumeKg)} kg cumulés · {fmt(summary.totalCardioMinutes)} min de cardio</Text>
        <ActivityDashboard p={p} summary={summary} onSession={setSessionInfo}/>
      </View>:null}
    </ScrollView>
    <ModalFrame p={p} visible={screen==='profile'&&profileSection!==null} onClose={()=>setProfileSection(null)}>
      {profileSection?<Text style={{color:p.text,fontSize:20,fontWeight:'900',marginBottom:12}}>
        {PROFILE_SECTIONS[profileSection]}
      </Text>:null}
      {profileSection==='identity'?<>
        <TextInput accessibilityLabel="Nom" value={nameDraft} onChangeText={setNameDraft} placeholder="Votre nom"
          placeholderTextColor={p.muted} style={{color:p.text,borderColor:p.line,borderWidth:1,borderRadius:12,padding:12}}/>
        <Action p={p} accent label="Enregistrer le nom" onPress={()=>{updateProfile({...profile,name:nameDraft.trim()});setProfileSection(null);}}/>
      </>:null}
      {profileSection==='measurement'?<>
        <Text style={{color:p.text}}>Poids (kg)</Text>
        <TextInput accessibilityLabel="Poids en kilogrammes" value={weightDraft} onChangeText={setWeightDraft}
          keyboardType="decimal-pad" selectTextOnFocus style={{color:p.text,borderColor:p.line,borderWidth:1,borderRadius:12,padding:12,marginVertical:6}}/>
        <Text style={{color:p.text}}>Masse grasse (%) · facultatif</Text>
        <TextInput accessibilityLabel="Masse grasse en pourcentage" value={fatDraft} onChangeText={setFatDraft}
          keyboardType="decimal-pad" style={{color:p.text,borderColor:p.line,borderWidth:1,borderRadius:12,padding:12,marginVertical:6}}/>
        <Action p={p} accent label="Enregistrer la pesée" onPress={()=>{
          const weight=Number(weightDraft.replace(',','.'));
          if(!Number.isFinite(weight)||weight<=0){Alert.alert('Poids invalide');return;}
          recordMeasurement(weight);
        }}/>

        <MeasurementCurve p={p} label="Poids (kg)" values={challengeContext.measurements.map(item=>({at:item.at,value:item.weightKg}))}/>
        <MeasurementCurve p={p} label="Masse grasse (%)" values={challengeContext.measurements.flatMap(item=>item.fat===undefined?[]:[{at:item.at,value:item.fat}])}/>
      </>:null}
      {profileSection==='preferences'?<ChallengePreferences p={p} settings={challengeContext.settings} onChange={changeChallengeSettings}/>:null}
      {profileSection==='avatar'?<>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
          {([
            ['shark','Requin'],['sheep','Petit mouton'],['fox','Renard'],
            ['cat','Chat'],['panda','Panda'],['otter','Loutre'],['owl','Hibou'],['rabbit','Lapin'],['penguin','Manchot']
          ] as const).map(([id,label])=><Pressable key={id} onPress={()=>updateProfile({...profile,avatar:id})}
            style={({pressed})=>({width:'31%',alignItems:'center',padding:9,borderRadius:14,borderWidth:2,borderColor:profile.avatar===id?p.accent:p.line,backgroundColor:pressed?p.raised:p.card})}>
            <AvatarArt id={id} size={70}/><Text style={{color:p.text,fontSize:12,fontWeight:'700'}}>{label}</Text>
          </Pressable>)}
        </View>
      </>:null}
      {profileSection==='theme'?<>
        <Card p={p}>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
            <Text style={{color:p.text,fontWeight:'800'}}>Mode {profile.colorMode==='dark'?'sombre':'clair'}</Text>
            <Switch accessibilityLabel="Mode sombre" value={profile.colorMode==='dark'}
              onValueChange={enabled=>updateProfile({...profile,colorMode:enabled?'dark':'light'})}
              trackColor={{false:p.line,true:p.accent}} thumbColor={p.card}/>
          </View>
        </Card>
        <View style={{flexDirection:'row',flexWrap:'wrap'}}>
          {PROFILE_THEMES.map(([id,label])=><View key={id} style={{width:'50%'}}>
            <Pressable onPress={()=>updateProfile({...profile,theme:id})}
              style={({pressed})=>({margin:4,padding:6,borderRadius:14,borderWidth:2,borderColor:profile.theme===id?p.accent:p.line,backgroundColor:pressed?p.raised:p.card,alignItems:'center'})}>
              <ThemeArt theme={id} mode={profile.colorMode} size={105}/>
              <Text style={{color:p.text,marginTop:5,fontWeight:'800'}}>{label}</Text>
            </Pressable>
          </View>)}
        </View>
      </>:null}
      {profileSection==='updates'?<UpdateSettings p={p} updates={updates}/>:null}
      {profileSection==='notifications'?<>
        <ReminderSettingsPanel p={p} settings={reminder} onSave={updateReminder}
          description="Une notification locale qui rappelle ton niveau et te motive à progresser, les jours choisis."/>
        <ReminderSettingsPanel p={p} title="Défis 24 h" settings={challengeReminders.daily}
          onSave={next=>updateChallengeReminder('daily',next)}/>
        <ReminderSettingsPanel p={p} title="Défis hebdomadaires" singleDay settings={challengeReminders.weekly}
          onSave={next=>updateChallengeReminder('weekly',next)}/>
        <Action p={p} label="Autorisation du chrono flottant" onPress={()=>void openRestTimerOverlaySettings()
          .catch(error=>Alert.alert('Chrono flottant',String(error)))}/>
      </>:null}
    </ModalFrame>
    {ready&&(screen!=='entry'||timerOffscreen)?<RestTimer p={p} timer={timer} inline={false}/>:null}
    {screen==='entretien'?<Pressable onPress={()=>openEntretienEntry()} style={({pressed})=>({position:'absolute',bottom:23,right:19,backgroundColor:pressed?p.text:p.accent,paddingHorizontal:25,paddingVertical:16,borderRadius:26,elevation:5})}><Text style={{color:p.bg,fontWeight:'900',fontSize:18}}>＋ Saisie</Text></Pressable>:null}
    {screen==='domain'?<Pressable onPress={()=>go('entry')} style={({pressed})=>({position:'absolute',bottom:23,right:19,backgroundColor:pressed?p.text:p.accent,paddingHorizontal:25,paddingVertical:16,borderRadius:26,elevation:5,transform:[{scale:pressed?0.95:1}]})}>
      <Text style={{color:p.bg,fontWeight:'900',fontSize:18}}>＋ Saisie</Text>
    </Pressable>:null}
    {celebrations.length>0?<Celebration key={celebrations[0].key} title={celebrations[0].title} details={celebrations[0].details}
      p={p} onClose={()=>setCelebrations(queue=>queue.slice(1))}/>:null}
    <ModalFrame visible={info} onClose={closeModal} p={p}>
      <Heading text="Comment ça marche ?" p={p}/>
      <Text style={{color:p.text,lineHeight:24}}>Une saisie peut contenir autant d'exercices et de séries que souhaité. Plusieurs saisies réalisées le même jour forment une séance dans l’historique.\n\nPour les exercices de force, les XP Musculation valent 100 × (répétitions × charge effective) ÷ (répétitions de référence × charge de référence). Ces XP sont ensuite réparties proportionnellement entre les muscles selon leur implication, sans multiplicateur supplémentaire. La référence et sa convention de saisie sont indiquées dans les détails de chaque exercice. Les exercices cardio utilisent la durée et une intensité (50, 100 ou 150 XP/min), avec un partage Cardio/muscles. Les gains de compétences ont leur propre niveau.\n\nLes succès débloqués ajoutent une récompense d’XP au domaine uniquement. Toute la progression est recalculable à partir de l'historique.</Text>
    </ModalFrame>
    <ModalFrame visible={!!exerciseInfo} onClose={closeModal} p={p}>
      {exerciseInfo?<View>
        <Heading p={p} text={exerciseInfo.name} sub={`Muscle dominant : ${titleCase(exerciseInfo.dominant)}`}/>
        <View style={{alignItems:'center'}}><ExerciseArt size={145} id={exerciseInfo.id} label={exerciseInfo.name} kind={exerciseInfo.kind} accent={p.accent} ink={p.text}/></View>
        <Text style={{color:p.text,marginVertical:14,lineHeight:21}}>{getExerciseDescription(exerciseInfo)}</Text>
        <Text style={{color:p.text,fontWeight:'800',fontSize:17,marginTop:6}}>Répartition de l'effort</Text>
        <View style={{alignItems:'center'}}><MusclePie parts={exerciseInfo.contributions} size={206} ink={p.text} background={p.card}/></View>
        {Object.entries(exerciseInfo.contributions).map(([skill,v],i)=><View key={skill} style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
          <Text style={{color:p.text}}><Text style={{color:artColor(i)}}>● </Text>{titleCase(skill)}</Text><Text style={{color:p.accent,fontWeight:'800'}}>{v}%</Text>
        </View>)}
        <Text style={{color:p.muted,marginTop:14,fontSize:12}}>Répartition schématique de gameplay. Type de saisie : {exerciseInfo.kind==='cardio'?'durée + intensité':exerciseInfo.kind==='timed'?'durée':exerciseInfo.kind==='bodyweight'?'répétitions + lest':'répétitions + charge'}.</Text>
        <ExerciseXpDetails exercise={exerciseInfo} bodyweightKg={profile.weightKg} p={p}/>
      </View>:null}
    </ModalFrame>
    {ready&&['domain','entry','exercises','achievements','dashboard'].includes(screen)?
      <ChallengePanel p={p} context={challengeContext} dark={profile.colorMode==='dark'} state={challenges} entries={entries} weightKg={profile.weightKg} onConfirm={confirmChallenge}/>:null}
    <ModalFrame visible={!!sessionInfo} onClose={closeModal} p={p}>
      {sessionInfo?<View>
        <Heading p={p} text={`Séance du ${dateLabel(sessionInfo.day)}`}/>
        <Text style={{color:p.muted,marginBottom:10}}>{sessionInfo.entries.length} saisie(s) · {sessionInfo.exercises} exercices · {sessionInfo.sets} séries</Text>
        <Card p={p}><Text style={{color:p.accent,fontSize:22,fontWeight:'900'}}>+{fmt(sessionInfo.xp)} XP</Text><Text style={{color:p.muted}}>Pratique : {fmt(sessionInfo.practiceXp)} · succès : {fmt(sessionInfo.achievementXp)}</Text></Card>
        <Action p={p} accent label="Saisir en partant de cette séance" onPress={()=>repeatSession(sessionInfo)}/>
        {sessionInfo.entries.flatMap((entry,i)=>entry.items.map(item=>{
          const multiplier=challengeMultiplier(Date.parse(entry.createdAt),challenges.bonuses);
          return <View key={item.id}
          style={{borderBottomWidth:1,borderColor:p.line,paddingVertical:13}}>
          <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
            <View style={{flex:1}}>
              <Text style={{color:p.text,fontWeight:'800',fontSize:16}}>{getExercise(item.exerciseId)?.name??item.exerciseId}</Text>
              <Text style={{color:p.muted,fontSize:11,marginTop:3}}>Saisie {i+1} · {new Date(entry.createdAt).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}{multiplier>1?` · Bonus ${formatMultiplier(multiplier)}`:''}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={`Modifier ${getExercise(item.exerciseId)?.name}`} onPress={()=>beginEdit(entry,item.id)} style={{padding:10}}>
              <SessionIcon kind="edit" color={p.accent}/>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Supprimer ${getExercise(item.exerciseId)?.name}`} onPress={()=>removeExercise(entry,item.id)} style={{padding:10}}>
              <SessionIcon kind="delete" color="#D94A56"/>
            </Pressable>
          </View>
          {item.sets.map((set,index)=><Text key={set.id} style={{color:p.muted,marginTop:5}}>
            #{index+1} · {isTimedSet(set)?`${fmt(set.seconds/60)} min${set.intensity?' · '+({low:'basse',medium:'moyenne',high:'haute'}[set.intensity]):''}`:`${set.reps} reps × ${fmt(set.weightKg)} kg`}
          </Text>)}
        </View>
        }))}

      </View>:null}
    </ModalFrame>
  </SafeAreaView>;
}


