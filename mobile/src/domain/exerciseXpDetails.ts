import { calculateEntry, type EntryExercise } from './activity';
import type { Exercise } from './exercises';
import { effectiveBodyweightKg, INTENSITY, MUSCLE_REFERENCE_KG, REFERENCE_TOTAL_KG, type Muscle, type Skill } from './musculation';

/** Examples always use the production calculation, with the exercise's own calibration. */
export function exerciseXpDetails(exercise:Exercise,bodyweightKg:number){
  const weighted=exercise.reference.unit==='kg';
  const repetitions=10,intensity='medium' as const;
  const fraction=exercise.bodyweightFraction??1;
  const weightKg=exercise.kind==='bodyweight'?effectiveBodyweightKg(bodyweightKg,fraction):exercise.reference.value;
  const seconds=weighted?60:exercise.reference.value;
  const minutes=seconds/60;
  const primaryPercent=exercise.contributions[exercise.dominant]!;
  const primaryReferenceKg=weighted?MUSCLE_REFERENCE_KG[exercise.dominant as Muscle]:null;
  const item:EntryExercise={id:'example-item',exerciseId:exercise.id,sets:weighted
    ?[{id:'example-set',reps:repetitions,weightKg:exercise.kind==='bodyweight'?0:weightKg}]
    :[{id:'example-set',seconds,...(exercise.kind==='cardio'?{intensity}:{})}]};
  const result=calculateEntry({id:'example',createdAt:'',localDay:'',bodyweightKg,items:[item]});
  const relativeLoad=weighted?weightKg/exercise.reference.value:1;
  // Common primary XP at 100% of the exercise reference; old muscle weights still balance secondary muscles.
  const baseXp=weighted?relativeLoad*repetitions*REFERENCE_TOTAL_KG/100:100*(exercise.kind==='cardio'?INTENSITY[intensity]:1);
  const rows=Object.entries(exercise.contributions).map(([skill,percent])=>{
    const referenceKg=weighted?MUSCLE_REFERENCE_KG[skill as Muscle]:null;
    const shareRatio=weighted?percent!/primaryPercent:percent!/100;
    const muscleMultiplier=weighted?primaryReferenceKg!/referenceKg!:1;
    return {skill:skill as Skill,percent:percent!,referenceKg,shareRatio,muscleMultiplier,
      multiplier:weighted?shareRatio*muscleMultiplier:percent!/100,xp:result.skills[skill as Skill]??0};
  });
  return {weighted,repetitions,minutes,intensity,fraction,weightKg,baseXp,rows,relativeLoad,
    primaryPercent,primaryReferenceKg,exerciseReference:exercise.reference,
    domainXp:result.domainXp,referenceTotalKg:REFERENCE_TOTAL_KG};
}
