import { calculateEntry, type EntryExercise } from './activity';
import type { Exercise } from './exercises';
import { effectiveBodyweightKg, type Skill } from './musculation';

/** All examples use the same engine and rounded proportional allocation as saved entries. */
export function exerciseXpDetails(exercise:Exercise,bodyweightKg:number){
  const reference=exercise.reference,weighted=reference.unit==='kg';
  const repetitions=weighted?reference.repetitions:10,intensity='medium' as const;
  const fraction=exercise.bodyweightFraction??1;
  const weightKg=exercise.kind==='bodyweight'?effectiveBodyweightKg(bodyweightKg,fraction):reference.value;
  const seconds=weighted?60:reference.value;
  const item:EntryExercise={id:'example-item',exerciseId:exercise.id,sets:weighted
    ?[{id:'example-set',reps:repetitions,weightKg:exercise.kind==='bodyweight'?0:weightKg}]
    :[{id:'example-set',seconds,...(exercise.kind==='cardio'?{intensity}:{})}]};
  const result=calculateEntry({id:'example',createdAt:'',localDay:'',bodyweightKg,items:[item]});
  const rows=Object.entries(exercise.contributions).map(([skill,percent])=>{
    const xp=result.skills[skill as Skill]??0;
    return {skill:skill as Skill,percent:percent!,xp,
      roundingAdjusted:Math.abs(xp-Math.round(result.domainXp*percent!)/100)>0.001};
  });
  return {weighted,repetitions,minutes:seconds/60,intensity,fraction,weightKg,rows,
    referenceRepetitions:weighted?reference.repetitions:null,exerciseReference:reference,domainXp:result.domainXp};
}
