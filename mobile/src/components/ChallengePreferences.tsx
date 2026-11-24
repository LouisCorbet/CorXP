import React from 'react';
import { Switch, Text, View } from 'react-native';
import { GOALS, PREFERENCES, type ChallengeSettings, type Goal, type Preference } from '../domain/challengeGoals';
import { Action, type UiPalette } from './ExercisePicker';

export function ChallengePreferences({p,settings,onChange}:{
  p:UiPalette;settings:ChallengeSettings;onChange:(value:ChallengeSettings)=>void;
}){
  return <View style={{gap:8}}>
    <Text style={{color:p.text,fontWeight:'800'}}>Profil de défis</Text>
    <View style={{flexDirection:'row',flexWrap:'wrap'}}>
      {(Object.keys(GOALS) as Goal[]).map(goal=><Action key={goal} p={p} small label={GOALS[goal]}
        accent={goal===settings.goal} onPress={()=>onChange({...settings,goal})}/>)}
    </View>
    <Text style={{color:p.text,fontWeight:'800'}}>Préférences</Text>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8}}>
      <Text style={{color:p.text,flex:1}}>{settings.preferences.includes('structure')?'Ajouter des contraintes':'Je garde mon programme'}</Text>
      <Switch accessibilityLabel="Ajouter des contraintes" value={settings.preferences.includes('structure')}
        onValueChange={enabled=>onChange({...settings,preferences:enabled?[...settings.preferences,'structure']:settings.preferences.filter(key=>key!=='structure')})}/>
    </View>
    <View style={{flexDirection:'row',flexWrap:'wrap'}}>
      {(Object.keys(PREFERENCES) as Preference[]).filter(key=>key!=='structure').map(key=><Action key={key} p={p} small label={PREFERENCES[key]}
        accent={settings.preferences.includes(key)} onPress={()=>onChange({...settings,preferences:
          settings.preferences.includes(key)?settings.preferences.filter(value=>value!==key):[...settings.preferences,key]})}/>)}
    </View>
  </View>;
}
