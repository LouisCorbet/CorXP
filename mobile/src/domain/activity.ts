import {replayXp,type Gain,type Loss,type Period} from './inactivity';
import type { ColorMode, Theme } from './themes';
import { challengeMultiplier, type ChallengeBonus } from './challenges';
import { EXERCISES, getExercise } from './exercises';
import { addAchievementReward, effectiveBodyweightKg, progressFromTotalXp, xpForCardio, xpForWeightedSet, distributePracticeXp, type Skill, type XpBreakdown } from './musculation';

export type StrengthSet = { id: string; reps: number; weightKg: number };
export type TimedSet = { id: string; seconds: number; intensity?: 'low'|'medium'|'high' };
export type EntryExercise = { id: string; exerciseId: string; sets: (StrengthSet|TimedSet)[] };
export type ActivityEntry = {
  id: string; createdAt: string; localDay: string; templateId?:string; bodyweightKg: number; items: EntryExercise[];
};
export type StoredProfile = { name: string; weightKg: number; avatar: string; theme: Theme; colorMode: ColorMode; favorites: string[] };
export type Achievement = {
  id:string; title:string; description:string; tier:'bronze'|'argent'|'or'|'platine'|'emeraude'|'saphir'|'rubis'|'diamant';
  rewardXp:number; category:'regularite'|'performance'|'volume'|'variete'|'cardio';
  target:number; metric:string; exerciseId?:string;
};
export const ACHIEVEMENTS: readonly Achievement[] = [
  {id:'first',title:'Premiers pas',description:'Enregistrer une première saisie',tier:'bronze',rewardXp:100,category:'regularite',target:1,metric:'entries'},
  ...([['bronze',10,250],['argent',50,750],['or',100,1800],['platine',250,4500],['diamant',500,10000]] as const).map(([tier,target,rewardXp])=>({
    id:`regularite-${tier}`,title:`Assiduité ${tier}`,description:`${target} jours différents d’activité`,tier,rewardXp,category:'regularite' as const,target,metric:'days'
  })),
  ...([['bronze',10000,200],['argent',100000,800],['or',500000,2400],['saphir',1000000,5500],['diamant',5000000,16000]] as const).map(([tier,target,rewardXp])=>({
    id:`volume-${tier}`,title:`Colosse ${tier}`,description:`${target.toLocaleString('fr-FR')} kg de volume cumulé`,tier,rewardXp,category:'volume' as const,target,metric:'kg'
  })),
  ...([['bronze',50,250],['argent',75,600],['or',100,1500],['platine',120,3000],['rubis',140,5000],['diamant',160,8500]] as const).map(([tier,target,rewardXp])=>({
    id:`dc-${tier}`,title:`Pectoraux ${tier}`,description:`Développé couché barre à ${target} kg`,tier,rewardXp,category:'performance' as const,target,metric:'maxKg',exerciseId:'dc-barre'
  })),
  ...([['bronze',20,200],['argent',40,600],['or',60,1500],['rubis',80,3500],['diamant',100,7000]] as const).map(([tier,target,rewardXp])=>({
    id:`pompes-${tier}`,title:`Pompes ${tier}`,description:`${target} pompes en une série`,tier,rewardXp,category:'performance' as const,target,metric:'maxReps',exerciseId:'pompes'
  })),
  ...([['bronze',60,250],['argent',100,700],['or',140,1600],['platine',180,3500],['diamant',220,7500]] as const).map(([tier,target,rewardXp])=>({
    id:`squat-${tier}`,title:`Jambes ${tier}`,description:`Squat barre à ${target} kg`,tier,rewardXp,category:'performance' as const,target,metric:'maxKg',exerciseId:'squat-barre'
  })),
  {id:'polyvalent',title:'Explorateur émeraude',description:'Pratiquer 10 exercices différents',tier:'emeraude',rewardXp:1000,category:'variete',target:10,metric:'unique'},
  {id:'cardio-1000',title:'Souffle de saphir',description:'Totaliser 1 000 minutes de cardio',tier:'saphir',rewardXp:3500,category:'cardio',target:1000,metric:'minutes'}
];

export const CHALLENGE_ACHIEVEMENTS: readonly Achievement[] = [
  {id:'challenge-first',title:'Défi accepté',description:'Réussir un premier défi',tier:'bronze',rewardXp:100,category:'regularite',target:1,metric:'challenges'},
  {id:'challenge-daily-10',title:'Une journée bien remplie',description:'Réussir 10 défis de 24 h',tier:'argent',rewardXp:500,category:'regularite',target:10,metric:'challenges-daily'},
  {id:'challenge-weekly-5',title:'Ça devient une habitude',description:'Réussir 5 défis hebdomadaires',tier:'or',rewardXp:1000,category:'regularite',target:5,metric:'challenges-weekly'},
  {id:'challenge-all-50',title:'Le défi, c’est le métier',description:'Réussir 50 défis',tier:'platine',rewardXp:2500,category:'regularite',target:50,metric:'challenges'},
];

