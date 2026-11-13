import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { initializeDatabase } from './src/data/database';
import { EXERCISES, type Exercise } from './src/domain/exercises';
import { MUSCLE_REFERENCE_KG, progressFromTotalXp, xpToNextLevel } from './src/domain/musculation';

type Screen = 'home' | 'profile' | 'domain' | 'exercises' | 'achievements' | 'stats' | 'entry';
type Theme = 'dark' | 'earth';
type Palette = { bg:string; card:string; raised:string; text:string; muted:string; accent:string; line:string };
const palettes: Record<Theme, Palette> = {
  dark: { bg:'#101322',card:'#1E2338',raised:'#30374F',text:'#F3F0FF',muted:'#B6BAD2',accent:'#B6A4FF',line:'#3B425A' },
  earth: { bg:'#F3EBDD',card:'#FFF9EF',raised:'#E8D9C6',text:'#342E27',muted:'#7D7366',accent:'#B45E43',line:'#D8C9B6' }
};
const ACHIEVEMENTS = [
  {id:'first',title:'Premier pas',requirement:'Valider sa première saisie',reward:100},
  {id:'sessions-10',title:'Assiduité de bronze',requirement:'10 jours de pratique',reward:250},
  {id:'sessions-50',title:'Assiduité d’argent',requirement:'50 jours de pratique',reward:800},
  {id:'sessions-250',title:'Assiduité d’or',requirement:'250 jours de pratique',reward:3000},
  {id:'bench-75',title:'Pectoraux de platine',requirement:'75 kg au développé couché barre',reward:500},
  {id:'bench-120',title:'Pectoraux de rubis',requirement:'120 kg au développé couché barre',reward:2000},
  {id:'bench-160',title:'Pectoraux de diamant',requirement:'160 kg au développé couché barre',reward:6000},
  {id:'squat-220',title:'Jambes de diamant',requirement:'220 kg au squat barre',reward:6000},
  {id:'volume-million',title:'Saphir du million',requirement:'1 000 000 kg de volume cumulé',reward:8000}
];
const zones: Record<string, string[]> = {
  'Haut': ['pectoraux','epaules','dorsaux','trapezes','biceps','triceps','avant_bras'],
  'Tronc': ['abdominaux','obliques','lombaires'],
  'Bas': ['quadriceps','ischio_jambiers','fessiers','adducteurs','mollets'],
  'Cardio': ['cardio']
};
const display = (s:string) => s.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
const fmt = (n:number) => Math.round(n).toLocaleString('fr-FR');

