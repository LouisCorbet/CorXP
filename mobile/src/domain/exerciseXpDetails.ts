import { calculateEntry, type EntryExercise } from './activity';
import type { Exercise } from './exercises';
import { effectiveBodyweightKg, INTENSITY, MUSCLE_REFERENCE_KG, REFERENCE_TOTAL_KG, type Muscle, type Skill } from './musculation';

/** A concrete example, calculated by the same engine as saved entries. */
export function exerciseXpDetails(exercise:Exercise,bodyweightKg:number){
  const weighted=exercise.kind==='weighted'||exercise.kind==='bodyweight';
  const repetitions=10,minutes=1,intensity='medium' as const;
  const fraction=exercise.bodyweightFraction??1;
  const weightKg=exercise.kind==='bodyweight'?effectiveBodyweightKg(bodyweightKg,fraction):50;
  const item:EntryExercise={id:'example-item',exerciseId:exercise.id,sets:weighted
    ?[{id:'example-set',reps:repetitions,weightKg:exercise.kind==='bodyweight'?0:weightKg}]
    :[{id:'example-set',seconds:minutes*60,...(exercise.kind==='cardio'?{intensity}:{})}]};
  const result=calculateEntry({id:'example',createdAt:'',localDay:'',bodyweightKg,items:[item]});
  const baseXp=weighted?weightKg*repetitions/100:100*minutes*(exercise.kind==='cardio'?INTENSITY[intensity]:1);
  const rows=Object.entries(exercise.contributions).map(([skill,percent])=>{
    const referenceKg=weighted?MUSCLE_REFERENCE_KG[skill as Muscle]:null;
    return {skill:skill as Skill,percent:percent!,referenceKg,
      multiplier:referenceKg===null?1:REFERENCE_TOTAL_KG/referenceKg,
      xp:result.skills[skill as Skill]??0};
  });
  return {weighted,repetitions,minutes,intensity,fraction,weightKg,baseXp,rows,
    domainXp:result.domainXp,referenceTotalKg:REFERENCE_TOTAL_KG};
}
