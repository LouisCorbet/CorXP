import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ExerciseReferenceList } from './ExerciseReferenceList';
import type { Exercise } from '../domain/exercises';
import { exerciseXpDetails } from '../domain/exerciseXpDetails';
import { LOAD_CONVENTIONS } from '../domain/exerciseReferences';
import { type UiPalette, titleCase } from './ExercisePicker';

const fmt=(n:number,digits=2)=>n.toLocaleString('fr-FR',{maximumFractionDigits:digits});
export function ExerciseXpDetails({exercise,bodyweightKg,p}:{exercise:Exercise;bodyweightKg:number;p:UiPalette}){
  const [referencesVisible,setReferencesVisible]=useState(false);
  const d=exerciseXpDetails(exercise,bodyweightKg),reference=exercise.reference;
  return <View style={{marginTop:22,gap:10}}>
    <ExerciseReferenceList visible={referencesVisible} onClose={()=>setReferencesVisible(false)} p={p} currentId={exercise.id}/>
    <Text style={{color:p.text,fontWeight:'900',fontSize:19}}>Comment sont calculées les XP ?</Text>
    <View style={{backgroundColor:p.raised,borderRadius:14,padding:13,gap:7}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
        <Text style={{flex:1,color:p.accent,fontWeight:'900',fontSize:17}}>Référence de cet exercice : {fmt(reference.value)} {reference.unit==='kg'?'kg':'secondes'}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Voir toutes les références des exercices" hitSlop={8}
          onPress={()=>setReferencesVisible(true)} style={({pressed})=>({width:28,height:28,borderRadius:14,borderWidth:1,borderColor:p.accent,
            alignItems:'center',justifyContent:'center',backgroundColor:pressed?p.line:p.card})}>
          <Text style={{color:p.accent,fontSize:17,fontWeight:'900'}}>i</Text>
        </Pressable>
      </View>
      <Text style={{color:p.text,lineHeight:21}}>{reference.unit==='kg'?LOAD_CONVENTIONS[reference.convention]:'Saisie en durée, sans charge fictive.'}</Text>
      <Text style={{color:p.muted,fontSize:12,lineHeight:19}}>Valeur d’équilibrage du jeu, commune aux utilisateurs. Ce n’est pas une performance personnelle mesurée.</Text>
      {reference.unit==='kg'&&['machine','cable'].includes(reference.convention)?<Text style={{color:p.muted,fontSize:12,lineHeight:19}}>Utilise les kilos indiqués sur le matériel. La référence dépend du type de machine ; aucune division automatique selon le nombre de poulies n’est appliquée.</Text>:null}
    </View>
    <Text style={{color:p.text,lineHeight:21}}>{d.weighted
      ?`La charge est comparée à la référence de l’exercice. À répétitions égales et à 100 % de leur référence, deux exercices donnent les mêmes XP à leur muscle principal. Ici : ${titleCase(exercise.dominant)}.`
      :'Les XP dépendent de la durée comparée à la référence, puis sont réparties selon les pourcentages ci-dessus. Aucune pondération de force n’est appliquée.'}</Text>
    {d.weighted?<Text style={{color:p.muted,lineHeight:21}}>
      Base = (charge effective ÷ référence de l’exercice) × répétitions × {fmt(d.referenceTotalKg/100)}. Pour chaque muscle, on multiplie cette base par sa part rapportée à celle du muscle principal, puis par le rapport des deux références musculaires.
    </Text>:<Text style={{color:p.muted,lineHeight:21}}>
      Base = durée ÷ {fmt(reference.value)} secondes × 100 XP{exercise.kind==='cardio'?' × intensité (basse 0,5 ; moyenne 1 ; haute 1,5)':''}.
    </Text>}
    <View style={{backgroundColor:p.raised,borderRadius:14,padding:13,gap:7}}>
      <Text style={{color:p.text,fontWeight:'800'}}>Exemple pour une série</Text>
      <Text style={{color:p.text,lineHeight:21}}>{d.weighted
        ?exercise.kind==='bodyweight'?`${d.repetitions} répétitions avec ton poids de profil (${fmt(bodyweightKg)} kg), sans lest.`
          :`${d.repetitions} répétitions à ${fmt(d.weightKg)} kg, soit 100 % de la référence.`
        :`${fmt(reference.value)} secondes${exercise.kind==='cardio'?' à intensité moyenne':''}.`}</Text>
      {exercise.kind==='bodyweight'?<Text style={{color:p.muted,lineHeight:21}}>
        Charge effective = {fmt(bodyweightKg)} × {fmt(d.fraction*100)} % + 0 kg de lest = {fmt(d.weightKg)} kg.
      </Text>:null}
      <Text style={{color:p.accent,fontWeight:'800',lineHeight:21}}>{d.weighted
        ?`Base = (${fmt(d.weightKg)} ÷ ${fmt(reference.value)}) × ${d.repetitions} × ${fmt(d.referenceTotalKg/100)} = ${fmt(d.baseXp)} XP`
        :`Base = (${fmt(reference.value)} ÷ ${fmt(reference.value)}) × 100${exercise.kind==='cardio'?' × 1':''} = ${fmt(d.baseXp)} XP`}</Text>
    </View>
    {d.rows.map(row=><View key={row.skill} style={{borderBottomWidth:1,borderColor:p.line,paddingVertical:9,gap:5}}>
      <Text style={{color:p.text,fontWeight:'800'}}>{titleCase(row.skill)} · {fmt(row.percent)} %</Text>
      {row.referenceKg!==null?<Text style={{color:p.muted,lineHeight:20}}>
        Part relative : {fmt(row.percent)} ÷ {fmt(d.primaryPercent)}. Pondération musculaire : {fmt(d.primaryReferenceKg!)} ÷ {fmt(row.referenceKg)}.
      </Text>:null}
      <Text style={{color:p.accent,fontWeight:'800',lineHeight:21}}>{d.weighted
        ?`${fmt(d.baseXp)} × (${fmt(row.percent)} ÷ ${fmt(d.primaryPercent)}) × (${fmt(d.primaryReferenceKg!)} ÷ ${fmt(row.referenceKg!)}) = ${fmt(row.xp)} XP`
        :`${fmt(d.baseXp)} × ${fmt(row.percent)} % = ${fmt(row.xp)} XP`}</Text>
    </View>)}
    <Text style={{color:p.secondary,fontWeight:'900',fontSize:17}}>Total Musculation : +{fmt(d.domainXp)} XP</Text>
    <Text style={{color:p.muted,fontSize:12,lineHeight:19}}>{d.weighted
      ?'Le domaine reçoit la somme des XP des muscles, arrondies au centième. Les muscles secondaires restent différents selon l’exercice : un mouvement composé peut donc donner plus d’XP au total qu’un exercice isolé.'
      :'Le total du domaine correspond à la base temporelle. Les parts sont arrondies au centième.'} Les calculs utilisent les coefficients exacts ; les valeurs affichées sont arrondies. Les succès s’ajoutent au domaine uniquement. Cet exemple ne crée aucune saisie.</Text>
  </View>;
}
