import React, { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import DateTimePicker from '@expo/ui/community/datetime-picker';
import type { ReminderSettings } from '../data/activityStore';
import { Action, type UiPalette } from './ExercisePicker';

const DAYS=[['Dim',1],['Lun',2],['Mar',3],['Mer',4],['Jeu',5],['Ven',6],['Sam',7]] as const;
export function ReminderSettingsPanel({p,settings,onSave,title='Rappel de progression',description,singleDay=false}:{p:UiPalette;settings:ReminderSettings;onSave:(next:ReminderSettings)=>Promise<void>;title?:string;description?:string;singleDay?:boolean}){
  const [enabled,setEnabled]=useState(settings.enabled);
  const [days,setDays]=useState<number[]>(settings.weekdays);
  const [hour,setHour]=useState(String(settings.hour).padStart(2,'0'));
  const [minute,setMinute]=useState(String(settings.minute).padStart(2,'0'));
  const [busy,setBusy]=useState(false);
  const [showClock,setShowClock]=useState(false);
  useEffect(()=>{
    setEnabled(settings.enabled);setDays(settings.weekdays);
    setHour(String(settings.hour).padStart(2,'0'));
    setMinute(String(settings.minute).padStart(2,'0'));
  },[settings]);
  const save=async()=>{
    const h=Number(hour),m=Number(minute);
    if(!/^\d{1,2}$/.test(hour)||!/^\d{1,2}$/.test(minute)||h<0||h>23||m<0||m>59){
      Alert.alert('Heure invalide','Utilise une heure entre 00:00 et 23:59.');return;
    }
    if(enabled&&!days.length){Alert.alert('Choisis un jour','Sélectionne au moins un jour de la semaine.');return;}
    setBusy(true);
    try{await onSave({enabled,hour:h,minute:m,weekdays:days.slice().sort((a,b)=>a-b)});}
    catch(e){Alert.alert('Rappel non enregistré',String(e));}
    finally{setBusy(false);}
  };
  return <View style={{backgroundColor:p.card,borderColor:p.line,borderWidth:1,borderRadius:15,padding:14,gap:9}}>
    <Text style={{color:p.text,fontWeight:'800',fontSize:16}}>{title}</Text>
    {description?<Text style={{color:p.muted,fontSize:12}}>{description}</Text>:null}
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
      <Text style={{color:p.text}}>Activer les rappels</Text>
      <Action p={p} small accent={enabled} label={enabled?'Activés':'Désactivés'} onPress={()=>setEnabled(v=>!v)}/>
    </View>
    <Text style={{color:p.muted,fontWeight:'700'}}>{singleDay?'Jour de la semaine':'Jours de la semaine'}</Text>
    <View style={{flexDirection:'row',flexWrap:'wrap'}}>
      {DAYS.map(([name,day])=><Action key={day} p={p} small label={name} accent={days.includes(day)}
        onPress={()=>setDays(v=>singleDay?[day]:v.includes(day)?v.filter(d=>d!==day):[...v,day])}/>)}
    </View>
    <Text style={{color:p.muted,fontWeight:'700'}}>Heure du rappel</Text>
    <View style={{alignItems:'flex-start'}}>
      <Action p={p} label={`◷ ${hour.padStart(2,'0')}:${minute.padStart(2,'0')} · Changer l'heure`} onPress={()=>setShowClock(true)}/>
    </View>
    {showClock?<DateTimePicker mode="time" display="clock" presentation="dialog" is24Hour
      value={new Date(2020,0,1,Number(hour),Number(minute))}
      onValueChange={(_event,selectedDate)=>{
        setShowClock(false);
        if(selectedDate){setHour(String(selectedDate.getHours()).padStart(2,'0'));setMinute(String(selectedDate.getMinutes()).padStart(2,'0'));}
      }}
      onDismiss={()=>setShowClock(false)}/>:null}
    <Action p={p} accent label={busy?'Enregistrement…':'Enregistrer les rappels'} onPress={()=>{if(!busy)void save()}}/>
    <Text style={{color:p.muted,fontSize:11}}>L'heure est locale. Android peut décaler légèrement les notifications selon ses réglages d'économie d'énergie.</Text>
  </View>;
}
