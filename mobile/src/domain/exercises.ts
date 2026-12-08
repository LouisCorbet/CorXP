import { loadReference, durationReference, validateExerciseReference, type ExerciseReference } from './exerciseReferences';
import type { Contribution, Muscle } from './musculation';

export type ExerciseKind = 'weighted' | 'bodyweight' | 'timed' | 'cardio';
export type Exercise = Readonly<{
  id: string;
  name: string;
  kind: ExerciseKind;
  reference: ExerciseReference;
  contributions: Contribution; // percentages summing to 100
  dominant: Muscle | 'cardio';
  bodyweightFraction?: number;
  description: string;
  illustrationKey: string; // symbolic vector icon fallback until illustrated assets are added
}>;
type Def = [id: string, name: string, distribution: Contribution, reference: ExerciseReference, kind?: ExerciseKind, fraction?: number];
const definitions: Def[] = [
  ['dc-barre','Développé couché barre',{pectoraux:70,triceps:20,epaules:10},loadReference(100,'bar',10)],
  ['dc-halteres','Développé couché haltères',{pectoraux:70,triceps:15,epaules:15},loadReference(40,'dumbbell',10)],
  ['dc-incline','Développé incliné barre',{pectoraux:60,epaules:25,triceps:15},loadReference(80,'bar',10)],
  ['dc-incline-halteres','Développé incliné haltères',{pectoraux:65,epaules:25,triceps:10},loadReference(32.5,'dumbbell',10)],
  ['dc-decline','Développé décliné',{pectoraux:75,triceps:20,epaules:5},loadReference(105,'bar',10)],
  ['fly-halteres','Écartés haltères',{pectoraux:90,epaules:10},loadReference(17.5,'dumbbell',10)],
  ['fly-machine','Fly',{pectoraux:95,epaules:5},loadReference(30,'machine',10)],
  ['ecartes-poulie','Écartés poulie',{pectoraux:90,epaules:10},loadReference(15,'cable',10)],
  ['developpe-poulie','Développé à la poulie',{pectoraux:65,triceps:20,epaules:15},loadReference(27.5,'cable',10)],
  ['dc-machine','Développé couché machine',{pectoraux:70,triceps:20,epaules:10},loadReference(80,'machine',10)],
  ['dc-convergente','Développé machine convergente',{pectoraux:75,triceps:15,epaules:10},loadReference(80,'machine',10)],
  ['pec-deck','Pec deck',{pectoraux:95,epaules:5},loadReference(30,'machine',10)],
  ['pompes','Pompes',{pectoraux:60,triceps:25,epaules:15},loadReference(70,'bodyweight',10),'bodyweight',0.60],
  ['tractions-pronation','Tractions pronation',{dorsaux:70,biceps:20,avant_bras:10},loadReference(90,'bodyweight',10),'bodyweight',1],
  ['tractions-supination','Tractions supination',{dorsaux:55,biceps:35,avant_bras:10},loadReference(95,'bodyweight',10),'bodyweight',1],
  ['tirage-vertical','Tirage vertical',{dorsaux:75,biceps:20,avant_bras:5},loadReference(80,'machine',10)],
  ['tirage-horizontal','Tirage horizontal',{dorsaux:70,biceps:20,trapezes:10},loadReference(80,'machine',10)],
  ['rowing-barre','Rowing barre',{dorsaux:55,trapezes:20,biceps:15,lombaires:10},loadReference(90,'bar',10)],
  ['rowing-haltere','Rowing haltère',{dorsaux:65,biceps:20,trapezes:15},loadReference(40,'dumbbell',10)],
  ['rowing-machine','Rowing machine',{dorsaux:65,trapezes:20,biceps:15},loadReference(80,'machine',10)],
  ['pullover-poulie','Pullover poulie',{dorsaux:90,triceps:10},loadReference(40,'machine',10)],
  ['shrugs-halteres','Shrugs',{trapezes:90,avant_bras:10},loadReference(45,'dumbbell',10)],
  ['tirage-menton','Tirage menton',{epaules:55,trapezes:40,biceps:5},loadReference(40,'bar',10)],
  ['dm-barre','Développé militaire barre',{epaules:70,triceps:25,trapezes:5},loadReference(55,'bar',10)],
  ['dm-halteres','Développé militaire haltères',{epaules:70,triceps:25,trapezes:5},loadReference(25,'dumbbell',10)],
  ['dm-machine','Développé militaire machine',{epaules:75,triceps:25},loadReference(55,'machine',10)],
  ['elevations-laterales-halteres','Élévations latérales haltères',{epaules:90,trapezes:10},loadReference(12.5,'dumbbell',10)],
  ['elevations-laterales-poulie','Élévations latérales poulie',{epaules:90,trapezes:10},loadReference(7.5,'cable',10)],
  ['elevations-frontales-halteres','Élévations frontales haltères',{epaules:90,pectoraux:10},loadReference(12.5,'dumbbell',10)],
  ['reverse-fly','Reverse Fly',{epaules:75,trapezes:25},loadReference(45,'machine',10)],
  ['oiseau-halteres','Oiseau haltères',{epaules:75,trapezes:25},loadReference(10,'dumbbell',10)],
  ['face-pull','Face pull',{epaules:55,trapezes:45},loadReference(30,'machine',10)],
  ['curl-barre','Curl barre',{biceps:90,avant_bras:10},loadReference(40,'bar',10)],
  ['curl-halteres','Curl haltères',{biceps:90,avant_bras:10},loadReference(17.5,'dumbbell',10)],
  ['curl-pupitre','Curl pupitre',{biceps:95,avant_bras:5},loadReference(32.5,'bar',10)],
  ['extension-triceps-poulie','Extension triceps poulie',{triceps:95,epaules:5},loadReference(45,'machine',10)],
  ['extension-triceps-haute','Extension triceps au-dessus de la tête',{triceps:95,epaules:5},loadReference(30,'single',10)],
  ['dips','Dips',{triceps:55,pectoraux:35,epaules:10},loadReference(93,'bodyweight',10),'bodyweight',0.9],
  ['dc-prise-serree','Développé couché prise serrée',{triceps:60,pectoraux:30,epaules:10},loadReference(80,'bar',10)],
  ['flexion-poignets','Flexion des poignets',{avant_bras:100},loadReference(30,'bar',10)],
  ['extension-poignets','Extension des poignets',{avant_bras:100},loadReference(15,'bar',10)],
  ['farmer-walk','Farmer walk',{avant_bras:45,trapezes:35,abdominaux:10,obliques:10},durationReference(60),'timed'],
  ['crunch','Crunch',{abdominaux:100},loadReference(24,'bodyweight',10),'bodyweight',0.20],
  ['crunch-poulie','Crunch à la poulie',{abdominaux:95,obliques:5},loadReference(45,'machine',10)],
  ['releves-jambes','Relevés de jambes',{abdominaux:90,obliques:10},loadReference(26,'bodyweight',10),'bodyweight',0.3],
  ['gainage-planche','Gainage planche',{abdominaux:60,obliques:20,epaules:20},durationReference(60),'timed'],
  ['russian-twist','Russian twist',{obliques:75,abdominaux:25},loadReference(24,'bodyweight',10),'bodyweight',0.2],
  ['gainage-lateral','Gainage latéral',{obliques:80,abdominaux:20},durationReference(60),'timed'],
  ['extensions-lombaires','Extensions lombaires',{lombaires:50,fessiers:30,ischio_jambiers:20},loadReference(25,'external',10)],
  ['good-morning','Good morning',{ischio_jambiers:45,fessiers:35,lombaires:20},loadReference(55,'bar',10)],
  ['squat-barre','Squat barre',{quadriceps:50,fessiers:30,adducteurs:10,lombaires:10},loadReference(135,'bar',10)],
  ['front-squat','Front squat',{quadriceps:65,fessiers:20,abdominaux:10,lombaires:5},loadReference(105,'bar',10)],
  ['presse-cuisses','Presse à cuisses',{quadriceps:60,fessiers:30,adducteurs:10},loadReference(240,'machine',10)],
  ['hack-squat','Hack squat',{quadriceps:70,fessiers:25,adducteurs:5},loadReference(80,'machine',10)],
  ['leg-extension','Leg extension',{quadriceps:100},loadReference(60,'machine',10)],
  ['fentes-avant','Fentes avant barre',{quadriceps:45,fessiers:45,adducteurs:10},loadReference(55,'bar',10)],
  ['fentes-marchees','Fentes marchées',{quadriceps:45,fessiers:45,adducteurs:10},loadReference(20,'dumbbell',10)],
  ['squat-bulgare','Squat bulgare',{quadriceps:50,fessiers:40,adducteurs:10},loadReference(20,'dumbbell',10)],
  ['sdterre-roumain','Soulevé de terre roumain',{ischio_jambiers:50,fessiers:40,lombaires:10},loadReference(100,'bar',10)],
  ['leg-curl-assis','Leg curl assis',{ischio_jambiers:100},loadReference(55,'machine',10)],
  ['leg-curl-couche','Leg curl couché',{ischio_jambiers:100},loadReference(45,'machine',10)],
  ['nordic-curl','Nordic curl',{ischio_jambiers:90,mollets:10},loadReference(42,'bodyweight',10),'bodyweight',0.6],
  ['hip-thrust','Hip thrust',{fessiers:80,ischio_jambiers:15,quadriceps:5},loadReference(150,'bar',10)],
  ['glute-bridge','Glute bridge',{fessiers:85,ischio_jambiers:15},loadReference(180,'bodyweight',10),'bodyweight',0.5],
  ['kickback-poulie','Kickback poulie',{fessiers:90,ischio_jambiers:10},loadReference(15,'cable',10)],
  ['abduction-machine','Abduction machine',{fessiers:100},loadReference(70,'machine',10)],
  ['adduction-machine','Adduction machine',{adducteurs:100},loadReference(70,'machine',10)],
  ['adduction-poulie','Adduction à la poulie',{adducteurs:100},loadReference(15,'cable',10)],
  ['fentes-laterales','Fentes latérales',{adducteurs:45,fessiers:30,quadriceps:25},loadReference(30,'external',10)],
  ['mollets-debout','Mollets debout',{mollets:100},loadReference(100,'machine',10)],
  ['mollets-presse','Mollets à la presse',{mollets:100},loadReference(140,'machine',10)],
  ['velo','Vélo',{cardio:70,quadriceps:15,fessiers:10,mollets:5},durationReference(60),'cardio'],
  ['velo-appartement','Vélo d’appartement',{cardio:70,quadriceps:15,fessiers:10,mollets:5},durationReference(60),'cardio'],
  ['course','Course à pied',{cardio:60,quadriceps:15,ischio_jambiers:10,mollets:10,fessiers:5},durationReference(60),'cardio'],
  ['tapis','Tapis de course',{cardio:60,quadriceps:15,ischio_jambiers:10,mollets:10,fessiers:5},durationReference(60),'cardio'],
  ['marche','Marche rapide',{cardio:70,quadriceps:10,fessiers:10,mollets:10},durationReference(60),'cardio'],
  ['elliptique','Vélo elliptique',{cardio:70,quadriceps:15,fessiers:10,mollets:5},durationReference(60),'cardio'],
  ['rameur','Rameur',{cardio:60,dorsaux:15,quadriceps:15,biceps:5,fessiers:5},durationReference(60),'cardio'],
  ['stairmaster','Stairmaster',{cardio:65,quadriceps:15,fessiers:15,mollets:5},durationReference(60),'cardio'],
  ['natation','Natation',{cardio:65,dorsaux:15,epaules:10,pectoraux:5,triceps:5},durationReference(60),'cardio'],
  ['corde-sauter','Corde à sauter',{cardio:70,mollets:20,epaules:10},durationReference(60),'cardio'],
  ['hiit','Circuit HIIT',{cardio:80,quadriceps:10,abdominaux:10},durationReference(60),'cardio'],
  ['marche-pente','Marche en pente',{cardio:65,fessiers:15,mollets:10,quadriceps:10},durationReference(60),'cardio']
];
export const EXERCISES: readonly Exercise[] = definitions.map(([id,name,contributions,reference,kind='weighted',bodyweightFraction]) => {
  validateExerciseReference(kind,reference);
  const sorted = Object.entries(contributions).sort((a,b) => b[1]! - a[1]!);
  return {
    id, name, kind, reference, contributions, dominant: sorted[0][0] as Exercise['dominant'],
    ...(bodyweightFraction === undefined ? {} : { bodyweightFraction }),
    description: `Exercice : ${name}. Suivre la technique adaptée et ajuster la charge à ses capacités.`,
    illustrationKey: id
  };
});
export function exercisesForDominantMuscle(muscle: Exercise['dominant']): Exercise[] {
  return EXERCISES.filter(exercise => exercise.dominant === muscle);
}
export function getExercise(id: string): Exercise | undefined {
  return EXERCISES.find(exercise => exercise.id === id);
}

