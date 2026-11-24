import { ChallengeArt } from './ChallengeArt';
import React, {useState} from 'react';
import { Text, View } from 'react-native';
import { CHALLENGES } from '../domain/challengeSelection';
import { GOALS, PREFERENCES, type Goal, type Preference, type ChallengeContext } from '../domain/challengeGoals';
import type { Cadence } from '../domain/challengeCatalog';
import { describeChallengeRule } from '../domain/challenges';
import { Action, type UiPalette } from './ExercisePicker';

export function ChallengeLibrary({p,context,weightKg,dark}:{
  p:UiPalette;context:ChallengeContext;weightKg:number;dark:boolean;
}){
  const [cadence,setCadence]=useState<Cadence>('daily');
  const [goal,setGoal]=useState<Goal|null>(null);
  const [preference,setPreference]=useState<Preference|'routine'|null>(null);
  const [page,setPage]=useState(1);
  const fat=context.measurements.find(item=>item.fat!==undefined)?.fat;
  const results=CHALLENGES[cadence].filter(challenge=>
    (!goal||!challenge.profiles||challenge.profiles.includes(goal))&&(!preference||(preference==='routine'?challenge.preference!=='structure':challenge.preference===preference)));
  return <View>
    <View style={{flexDirection:'row',flexWrap:'wrap'}}>
      <Action p={p} small label="24 h" accent={cadence==='daily'} onPress={()=>{setCadence('daily');setPage(1);}}/>
      <Action p={p} small label="Hebdo" accent={cadence==='weekly'} onPress={()=>{setCadence('weekly');setPage(1);}}/>
    </View>
    <Text style={{color:p.text,fontWeight:'800',marginTop:8}}>Profil</Text>
    <View style={{flexDirection:'row',flexWrap:'wrap'}}>
      <Action p={p} small label="Tous" accent={!goal} onPress={()=>{setGoal(null);setPage(1);}}/>
      {(Object.keys(GOALS) as Goal[]).map(key=><Action key={key} p={p} small label={GOALS[key]} accent={goal===key}
        onPress={()=>{setGoal(key);setPage(1);}}/>)}
    </View>
    <Text style={{color:p.text,fontWeight:'800',marginTop:8}}>Préférence</Text>
    <View style={{flexDirection:'row',flexWrap:'wrap'}}>
      <Action p={p} small label="Toutes" accent={!preference} onPress={()=>{setPreference(null);setPage(1);}}/>
      <Action p={p} small label="Je garde mon programme" accent={preference==='routine'}
        onPress={()=>{setPreference('routine');setPage(1);}}/>
      {(Object.keys(PREFERENCES) as Preference[]).map(key=><Action key={key} p={p} small label={PREFERENCES[key]}
        accent={preference===key} onPress={()=>{setPreference(key);setPage(1);}}/>)}
    </View>
    <Text style={{color:p.muted,marginVertical:8}}>{results.length} défi(s)</Text>
    {results.slice(0,page*20).map(challenge=><View key={challenge.id} style={{
      backgroundColor:p.card,borderColor:p.line,borderWidth:1,borderRadius:12,padding:10,marginBottom:8,
    }}>
      <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
      <ChallengeArt cadence={cadence} challengeId={challenge.id} size={40} dark={dark}/>
      <Text style={{flex:1,color:p.text,fontWeight:'900'}}>{challenge.name} · ×{challenge.multiplier.toLocaleString('fr-FR')}</Text>
      </View>
      {challenge.rules.map((rule,index)=><Text key={index} style={{color:p.text,marginTop:4}}>
        {describeChallengeRule(rule,weightKg,fat===undefined?undefined:weightKg*(1-fat/100))}
      </Text>)}
      <Text style={{color:p.muted,marginTop:4}}>{challenge.profiles?.map(key=>GOALS[key]).join(' · ')??'Tous les profils'}
        {challenge.preference?' · '+PREFERENCES[challenge.preference]:''}</Text>
    </View>)}
    {results.length>page*20?<Action p={p} label="Afficher plus de défis" onPress={()=>setPage(value=>value+1)}/>:null}
  </View>;
}
