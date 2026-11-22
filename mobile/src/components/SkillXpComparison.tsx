import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { UiPalette } from './ExercisePicker';

export function SkillXpSwitch({total,onChange,p}:{
  total:boolean;onChange:(total:boolean)=>void;p:UiPalette;
}){
  return <View style={{flexDirection:'row',alignSelf:'flex-start',borderRadius:10,backgroundColor:p.raised,padding:3,marginBottom:10}}>
    {(['Niveau en cours','Top compétences'] as const).map((label,index)=>{
      const selected=total===(index===1);
      return <Pressable key={label} accessibilityRole="button" accessibilityState={{selected}}
        onPress={()=>onChange(index===1)} style={{paddingVertical:8,paddingHorizontal:12,borderRadius:7,backgroundColor:selected?p.accent:'transparent'}}>
        <Text style={{color:selected?p.bg:p.text,fontSize:12,fontWeight:'800'}}>{label}</Text>
      </Pressable>;
    })}
  </View>;
}

export function SkillTotalXpBar({xp,maxXp,p}:{xp:number;maxXp:number;p:UiPalette}){
  const percent=maxXp>0?100*(xp/maxXp):0;
  return <View style={{marginTop:4}}>
    <View style={{height:7,backgroundColor:p.raised,borderRadius:8,overflow:'hidden'}}>
      <View style={{height:'100%',width:`${percent}%`,backgroundColor:p.accent,borderRadius:8}}/>
    </View>
    <Text style={{color:p.muted,marginTop:4,fontSize:11}}>
      {xp.toLocaleString('fr-FR',{maximumFractionDigits:2})} XP cumulées
    </Text>
  </View>;
}