export default function App() {
  const [screen,setScreen] = useState<Screen>('home');
  const [theme,setTheme] = useState<Theme>('dark');
  const [name,setName] = useState('');
  const [weight,setWeight] = useState('70');
  const [avatar,setAvatar] = useState('◆');
  const [selected,setSelected] = useState<Exercise|null>(null);
  const [showInfo,setShowInfo] = useState(false);
  const [zone,setZone] = useState('');
  const [muscle,setMuscle] = useState('');
  const [domainXp,setDomainXp] = useState(0);
  const [skillXp,setSkillXp] = useState<Record<string,number>>({});
  const [dbReady,setDbReady] = useState(false);
  const p = palettes[theme];
  const domainProgress = useMemo(()=>progressFromTotalXp(domainXp),[domainXp]);
  useEffect(()=>{
    try {
      const db=initializeDatabase();
      db.execSync('CREATE TABLE IF NOT EXISTS profile_settings (key TEXT PRIMARY KEY NOT NULL,value TEXT NOT NULL)');
      const settings=db.getAllSync<{key:string;value:string}>('SELECT key,value FROM profile_settings');
      const find=(key:string)=>settings.find(x=>x.key===key)?.value;
      setName(find('name')??''); setWeight(find('weight')??'70');
      setAvatar(find('avatar')??'◆'); setTheme(find('theme')==='earth'?'earth':'dark');
      setDbReady(true);
    } catch(error) { console.error('CorXP profile initialization',error); }
  },[]);
  const saveProfile=(next:{ name?:string;weight?:string;avatar?:string;theme?:Theme })=>{
    if (!dbReady) return;
    const db=initializeDatabase();
    for(const [key,value] of Object.entries(next)) db.runSync('INSERT OR REPLACE INTO profile_settings(key,value) VALUES (?,?)',[key,value]);
  };
  const button=(label:string,onPress:()=>void,primary=false)=>(
    <Pressable onPress={onPress} style={{paddingHorizontal:15,paddingVertical:12,borderRadius:12,backgroundColor:primary?p.accent:p.raised,marginRight:6,marginBottom:7}}>
      <Text style={{color:primary?p.bg:p.text,fontWeight:'700'}}>{label}</Text>
    </Pressable>
  );
  const tile=(title:string,detail:string,onPress:()=>void,mark='◈')=>(
    <Pressable onPress={onPress} style={{backgroundColor:p.card,borderColor:p.line,borderWidth:1,borderRadius:18,padding:16,marginBottom:10,flexDirection:'row',gap:14,alignItems:'center'}}>
      <Text style={{color:p.accent,fontSize:31}}>{mark}</Text>
      <View style={{flex:1}}><Text style={{color:p.text,fontSize:17,fontWeight:'800'}}>{title}</Text><Text style={{color:p.muted,marginTop:4}}>{detail}</Text></View>
      <Text style={{color:p.accent,fontSize:20}}>›</Text>
    </Pressable>
  );
  const title=(text:string,subtitle?:string)=><View style={{marginBottom:17}}><Text style={{fontSize:29,fontWeight:'900',color:p.text}}>{text}</Text>{subtitle?<Text style={{color:p.muted,marginTop:5}}>{subtitle}</Text>:null}</View>;
  const go=(next:Screen)=>{setScreen(next);setZone('');setMuscle('');};
  const section=(text:string)=><Text style={{color:p.text,fontSize:18,fontWeight:'800',marginVertical:12}}>{text}</Text>;
  const progress=(xp:number)=>{
    const level=progressFromTotalXp(xp);
    return <View style={{marginTop:8}}>
      <View style={{height:8,backgroundColor:p.raised,borderRadius:9,overflow:'hidden'}}><View style={{width:`${Math.min(100,100*level.earnedInLevel/level.requiredForNext)}%`,height:'100%',backgroundColor:p.accent}}/></View>
      <Text style={{color:p.muted,fontSize:12,marginTop:6}}>{fmt(level.earnedInLevel)} / {fmt(level.requiredForNext)} XP · reste {fmt(level.requiredForNext-level.earnedInLevel)} XP</Text>
    </View>;
  const explorer=(onSelect:(ex:Exercise)=>void)=>{
    if(!zone)return <View style={{flexDirection:'row',flexWrap:'wrap'}}>{Object.keys(zones).map(z=><View key={z}>{button(z,()=>setZone(z))}</View>)}</View>;
    if(!muscle)return <View><View style={{flexDirection:'row',flexWrap:'wrap'}}>{zones[zone].map(m=><View key={m}>{button(display(m),()=>setMuscle(m))}</View>)}</View>{button('← Zones',()=>setZone(''))}</View>;
    const exercises=EXERCISES.filter(e=>e.dominant===muscle);
    return <View>{exercises.map(ex=>tile(ex.name,ex.kind==='cardio'?'Durée et intensité':ex.kind==='timed'?'Durée':ex.kind==='bodyweight'?'Poids du corps':'Charge et répétitions',()=>onSelect(ex),'▧'))}{button('← Groupes',()=>setMuscle(''))}</View>;
  };
  return <SafeAreaView style={{flex:1,backgroundColor:p.bg}}>
    <StatusBar style={theme==='dark'?'light':'dark'}/>
    <View style={{paddingHorizontal:18,paddingTop:15,paddingBottom:9,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
      <Pressable onPress={()=>go('home')}><Text style={{fontSize:23,color:p.text,fontWeight:'900'}}>Cor<Text style={{color:p.accent}}>XP</Text></Text></Pressable>
      <Pressable onPress={()=>go('profile')}><Text style={{color:p.accent,fontSize:25}}>{avatar}</Text></Pressable>
    </View>
    <ScrollView style={{flex:1}} contentContainerStyle={{padding:18,paddingBottom:105}}>
      {screen!=='home'&&button('← Retour',()=>go(screen==='profile'||screen==='domain'?'home':'domain'))}
      {screen==='home'&&<View>
        {title('Mes domaines','La vie est un RPG.')}
        {tile('Musculation',`Niveau ${domainProgress.level} · ${fmt(domainXp)} XP au total`,()=>go('domain'),'◉')}
        {progress(domainXp)}
      </View>}
      {screen==='profile'&&<View>
        {title('Mon profil','Préférences locales')}
        {section('Nom')}
        <TextInput value={name} onChangeText={setName} onBlur={()=>saveProfile({name})} placeholder="Votre nom" placeholderTextColor={p.muted} style={{backgroundColor:p.card,borderColor:p.line,borderWidth:1,color:p.text,padding:14,borderRadius:12}}/>
        {section('Poids du corps (kg)')}
        <TextInput value={weight} onChangeText={setWeight} onBlur={()=>saveProfile({weight})} keyboardType="decimal-pad" placeholder="70" placeholderTextColor={p.muted} style={{backgroundColor:p.card,borderColor:p.line,borderWidth:1,color:p.text,padding:14,borderRadius:12}}/>
        {section('Avatar')}
        <View style={{flexDirection:'row'}}>{['◆','◈','⬡','✦'].map(a=><View key={a}>{button(a,()=>{setAvatar(a);saveProfile({avatar:a})},a===avatar)}</View>)}</View>
        {section('Apparence')}
        <View style={{flexDirection:'row',flexWrap:'wrap'}}>{button('Sombre RPG',()=>{setTheme('dark');saveProfile({theme:'dark'})},theme==='dark')}{button('Clair organique',()=>{setTheme('earth');saveProfile({theme:'earth'})},theme==='earth')}</View>
      </View>}
      {screen==='domain'&&<View>
        {title('◉ Musculation','Domaine · progression globale')}
        <View style={{padding:17,backgroundColor:p.card,borderRadius:17,borderColor:p.line,borderWidth:1}}>
          <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
            <Text style={{fontSize:26,color:p.text,fontWeight:'800'}}>Niveau {domainProgress.level}</Text>
            {button('ⓘ',()=>setShowInfo(true))}
          </View>
          {progress(domainXp)}
        </View>
        {section('Explorer')}
        {tile('Saisir une activité','Ajouter exercices, séries ou cardio',()=>go('entry'),'＋')}
        {tile('Mes séances et performances','Historique et records',()=>go('stats'),'▤')}
        {tile('Bibliothèque d’exercices',`${EXERCISES.length} exercices disponibles`,()=>go('exercises'),'▧')}
        {tile('Succès','Récompenses et objectifs',()=>go('achievements'),'◇')}
        {section('Compétences')}
        {([...Object.keys(MUSCLE_REFERENCE_KG),'cardio']).map(skill=><View key={skill} style={{marginBottom:14}}>
          <Text style={{color:p.text,fontWeight:'700'}}>{display(skill)} · niv. {progressFromTotalXp(skillXp[skill]??0).level}</Text>
          {progress(skillXp[skill]??0)}
        </View>)}
      </View>}
      {screen==='exercises'&&<View>{title('Exercices','Choisir une zone puis un muscle dominant')}{explorer(setSelected)}</View>}
      {screen==='achievements'&&<View>
        {title('Succès', 'Objectifs verrouillés et récompenses en XP de domaine')}
        {ACHIEVEMENTS.map(a=>tile('◇ '+a.title,`${a.requirement} · +${a.reward} XP de domaine`,()=>{},'◇'))}
        <Text style={{color:p.muted,fontSize:12}}>Déblocage automatique à connecter aux saisies enregistrées.</Text>
      </View>}
      {screen==='stats'&&<View>
        {title('Mes séances et mes perfs')}
        {section('Mes séances')}
        <Text style={{color:p.muted}}>Les saisies du même jour seront regroupées ici après activation de la persistance des activités.</Text>
        {section('Mes perfs')}
        <Text style={{color:p.muted}}>Records par exercice, nombre de répétitions et date à connecter aux séries enregistrées.</Text>
      </View>}
      {screen==='entry'&&<View>
        {title('Nouvelle saisie','Une saisie n’est pas nécessairement une séance entière.')}
        {section('Ajouter un exercice')}
        {explorer(ex=>{setSelected(ex);})}
        <Text style={{color:p.muted,marginTop:12}}>La création des séries et la validation transactionnelle seront ajoutées dans la prochaine étape. Aucune XP fictive n’est attribuée.</Text>
      </View>}
    </ScrollView>
    {screen==='domain'&&<Pressable onPress={()=>go('entry')} style={{position:'absolute',right:22,bottom:24,backgroundColor:p.accent,borderRadius:26,paddingHorizontal:24,paddingVertical:16}}>
      <Text style={{fontWeight:'900',color:p.bg,fontSize:17}}>＋ Saisie</Text>
    </Pressable>}
    <Modal transparent visible={!!selected||showInfo} animationType="fade" onRequestClose={()=>{setSelected(null);setShowInfo(false)}}>
      <Pressable onPress={()=>{setSelected(null);setShowInfo(false)}} style={{flex:1,backgroundColor:'#0009',justifyContent:'center',padding:24}}>
        <Pressable onPress={()=>{}} style={{backgroundColor:p.card,borderRadius:21,padding:22,maxHeight:'85%'}}>
          <ScrollView>
            <Text style={{color:p.text,fontSize:22,fontWeight:'800',marginBottom:12}}>{showInfo?'Comment fonctionne Musculation ?':selected?.name}</Text>
            {showInfo?<Text style={{color:p.text,lineHeight:23}}>La pratique ajoute des XP au domaine et à ses compétences. Les contributions de chaque exercice sont pondérées par une force musculaire de référence. Une saisie peut contenir plusieurs exercices ; plusieurs saisies d’un même jour forment une seule séance dans l’historique. Les succès offrent un bonus d’XP au domaine.</Text>:
              <View>
                <Text style={{fontSize:48,textAlign:'center',color:p.accent,marginBottom:8}}>▧</Text>
                <Text style={{color:p.muted,marginBottom:16}}>{selected?.description}</Text>
                {Object.entries(selected?.contributions??{}).map(([skill,percentage])=><View key={skill} style={{marginBottom:12}}>
                  <Text style={{color:p.text}}>{display(skill)} — {percentage} %</Text>
                  <View style={{backgroundColor:p.raised,height:8,borderRadius:5,marginTop:5}}><View style={{width:`${percentage}%`,height:8,backgroundColor:p.accent,borderRadius:5}}/></View>
                </View>)}
                <Text style={{color:p.muted,fontSize:12}}>Répartition schématique ; camembert illustré à intégrer.</Text>
              </View>
            }
            <View style={{marginTop:18}}>{button('Fermer',()=>{setSelected(null);setShowInfo(false)},true)}</View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  </SafeAreaView>;
}
