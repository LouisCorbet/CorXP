import React from 'react';
import { Text, View } from 'react-native';
import type { Exercise } from '../domain/exercises';
import { exerciseXpDetails } from '../domain/exerciseXpDetails';
import { type UiPalette, titleCase } from './ExercisePicker';

const fmt=(n:number,digits=2)=>n.toLocaleString('fr-FR',{maximumFractionDigits:digits});
export function ExerciseXpDetails({exercise,bodyweightKg,p}:{exercise:Exercise;bodyweightKg:number;p:UiPalette}){
  const d=exerciseXpDetails(exercise,bodyweightKg);
  return <View style={{marginTop:22,gap:10}}>
    <Text style={{color:p.text,fontWeight:'900',fontSize:19}}>Comment sont calculées les XP ?</Text>
    <Text style={{color:p.text,lineHeight:21}}>{d.weighted
      ?'Pour chaque muscle : (charge effective × répétitions ÷ 100) × part de l’exercice × coefficient du muscle.'
      :'Les XP dépendent de la durée, puis sont réparties entre les compétences selon les pourcentages ci-dessus. Aucune pondération par poids de référence n’est appliquée.'}</Text>
    {d.weighted?<Text style={{color:p.muted,lineHeight:21}}>
      Le coefficient vaut {fmt(d.referenceTotalKg)} kg ÷ le poids de référence du muscle. Ces poids sont des références d’équilibrage du jeu : un muscle avec une référence plus faible reçoit un coefficient plus élevé. Ce ne sont pas les masses réelles de tes muscles.
    </Text>:exercise.kind==='cardio'?<Text style={{color:p.muted,lineHeight:21}}>
      Base cardio : 100 XP par minute × intensité (basse × 0,5 ; moyenne × 1 ; haute × 1,5).
    </Text>:<Text style={{color:p.muted,lineHeight:21}}>Base des exercices chronométrés : 100 XP par minute.</Text>}
    <View style={{backgroundColor:p.raised,borderRadius:14,padding:13,gap:7}}>
      <Text style={{color:p.text,fontWeight:'800'}}>Exemple pour une série</Text>
      <Text style={{color:p.text,lineHeight:21}}>{d.weighted
        ?exercise.kind==='bodyweight'
          ?`${d.repetitions} répétitions avec ton poids de profil (${fmt(bodyweightKg)} kg), sans lest.`
          :`${d.repetitions} répétitions à ${fmt(d.weightKg)} kg.`
        :`${d.minutes} minute${exercise.kind==='cardio'?' à intensité moyenne':''}.`}</Text>
      {exercise.kind==='bodyweight'?<Text style={{color:p.muted,lineHeight:21}}>
        Charge effective = poids du profil × fraction mobilisée + lest. Ici : {fmt(bodyweightKg)} × {fmt(d.fraction*100)} % + 0 = {fmt(d.weightKg)} kg.
      </Text>:null}
      <Text style={{color:p.accent,fontWeight:'800'}}>{d.weighted
        ?`Base = ${fmt(d.weightKg)} × ${d.repetitions} ÷ 100 = ${fmt(d.baseXp)} XP`
        :`Base = 100 × ${d.minutes}${exercise.kind==='cardio'?' × 1':''} = ${fmt(d.baseXp)} XP`}</Text>
    </View>
    {d.rows.map(row=><View key={row.skill} style={{borderBottomWidth:1,borderColor:p.line,paddingVertical:9,gap:5}}>
      <Text style={{color:p.text,fontWeight:'800'}}>{titleCase(row.skill)} · {fmt(row.percent)} %</Text>
      {row.referenceKg!==null?<Text style={{color:p.muted,lineHeight:20}}>
        Référence : {fmt(row.referenceKg)} kg · coefficient = {fmt(d.referenceTotalKg)} ÷ {fmt(row.referenceKg)} ≈ {fmt(row.multiplier,4)}
      </Text>:null}
      <Text style={{color:p.accent,fontWeight:'800',lineHeight:21}}>{fmt(d.baseXp)} × {fmt(row.percent)} %{row.referenceKg!==null?` × (${fmt(d.referenceTotalKg)} ÷ ${fmt(row.referenceKg)})`:''} = {fmt(row.xp)} XP</Text>
    </View>)}
    <Text style={{color:p.secondary,fontWeight:'900',fontSize:17}}>Total Musculation : +{fmt(d.domainXp)} XP</Text>
    <Text style={{color:p.muted,fontSize:12,lineHeight:19}}>{d.weighted
      ?'Le total du domaine est la somme des XP des muscles, arrondies au centième. Le calcul conserve le coefficient exact avant cet arrondi.'
      :'Le total du domaine correspond à la base temporelle. Chaque part est arrondie au centième ; leur somme peut donc différer de ce total de quelques centièmes.'} Les récompenses de succès s’ajoutent séparément au domaine, sans augmenter les XP des muscles. Cet exemple ne crée aucune saisie.</Text>
  </View>;
}
