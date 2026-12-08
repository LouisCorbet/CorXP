import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ExerciseReferenceList } from './ExerciseReferenceList';
import type { Exercise } from '../domain/exercises';
import { exerciseXpDetails } from '../domain/exerciseXpDetails';
import { CALIBRATION_PROFILE, LOAD_CONVENTIONS } from '../domain/exerciseReferences';
import { XP_PER_CARDIO_MINUTE } from '../domain/musculation';
import { type UiPalette, titleCase } from './ExercisePicker';

const fmt=(n:number,digits=2)=>n.toLocaleString('fr-FR',{maximumFractionDigits:digits});
export function ExerciseXpDetails({exercise,bodyweightKg,p}:{exercise:Exercise;bodyweightKg:number;p:UiPalette}){
  const [referencesVisible,setReferencesVisible]=useState(false);
  const d=exerciseXpDetails(exercise,bodyweightKg),reference=exercise.reference;
  const referenceBodyweight=exercise.id==='glute-bridge'?80:CALIBRATION_PROFILE.bodyweightKg;
  const referenceLest=reference.unit==='kg'&&exercise.kind==='bodyweight'
    ?reference.value-referenceBodyweight*d.fraction:null;
  return <View style={{marginTop:22,gap:10}}>
    <ExerciseReferenceList visible={referencesVisible} onClose={()=>setReferencesVisible(false)} p={p} currentId={exercise.id}/>
    <Text style={{color:p.text,fontWeight:'900',fontSize:19}}>Comment sont calculées les XP ?</Text>
    <View style={{backgroundColor:p.raised,borderRadius:14,padding:13,gap:7}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
        <Text style={{flex:1,color:p.accent,fontWeight:'900',fontSize:17}}>{reference.unit==='kg'
          ?`10RM étalon estimé : ${reference.repetitions} × ${fmt(reference.value)} kg`
          :`Étalon de durée : ${fmt(reference.value)} secondes`}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Voir toutes les références des exercices" hitSlop={8}
          onPress={()=>setReferencesVisible(true)} style={({pressed})=>({width:28,height:28,borderRadius:14,borderWidth:1,borderColor:p.accent,
            alignItems:'center',justifyContent:'center',backgroundColor:pressed?p.line:p.card})}>
          <Text style={{color:p.accent,fontSize:17,fontWeight:'900'}}>i</Text>
        </Pressable>
      </View>
      <Text style={{color:p.text,lineHeight:21}}>{reference.unit==='kg'?LOAD_CONVENTIONS[reference.convention]:'Saisie en durée, sans charge fictive.'}</Text>
      <Text style={{color:p.muted,fontSize:12,lineHeight:19}}>Grille estimée pour un profil étalon à 10 × {CALIBRATION_PROFILE.benchPress10RmKg} kg au développé couché. Ces valeurs de jeu ne sont pas tes performances personnelles mesurées.</Text>
      {referenceLest!==null?<Text style={{color:p.muted,fontSize:12,lineHeight:19}}>Pour le profil étalon de {referenceBodyweight} kg : charge effective de référence = {referenceBodyweight} × {fmt(d.fraction*100)} % + {fmt(referenceLest)} kg de lest. Ton calcul utilise le poids conservé dans ta saisie.</Text>:null}
      {reference.unit==='kg'&&['machine','cable'].includes(reference.convention)?<Text style={{color:p.muted,fontSize:12,lineHeight:19}}>Les références des machines sont nominales et dépendent du matériel. Aucune division automatique selon le nombre de poulies n’est appliquée.</Text>:null}
    </View>
    <Text style={{color:p.text,fontWeight:'800',fontSize:17}}>1. XP Musculation</Text>
    <Text style={{color:p.text,lineHeight:21}}>{d.weighted
      ?'100 × (répétitions × charge effective) ÷ (répétitions de référence × charge de référence). Une série à l’étalon donne 100 XP Musculation.'
      :`${exercise.kind==='cardio'?XP_PER_CARDIO_MINUTE:100} × durée ÷ ${fmt(reference.value)} secondes${exercise.kind==='cardio'?' × intensité (basse 0,5 ; moyenne 1 ; haute 1,5)':''}.`}</Text>
    <View style={{backgroundColor:p.raised,borderRadius:14,padding:13,gap:7}}>
      <Text style={{color:p.text,fontWeight:'800'}}>Exemple pour une série</Text>
      <Text style={{color:p.text,lineHeight:21}}>{d.weighted
        ?exercise.kind==='bodyweight'?`${d.repetitions} répétitions avec ton poids de profil (${fmt(bodyweightKg)} kg), sans lest.`
          :`${d.repetitions} répétitions à ${fmt(d.weightKg)} kg.`
        :`${fmt(reference.value)} secondes${exercise.kind==='cardio'?' à intensité moyenne':''}.`}</Text>
      {exercise.kind==='bodyweight'?<Text style={{color:p.muted,lineHeight:21}}>Charge effective = {fmt(bodyweightKg)} × {fmt(d.fraction*100)} % + 0 = {fmt(d.weightKg)} kg.</Text>:null}
      <Text style={{color:p.accent,fontWeight:'800',lineHeight:21}}>{reference.unit==='kg'
        ?`100 × (${d.repetitions} × ${fmt(d.weightKg)}) ÷ (${reference.repetitions} × ${fmt(reference.value)}) = ${fmt(d.domainXp)} XP Musculation`
        :`${exercise.kind==='cardio'?XP_PER_CARDIO_MINUTE:100} × (${fmt(reference.value)} ÷ ${fmt(reference.value)})${exercise.kind==='cardio'?' × 1':''} = ${fmt(d.domainXp)} XP Musculation`}</Text>
    </View>
    <Text style={{color:p.text,fontWeight:'800',fontSize:17}}>2. Répartition dans les muscles</Text>
    <Text style={{color:p.muted,lineHeight:21}}>Chaque compétence reçoit sa part des XP Musculation selon son pourcentage d’implication. Aucun multiplicateur de force ou de muscle principal n’est ajouté.</Text>
    {d.rows.map(row=><View key={row.skill} style={{borderBottomWidth:1,borderColor:p.line,paddingVertical:9,gap:5}}>
      <Text style={{color:p.text,fontWeight:'800'}}>{titleCase(row.skill)} · {fmt(row.percent)} %</Text>
      <Text style={{color:p.accent,fontWeight:'800',lineHeight:21}}>{fmt(d.domainXp)} × {fmt(row.percent)} % {row.roundingAdjusted?'≈':'='} {fmt(row.xp)} XP</Text>
    </View>)}
    <Text style={{color:p.secondary,fontWeight:'900',fontSize:17}}>Total Musculation : +{fmt(d.domainXp)} XP</Text>
    <Text style={{color:p.muted,fontSize:12,lineHeight:19}}>Les XP de pratique sont réparties sans augmenter le total Musculation. Les centièmes restants sont répartis pour conserver exactement ce total après arrondi. Les succès s’ajoutent au domaine uniquement. Cet exemple ne crée aucune saisie.</Text>
  </View>;
}
