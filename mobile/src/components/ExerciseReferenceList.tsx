import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { EXERCISES } from '../domain/exercises';
import { LOAD_CONVENTIONS } from '../domain/exerciseReferences';
import type { UiPalette } from './ExercisePicker';

const folded=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function ExerciseReferenceList({visible,onClose,p,currentId}:{visible:boolean;onClose:()=>void;p:UiPalette;currentId:string}){
  const [query,setQuery]=useState('');
  useEffect(()=>{if(!visible)setQuery('')},[visible]);
  const exercises=useMemo(()=>EXERCISES.filter(ex=>folded(ex.name).includes(folded(query))),[query]);
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={{flex:1,justifyContent:'center',alignItems:'center',padding:18,backgroundColor:'#000A'}}>
      <Pressable accessibilityLabel="Fermer la liste des références" onPress={onClose}
        style={{position:'absolute',top:0,left:0,right:0,bottom:0}}/>
      <View style={{width:'100%',maxHeight:'88%',backgroundColor:p.card,borderRadius:20,padding:17,borderWidth:1,borderColor:p.line,gap:10}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
          <Text accessibilityRole="header" style={{flex:1,color:p.text,fontWeight:'900',fontSize:20}}>Références des exercices</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Fermer" onPress={onClose} hitSlop={8}
            style={{width:36,height:36,alignItems:'center',justifyContent:'center',borderRadius:10,backgroundColor:p.raised}}>
            <Text style={{color:p.text,fontSize:24}}>×</Text>
          </Pressable>
        </View>
        <Text style={{color:p.muted,fontSize:12,lineHeight:18}}>Repères d’équilibrage du jeu. La convention de saisie est précisée pour chaque exercice. Au poids du corps, les kg correspondent à la charge effective de référence, pas au lest à ajouter.</Text>
        <TextInput value={query} onChangeText={setQuery} placeholder="Rechercher un exercice" accessibilityLabel="Rechercher un exercice dans les références"
          placeholderTextColor={p.muted} autoCorrect={false} style={{color:p.text,backgroundColor:p.raised,borderRadius:10,paddingHorizontal:12,paddingVertical:10}}/>
        <Text style={{color:p.muted,fontSize:12}}>{exercises.length} / {EXERCISES.length} exercices</Text>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingBottom:12}}>
          {exercises.map(ex=><View key={ex.id} style={{flexDirection:'row',alignItems:'center',paddingVertical:11,borderBottomWidth:1,borderColor:p.line,gap:10}}>
            <View style={{flex:1}}>
              <Text style={{color:ex.id===currentId?p.accent:p.text,fontWeight:'800',fontSize:14}}>{ex.name}</Text>
              <Text style={{color:p.muted,fontSize:11,lineHeight:16,marginTop:3}}>{ex.reference.unit==='kg'
                ?LOAD_CONVENTIONS[ex.reference.convention]:ex.kind==='cardio'?'Durée à intensité moyenne':'Durée seule'}</Text>
            </View>
            <Text style={{color:p.accent,fontWeight:'900',fontSize:15,textAlign:'right'}}>{ex.reference.value.toLocaleString('fr-FR')} {ex.reference.unit==='kg'?'kg':'s'}</Text>
          </View>)}
          {!exercises.length?<Text style={{color:p.muted,paddingVertical:18}}>Aucun exercice correspondant.</Text>:null}
        </ScrollView>
      </View>
    </View>
  </Modal>;
}