const cents = (n:number)=>Math.round(n*100)/100;
export function isTimedSet(s:StrengthSet|TimedSet):s is TimedSet { return 'seconds' in s; }
export function localCalendarDay(d:Date):string {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
export function calculateEntry(entry:ActivityEntry):XpBreakdown {
  if(!Number.isFinite(entry.bodyweightKg)||entry.bodyweightKg<=0)throw new RangeError('Poids du profil invalide');
  const skills:Partial<Record<Skill,number>>={};
  let domainXp=0;
  for(const item of entry.items) {
    const exercise=getExercise(item.exerciseId);
    if(!exercise)throw new RangeError('Exercice inconnu : '+item.exerciseId);
    for(const set of item.sets){
      let xp:XpBreakdown;
      if(exercise.kind==='weighted'||exercise.kind==='bodyweight'){
        if(isTimedSet(set))throw new RangeError('Une série de force requiert poids et répétitions');
        const weight=exercise.kind==='bodyweight'
          ?effectiveBodyweightKg(entry.bodyweightKg,exercise.bodyweightFraction??1,set.weightKg)
          :set.weightKg;
        if(exercise.reference.unit!=='kg')throw new RangeError('Charge de référence manquante');
        xp=xpForWeightedSet(weight,set.reps,exercise.contributions,exercise.reference.value,exercise.reference.repetitions);
      }else{
        if(!isTimedSet(set)||!Number.isFinite(set.seconds)||set.seconds<=0)throw new RangeError('Durée invalide');
        if(exercise.reference.unit!=='seconds')throw new RangeError('Durée de référence manquante');
        const minutes=set.seconds/exercise.reference.value;
        if(exercise.kind==='cardio') xp=xpForCardio(minutes,set.intensity??'medium',exercise.contributions);
        else {
          // 100 XP par durée de référence, sans charge fictive pour un exercice saisi en temps.
          const base=cents(100*minutes);
          xp=distributePracticeXp(base,exercise.contributions);
        }
      }
      domainXp+=xp.domainXp;
      for(const [skill,value] of Object.entries(xp.skills)) skills[skill as Skill]=(skills[skill as Skill]??0)+(value??0);
    }
  }
  for(const skill of Object.keys(skills) as Skill[])skills[skill]=cents(skills[skill]??0);
  return { domainXp:cents(domainXp),skills };
}
export type AchievementUnlock = { id:string; at:string; entryId?:string; rewardXp:number };
export type Performance = { exerciseId:string; reps:number; weightKg:number; date:string; entryId:string };
export type TimedRecord = {exerciseId:string;seconds:number;date:string;entryId:string;intensity?:'low'|'medium'|'high'};
export type Summary = {
  losses?:Loss[]; domainXp:number; skills:Partial<Record<Skill,number>>; unlocks:AchievementUnlock[];
  records:Performance[]; timedRecords:TimedRecord[]; entriesWithXp:{entry:ActivityEntry;practiceXp:number;achievementXp:number}[];
  totalVolumeKg:number; totalCardioMinutes:number; challengeCounts?: Record<string,number>;
};
export function calculateSummary(entries:readonly ActivityEntry[],bonuses:readonly ChallengeBonus[]=[],period?:Period):Summary {
  const gains:Gain[]=[];
  const sorted=[...entries].sort((a,b)=>a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id));
  const skills:Partial<Record<Skill,number>>={}, unlocks:AchievementUnlock[]=[];
  const best=new Map<string,Performance>(),bestTimed=new Map<string,TimedRecord>(),seen=new Set<string>(),days=new Set<string>(),maxWeights=new Map<string,number>(),maxReps=new Map<string,number>();
  let totalVolumeKg=0,totalCardioMinutes=0,domainXp=0;
  const entriesWithXp:Summary['entriesWithXp']=[];
  for(const entry of sorted){
    days.add(entry.localDay);
    const basePractice=calculateEntry(entry);
    const multiplier=challengeMultiplier(Date.parse(entry.createdAt),bonuses);
    const practice=multiplier===1||basePractice.domainXp===0?basePractice:distributePracticeXp(
      basePractice.domainXp*multiplier,
      Object.fromEntries(Object.entries(basePractice.skills).map(([skill,xp])=>[skill,(xp??0)/basePractice.domainXp*100])),
      true
    );
    for(const [skill, xp] of Object.entries(practice.skills))skills[skill as Skill]=cents((skills[skill as Skill]??0)+(xp??0));
    for(const item of entry.items){
      const ex=getExercise(item.exerciseId)!;
      seen.add(item.exerciseId);
      for(const set of item.sets){
        if(isTimedSet(set)){
          if(ex.kind==='cardio')totalCardioMinutes+=set.seconds/60;
          const prior=bestTimed.get(ex.id);
          if(!prior||set.seconds>prior.seconds)bestTimed.set(ex.id,{exerciseId:ex.id,seconds:set.seconds,date:entry.localDay,entryId:entry.id,...(set.intensity?{intensity:set.intensity}:{})});
          continue;
        }
        const effective=ex.kind==='bodyweight'?effectiveBodyweightKg(entry.bodyweightKg,ex.bodyweightFraction??1,set.weightKg):set.weightKg;
        totalVolumeKg+=effective*set.reps;
        maxWeights.set(ex.id,Math.max(maxWeights.get(ex.id)??0,effective));
        maxReps.set(ex.id,Math.max(maxReps.get(ex.id)??0,set.reps));
        const key=`${ex.id}/${set.reps}`, previous=best.get(key);
        if(!previous||effective>previous.weightKg) best.set(key,{exerciseId:ex.id,reps:set.reps,weightKg:effective,date:entry.localDay,entryId:entry.id});
      }
    }
    const metric=(a:Achievement)=>{
      if(a.metric==='entries')return sorted.indexOf(entry)+1;
      if(a.metric==='days')return days.size;
      if(a.metric==='kg')return totalVolumeKg;
      if(a.metric==='unique')return seen.size;
      if(a.metric==='minutes')return totalCardioMinutes;
      if(a.metric==='maxKg')return maxWeights.get(a.exerciseId??'')??0;
      if(a.metric==='maxReps')return maxReps.get(a.exerciseId??'')??0;
      return 0;
    };
    let achievementXp=0;
    for(const a of ACHIEVEMENTS){
      if(unlocks.some(unlock=>unlock.id===a.id))continue;
      if(metric(a)>=a.target){
        unlocks.push({id:a.id,at:entry.createdAt,entryId:entry.id,rewardXp:a.rewardXp});
        achievementXp+=a.rewardXp;
      }
    }
    domainXp=cents(domainXp+practice.domainXp+achievementXp);
    if(period)gains.push({day:entry.localDay,xp:practice.domainXp+achievementXp,skills:practice.skills});
    entriesWithXp.push({entry,practiceXp:practice.domainXp,achievementXp});
  }
  const completed=[...bonuses].sort((a,b)=>(a.completedAt??a.startsAt)-(b.completedAt??b.startsAt));
  const challengeCounts:Record<string,number>={};
  for(const achievement of CHALLENGE_ACHIEVEMENTS){
    const matching=completed.filter(bonus=>achievement.metric==='challenges'||achievement.metric===`challenges-${bonus.cadence}`);
    challengeCounts[achievement.metric]=matching.length;
    const milestone=matching[achievement.target-1];
    if(!milestone)continue;
    unlocks.push({id:achievement.id,at:new Date(milestone.completedAt??milestone.startsAt).toISOString(),rewardXp:achievement.rewardXp});
    if(period)gains.push({day:localCalendarDay(new Date(milestone.completedAt??milestone.startsAt)),xp:achievement.rewardXp});
    domainXp=cents(domainXp+achievement.rewardXp);
  }
  return {...(period?replayXp(gains,period):{domainXp,skills}),unlocks,challengeCounts,records:[...best.values()],timedRecords:[...bestTimed.values()],entriesWithXp,totalVolumeKg:cents(totalVolumeKg),totalCardioMinutes:cents(totalCardioMinutes)};
}
export type DaySession={day:string;entries:ActivityEntry[];xp:number;practiceXp:number;achievementXp:number;sets:number;exercises:number};
export function groupSessions(summary:Summary):DaySession[]{
  const map=new Map<string,DaySession>();
  for(const {entry,practiceXp,achievementXp} of summary.entriesWithXp){
    const session=map.get(entry.localDay)??{day:entry.localDay,entries:[],xp:0,practiceXp:0,achievementXp:0,sets:0,exercises:0};
    session.entries.push(entry);
    session.practiceXp=cents(session.practiceXp+practiceXp);
    session.achievementXp=cents(session.achievementXp+achievementXp);
    session.xp=cents(session.xp+practiceXp+achievementXp);
    session.exercises+=entry.items.length;
    session.sets+=entry.items.reduce((n,item)=>n+item.sets.length,0);
    map.set(entry.localDay,session);
  }
  return [...map.values()].sort((a,b)=>b.day.localeCompare(a.day));
}
export function nextLevelSummary(summary:Summary){ return progressFromTotalXp(summary.domainXp); }
export function newId():string { return `${Date.now()}-${Math.random().toString(36).slice(2,11)}`; }

