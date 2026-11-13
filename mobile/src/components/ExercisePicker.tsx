import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { EXERCISES, type Exercise } from '../domain/exercises';
import { ExerciseArt, ZoneArt } from './Art';

export type UiPalette={bg:string;card:string;raised:string;text:string;muted:string;accent:string;line:string};
export const PALETTES:Record<'dark'|'earth'|'ocean'|'forest'|'ember'|'neon',UiPalette>={
  dark:{bg:'#101322',card:'#1E2338',raised:'#30374F',text:'#F3F0FF',muted:'#B6BAD2',accent:'#B6A4FF',line:'#3B425A'},
  earth:{bg:'#F3EBDD',card:'#FFF9EF',raised:'#E8D9C6',text:'#342E27',muted:'#7D7366',accent:'#B45E43',line:'#D8C9B6'},
  ocean:{bg:'#091B30',card:'#122B43',raised:'#25445D',text:'#E5F5FF',muted:'#ABC4D7',accent:'#43C8E7',line:'#31506B'},
  forest:{bg:'#10271D',card:'#1D392B',raised:'#31533D',text:'#E9F7E8',muted:'#AAC9B0',accent:'#A7DA78',line:'#41654B'},
  ember:{bg:'#251517',card:'#392024',raised:'#563137',text:'#FFF0DE',muted:'#D6AEA5',accent:'#FFA566',line:'#68434A'},
  neon:{bg:'#0A0A18',card:'#1A1530',raised:'#30274C',text:'#F6EFFF',muted:'#B9ACD6',accent:'#E45BFF',line:'#453769'}
};
export const ZONES:Record<string,string[]>={
  'Haut du corps':['pectoraux','epaules','dorsaux','trapezes','biceps','triceps','avant_bras'],
  Tronc:['abdominaux','obliques','lombaires'],
  'Bas du corps':['quadriceps','ischio_jambiers','fessiers','adducteurs','mollets'],
  Cardio:['cardio']
};
export function titleCase(key:string){return key.replaceAll('_',' ').replace(/^./,v=>v.toUpperCase())}
export function Action({label,onPress,p,accent=false,small=false}:{label:string;onPress:()=>void;p:UiPalette;accent?:boolean;small?:boolean}){
  return <Pressable accessibilityRole="button" onPress={onPress}
    style={({pressed})=>({backgroundColor:pressed?(accent?p.text:p.line):(accent?p.accent:p.raised),
      borderRadius:12,paddingHorizontal:small?10:14,paddingVertical:small?9:12,margin:3,
      alignItems:'center',justifyContent:'center',opacity:pressed?0.82:1,
      transform:[{scale:pressed?0.96:1}]})}>
    {({pressed})=><Text style={{color:pressed?(accent?p.bg:p.accent):(accent?p.bg:p.text),fontWeight:'800',fontSize:small?13:15}}>{label}</Text>}
  </Pressable>;
}
export function ExercisePicker({p,onChoose,onCancel,favorites=[],recent=[],onToggleFavorite}:{p:UiPalette;onChoose:(ex:Exercise)=>void;onCancel?:()=>void;favorites?:string[];recent?:string[];onToggleFavorite?:(id:string)=>void}){
  const [zone,setZone]=useState('');
  const [muscle,setMuscle]=useState('');
  const [search,setSearch]=useState('');
  const list=useMemo(()=>{
    if(search.trim())return EXERCISES.filter(e=>e.name.toLowerCase().includes(search.toLowerCase().trim()));
    if(zone&&muscle)return EXERCISES.filter(e=>e.dominant===muscle);
    return [];
  },[zone,muscle,search]);
  const card=(ex:Exercise)=><Pressable key={ex.id} onPress={()=>onChoose(ex)} style={({pressed})=>({backgroundColor:pressed?p.raised:p.card,borderRadius:14,borderColor:pressed?p.accent:p.line,borderWidth:1,padding:9,marginBottom:7,flexDirection:'row',alignItems:'center',gap:10,transform:[{scale:pressed?0.985:1}]})}>
    <ExerciseArt size={58} id={ex.id} kind={ex.kind} label={ex.name.slice(0,9)} accent={p.accent} ink={p.text}/>
    <View style={{flex:1}}><Text style={{color:p.text,fontWeight:'700',fontSize:15}}>{ex.name}</Text><Text style={{color:p.muted,fontSize:12}}>{titleCase(ex.dominant)}</Text></View>
    {onToggleFavorite?<Pressable accessibilityRole="button" accessibilityLabel={favorites.includes(ex.id)?'Retirer des favoris':'Ajouter aux favoris'}
      onPress={event=>{event.stopPropagation();onToggleFavorite(ex.id)}}
      style={({pressed})=>({paddingHorizontal:9,paddingVertical:12,opacity:pressed?0.5:1})}>
      <Text style={{color:p.accent,fontSize:25}}>{favorites.includes(ex.id)?'★':'☆'}</Text>
    </Pressable>:null}
  </Pressable>;
  const mini=(label:string,cb:()=>void)=><Action key={label} p={p} label={label} onPress={cb}/>;
  return <View>
    <TextInput placeholder="Rechercher un exercice..." value={search} onChangeText={setSearch} placeholderTextColor={p.muted} style={{color:p.text,backgroundColor:p.card,borderColor:p.line,borderWidth:1,padding:13,borderRadius:12,marginBottom:10}}/>
    {!!search.trim()?list.map(card):!zone?<View>
      {favorites.length>0?<><Text style={{color:p.text,fontWeight:'800',marginBottom:8}}>★ Favoris</Text>{favorites.map(id=>EXERCISES.find(ex=>ex.id===id)).filter((ex):ex is Exercise=>!!ex).map(card)}</>:null}
      {recent.length>0?<><Text style={{color:p.text,fontWeight:'800',marginVertical:9}}>◷ Récents</Text>{recent.slice(0,4).map(id=>EXERCISES.find(ex=>ex.id===id)).filter((ex):ex is Exercise=>!!ex).map(card)}</>:null}
      <Text style={{color:p.text,fontWeight:'800',marginVertical:10}}>Choisir une zone</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{Object.keys(ZONES).map(z=><Pressable key={z} onPress={()=>setZone(z)} style={({pressed})=>({width:'47%',minHeight:96,backgroundColor:pressed?p.raised:p.card,borderRadius:14,borderWidth:1,borderColor:pressed?p.accent:p.line,alignItems:'center',justifyContent:'center',padding:10,transform:[{scale:pressed?0.97:1}]})}><ZoneArt zone={z} size={51} accent={p.accent} ink={p.text}/><Text style={{color:p.text,fontWeight:'800',marginTop:5,textAlign:'center'}}>{z}</Text></Pressable>)}</View>
    </View>:!muscle?<View>
      <Text style={{color:p.text,fontWeight:'800',marginVertical:10}}>{zone} · Choisir un groupe</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap'}}>{ZONES[zone].map(m=>mini(titleCase(m),()=>setMuscle(m)))}</View>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Action p={p} label="← Zones" onPress={()=>setZone('')} small/>{onCancel?<Action p={p} label="Annuler" small onPress={onCancel}/>:null}</View>
    </View>:<View>
      <Text style={{color:p.text,fontWeight:'800',marginVertical:10}}>{titleCase(muscle)} · Exercice</Text>
      {list.map(card)}
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Action p={p} label="← Groupes" onPress={()=>setMuscle('')} small/>{onCancel?<Action p={p} label="Annuler" small onPress={onCancel}/>:null}</View>
    </View>}
    {(!zone||search.trim())&&onCancel?<View style={{alignItems:'flex-end',marginTop:6}}><Action p={p} label="Annuler" small onPress={onCancel}/></View>:null}
    {!!search.trim()&&list.length===0?<Text style={{color:p.muted}}>Aucun exercice trouvé.</Text>:null}
  </View>;
}
