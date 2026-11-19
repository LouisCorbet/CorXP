/** Gameplay calibration values; never inferred from pulley count or a user's personal 10RM. */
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
export type ExerciseReference={unit:'kg';value:number;convention:LoadConvention}|{unit:'seconds';value:number};
export function loadReference(value:number,convention:LoadConvention):ExerciseReference{
  if(!Number.isFinite(value)||value<=0||!Object.hasOwn(LOAD_CONVENTIONS,convention))throw new RangeError('Référence de charge invalide');
  return {unit:'kg',value,convention};
}
export function durationReference(value:number):ExerciseReference{
  if(!Number.isFinite(value)||value<=0)throw new RangeError('Référence de durée invalide');
  return {unit:'seconds',value};
}
export function validateExerciseReference(kind:string,reference:ExerciseReference):void{
  if(!reference||!Number.isFinite(reference.value)||reference.value<=0)throw new RangeError('Chaque exercice doit avoir une référence positive');
  if(kind==='weighted'||kind==='bodyweight'){
    if(reference.unit!=='kg'||!Object.hasOwn(LOAD_CONVENTIONS,reference.convention))throw new RangeError('Référence en kg obligatoire pour cet exercice');
    if((kind==='bodyweight')!==(reference.convention==='bodyweight'))throw new RangeError('Convention de poids du corps incohérente');
  }else if(kind==='timed'||kind==='cardio'){
    if(reference.unit!=='seconds')throw new RangeError('Référence en secondes obligatoire pour cet exercice');
  }else throw new RangeError('Type d’exercice inconnu');
}
