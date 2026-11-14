import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { EXERCISES, type Exercise } from '../domain/exercises';
import { ExerciseArt, ZoneArt, MuscleArt } from './Art';

export type UiPalette={bg:string;card:string;raised:string;text:string;muted:string;accent:string;line:string};
export const PALETTES:Record<'dark'|'earth'|'ocean'|'forest'|'ember'|'neon',UiPalette>={
  dark:{bg:'#101322',card:'#1E2338',raised:'#30374F',text:'#F3F0FF',muted:'#B6BAD2',accent:'#B6A4FF',line:'#3B425A'},
  earth:{bg:'#F3EBDD',card:'#FFF9EF',raised:'#E8D9C6',text:'#342E27',muted:'#7D7366',accent:'#B45E43',line:'#D8C9B6'},
  ocean:{bg:'#091B30',card:'#122B43',raised:'#25445D',text:'#E5F5FF',muted:'#ABC4D7',accent:'#49D6C5',line:'#42667C'},
  forest:{bg:'#10271D',card:'#1D392B',raised:'#31533D',text:'#E9F7E8',muted:'#AAC9B0',accent:'#E8BD77',line:'#52715A'},
  ember:{bg:'#251517',card:'#392024',raised:'#563137',text:'#FFF0DE',muted:'#D6AEA5',accent:'#E6BC7A',line:'#79504E'},
  neon:{bg:'#0A0A18',card:'#1A1530',raised:'#30274C',text:'#F6EFFF',muted:'#B9ACD6',accent:'#65E0DA',line:'#59467A'}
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
  const list=useMemo(()=>EXERCISES.filter(e=>(!search.trim()||e.name.toLowerCase().includes(search.toLowerCase().trim()))&&(!zone||ZONES[zone]?.includes(e.dominant))&&(!muscle||e.dominant===muscle)),[zone,muscle,search]);
  const grouped=useMemo(()=>Object.entries(ZONES).flatMap(([area,muscles])=>muscles.map(m=>({area,m,items:list.filter(e=>e.dominant===m)})).filter(g=>g.items.length>0)),[list]);
  const card=(ex:Exercise)=><Pressable key={ex.id} onPress={()=>onChoose(ex)} style={({pressed})=>({backgroundColor:pressed?p.raised:p.card,borderRadius:14,borderColor:pressed?p.accent:p.line,borderWidth:1,padding:9,marginBottom:7,flexDirection:'row',alignItems:'center',gap:10,transform:[{scale:pressed?0.985:1}]})}>
    <ExerciseArt size={58} id={ex.id} kind={ex.kind} label={ex.name.slice(0,9)} accent={p.accent} ink={p.text}/>
    <View style={{flex:1}}><Text style={{color:p.text,fontWeight:'700',fontSize:15}}>{ex.name}</Text><Text style={{color:p.muted,fontSize:12}}>{titleCase(ex.dominant)}</Text></View>
    {onToggleFavorite?<Pressable accessibilityRole="button" accessibilityLabel={favorites.includes(ex.id)?'Retirer des favoris':'Ajouter aux favoris'}
      onPress={event=>{event.stopPropagation();onToggleFavorite(ex.id)}}
      style={({pressed})=>({paddingHorizontal:9,paddingVertical:12,opacity:pressed?0.5:1})}>
      <Text style={{color:p.accent,fontSize:25}}>{favorites.includes(ex.id)?'★':'☆'}</Text>
    </Pressable>:null}
  </Pressable>;
  return <View>
    <TextInput placeholder="Filtrer les exercices (facultatif)" value={search} onChangeText={setSearch} placeholderTextColor={p.muted} style={{color:p.text,backgroundColor:p.card,borderColor:p.line,borderWidth:1,padding:13,borderRadius:12,marginBottom:10}}/>
    <Text style={{color:p.text,fontWeight:'800',marginVertical:8}}>Catégories</Text>
    <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:9}}>
      {Object.keys(ZONES).map(z=><Pressable key={z} onPress={()=>{setZone(zone===z?'':z);setMuscle('')}} style={({pressed})=>({width:'48.5%',minHeight:84,backgroundColor:zone===z?p.raised:p.card,borderRadius:14,borderWidth:1,borderColor:zone===z?p.accent:p.line,alignItems:'center',justifyContent:'center',padding:8,opacity:pressed?.75:1})}><ZoneArt zone={z} size={37} accent={p.accent} ink={p.text}/><Text style={{color:p.text,fontWeight:'800',marginTop:3,textAlign:'center'}}>{z}</Text></Pressable>)}
    </View>
    {zone?<View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:8,marginTop:10}}>{ZONES[zone].map(m=><Pressable key={m} onPress={()=>setMuscle(muscle===m?'':m)} style={{width:'31.5%',minHeight:76,alignItems:'center',justifyContent:'center',padding:5,backgroundColor:muscle===m?p.raised:p.card,borderColor:muscle===m?p.accent:p.line,borderWidth:1,borderRadius:12}}><MuscleArt muscle={m} size={36} accent={p.accent} ink={p.text}/><Text style={{color:p.text,fontSize:11,textAlign:'center',marginTop:4}}>{titleCase(m)}</Text></Pressable>)}</View>:null}
    {favorites.length&&!search&&!zone?<><Text style={{color:p.text,fontWeight:'800',marginVertical:10}}>★ Favoris</Text>{favorites.map(id=>EXERCISES.find(e=>e.id===id)).filter((e):e is Exercise=>!!e).map(card)}</>:null}
    {grouped.map(g=><View key={g.m}><Text style={{color:p.text,fontSize:17,fontWeight:'800',marginTop:17,marginBottom:8}}>{titleCase(g.m)} <Text style={{color:p.muted,fontSize:12}}>· {g.items.length}</Text></Text>{g.items.map(card)}</View>)}
    {list.length===0?<Text style={{color:p.muted,marginTop:12}}>Aucun exercice trouvé.</Text>:null}
    {onCancel?<View style={{alignItems:'flex-end',marginTop:6}}><Action p={p} label="Annuler" small onPress={onCancel}/></View>:null}
  </View>;
}
