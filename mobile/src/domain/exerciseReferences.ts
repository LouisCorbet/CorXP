/** Estimated game calibration, not a measured prediction of an individual's strength. */
export const CALIBRATION_PROFILE={benchPress10RmKg:100,bodyweightKg:70} as const;
export const LOAD_CONVENTIONS={
  bar:'Charge totale, barre comprise',
  dumbbell:'Poids d’un seul haltère',
  cable:'Poids affiché sur une pile, par côté',
  machine:'Charge indiquée ou chargée sur la machine',
  single:'Charge unique tenue à deux mains',
  external:'Charge ajoutée totale, hors poids du corps',
  bodyweight:'Charge effective : fraction du poids du corps + lest'
} as const;
export type LoadConvention=keyof typeof LOAD_CONVENTIONS;
export type ExerciseReference={unit:'kg';value:number;convention:LoadConvention;repetitions:number}|{unit:'seconds';value:number};
export function loadReference(value:number,convention:LoadConvention,repetitions:number):ExerciseReference{
  if(!Number.isFinite(value)||value<=0||!Object.hasOwn(LOAD_CONVENTIONS,convention))throw new RangeError('Référence de charge invalide');
  if(!Number.isSafeInteger(repetitions)||repetitions<1)throw new RangeError('Répétitions de référence invalides');
  return {unit:'kg',value,convention,repetitions};
}
export function durationReference(value:number):ExerciseReference{
  if(!Number.isFinite(value)||value<=0)throw new RangeError('Référence de durée invalide');
  return {unit:'seconds',value};
}
export function validateExerciseReference(kind:string,reference:ExerciseReference):void{
  if(!reference||!Number.isFinite(reference.value)||reference.value<=0)throw new RangeError('Chaque exercice doit avoir une référence positive');
  if(kind==='weighted'||kind==='bodyweight'){
    if(reference.unit!=='kg'||!Object.hasOwn(LOAD_CONVENTIONS,reference.convention))throw new RangeError('Référence en kg obligatoire pour cet exercice');
    if(!Number.isSafeInteger(reference.repetitions)||reference.repetitions<1)throw new RangeError('Répétitions de référence obligatoires');
    if((kind==='bodyweight')!==(reference.convention==='bodyweight'))throw new RangeError('Convention de poids du corps incohérente');
  }else if(kind==='timed'||kind==='cardio'){
    if(reference.unit!=='seconds')throw new RangeError('Référence en secondes obligatoire pour cet exercice');
  }else throw new RangeError('Type d’exercice inconnu');
}
