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
  ['dc-barre','Développé couché barre',{pectoraux:70,triceps:20,epaules:10},loadReference(75,'bar')],
  ['dc-halteres','Développé couché haltères',{pectoraux:70,triceps:15,epaules:15},loadReference(30,'dumbbell')],
  ['dc-incline','Développé incliné barre',{pectoraux:60,epaules:25,triceps:15},loadReference(60,'bar')],
  ['dc-incline-halteres','Développé incliné haltères',{pectoraux:65,epaules:25,triceps:10},loadReference(25,'dumbbell')],
  ['dc-decline','Développé décliné',{pectoraux:75,triceps:20,epaules:5},loadReference(80,'bar')],
  ['fly-halteres','Écartés haltères',{pectoraux:90,epaules:10},loadReference(12.5,'dumbbell')],
  ['fly-machine','Fly',{pectoraux:95,epaules:5},loadReference(25,'machine')],
  ['ecartes-poulie','Écartés poulie',{pectoraux:90,epaules:10},loadReference(10,'cable')],
  ['developpe-poulie','Développé à la poulie',{pectoraux:65,triceps:20,epaules:15},loadReference(20,'cable')],
  ['dc-machine','Développé couché machine',{pectoraux:70,triceps:20,epaules:10},loadReference(60,'machine')],
  ['dc-convergente','Développé machine convergente',{pectoraux:75,triceps:15,epaules:10},loadReference(60,'machine')],
  ['pec-deck','Pec deck',{pectoraux:95,epaules:5},loadReference(25,'machine')],
  ['pompes','Pompes',{pectoraux:60,triceps:25,epaules:15},loadReference(42,'bodyweight'),'bodyweight',0.60],
  ['tractions-pronation','Tractions pronation',{dorsaux:70,biceps:20,avant_bras:10},loadReference(70,'bodyweight'),'bodyweight',1],
  ['tractions-supination','Tractions supination',{dorsaux:55,biceps:35,avant_bras:10},loadReference(70,'bodyweight'),'bodyweight',1],
  ['tirage-vertical','Tirage vertical',{dorsaux:75,biceps:20,avant_bras:5},loadReference(60,'machine')],
  ['tirage-horizontal','Tirage horizontal',{dorsaux:70,biceps:20,trapezes:10},loadReference(60,'machine')],
  ['rowing-barre','Rowing barre',{dorsaux:55,trapezes:20,biceps:15,lombaires:10},loadReference(70,'bar')],
  ['rowing-haltere','Rowing haltère',{dorsaux:65,biceps:20,trapezes:15},loadReference(30,'dumbbell')],
  ['rowing-machine','Rowing machine',{dorsaux:65,trapezes:20,biceps:15},loadReference(60,'machine')],
  ['pullover-poulie','Pullover poulie',{dorsaux:90,triceps:10},loadReference(30,'machine')],
  ['shrugs-halteres','Shrugs',{trapezes:90,avant_bras:10},loadReference(32.5,'dumbbell')],
  ['tirage-menton','Tirage menton',{epaules:55,trapezes:40,biceps:5},loadReference(30,'bar')],
  ['dm-barre','Développé militaire barre',{epaules:70,triceps:25,trapezes:5},loadReference(40,'bar')],
  ['dm-halteres','Développé militaire haltères',{epaules:70,triceps:25,trapezes:5},loadReference(17.5,'dumbbell')],
  ['dm-machine','Développé militaire machine',{epaules:75,triceps:25},loadReference(40,'machine')],
  ['elevations-laterales-halteres','Élévations latérales haltères',{epaules:90,trapezes:10},loadReference(10,'dumbbell')],
  ['elevations-laterales-poulie','Élévations latérales poulie',{epaules:90,trapezes:10},loadReference(5,'cable')],
  ['elevations-frontales-halteres','Élévations frontales haltères',{epaules:90,pectoraux:10},loadReference(10,'dumbbell')],
  ['oiseau-halteres','Oiseau haltères',{epaules:75,trapezes:25},loadReference(8,'dumbbell')],
  ['face-pull','Face pull',{epaules:55,trapezes:45},loadReference(20,'machine')],
  ['curl-barre','Curl barre',{biceps:90,avant_bras:10},loadReference(30,'bar')],
  ['curl-halteres','Curl haltères',{biceps:90,avant_bras:10},loadReference(12.5,'dumbbell')],
  ['curl-pupitre','Curl pupitre',{biceps:95,avant_bras:5},loadReference(25,'bar')],
  ['extension-triceps-poulie','Extension triceps poulie',{triceps:95,epaules:5},loadReference(35,'machine')],
  ['extension-triceps-haute','Extension triceps au-dessus de la tête',{triceps:95,epaules:5},loadReference(20,'single')],
  ['dips','Dips',{triceps:55,pectoraux:35,epaules:10},loadReference(63,'bodyweight'),'bodyweight',0.9],
  ['dc-prise-serree','Développé couché prise serrée',{triceps:60,pectoraux:30,epaules:10},loadReference(60,'bar')],
  ['flexion-poignets','Flexion des poignets',{avant_bras:100},loadReference(25,'bar')],
  ['extension-poignets','Extension des poignets',{avant_bras:100},loadReference(10,'bar')],
  ['farmer-walk','Farmer walk',{avant_bras:45,trapezes:35,abdominaux:10,obliques:10},durationReference(60),'timed'],
  ['crunch','Crunch',{abdominaux:100},loadReference(14,'bodyweight'),'bodyweight',0.20],
  ['crunch-poulie','Crunch à la poulie',{abdominaux:95,obliques:5},loadReference(35,'machine')],
  ['releves-jambes','Relevés de jambes',{abdominaux:90,obliques:10},loadReference(21,'bodyweight'),'bodyweight',0.3],
  ['gainage-planche','Gainage planche',{abdominaux:60,obliques:20,epaules:20},durationReference(60),'timed'],
  ['russian-twist','Russian twist',{obliques:75,abdominaux:25},loadReference(14,'bodyweight'),'bodyweight',0.2],
  ['gainage-lateral','Gainage latéral',{obliques:80,abdominaux:20},durationReference(60),'timed'],
  ['extensions-lombaires','Extensions lombaires',{lombaires:50,fessiers:30,ischio_jambiers:20},loadReference(20,'external')],
  ['good-morning','Good morning',{ischio_jambiers:45,fessiers:35,lombaires:20},loadReference(40,'bar')],
  ['squat-barre','Squat barre',{quadriceps:50,fessiers:30,adducteurs:10,lombaires:10},loadReference(100,'bar')],
  ['front-squat','Front squat',{quadriceps:65,fessiers:20,abdominaux:10,lombaires:5},loadReference(80,'bar')],
  ['presse-cuisses','Presse à cuisses',{quadriceps:60,fessiers:30,adducteurs:10},loadReference(180,'machine')],
  ['hack-squat','Hack squat',{quadriceps:70,fessiers:25,adducteurs:5},loadReference(60,'machine')],
  ['leg-extension','Leg extension',{quadriceps:100},loadReference(45,'machine')],
  ['fentes-avant','Fentes avant barre',{quadriceps:45,fessiers:45,adducteurs:10},loadReference(40,'bar')],
  ['fentes-marchees','Fentes marchées',{quadriceps:45,fessiers:45,adducteurs:10},loadReference(15,'dumbbell')],
  ['squat-bulgare','Squat bulgare',{quadriceps:50,fessiers:40,adducteurs:10},loadReference(15,'dumbbell')],
  ['sdterre-roumain','Soulevé de terre roumain',{ischio_jambiers:50,fessiers:40,lombaires:10},loadReference(55,'bar')],
  ['leg-curl-assis','Leg curl assis',{ischio_jambiers:100},loadReference(40,'machine')],
  ['leg-curl-couche','Leg curl couché',{ischio_jambiers:100},loadReference(35,'machine')],
  ['nordic-curl','Nordic curl',{ischio_jambiers:90,mollets:10},loadReference(42,'bodyweight'),'bodyweight',0.6],
  ['hip-thrust','Hip thrust',{fessiers:80,ischio_jambiers:15,quadriceps:5},loadReference(110,'bar')],
  ['glute-bridge','Glute bridge',{fessiers:85,ischio_jambiers:15},loadReference(35,'bodyweight'),'bodyweight',0.5],
  ['kickback-poulie','Kickback poulie',{fessiers:90,ischio_jambiers:10},loadReference(10,'cable')],
  ['abduction-machine','Abduction machine',{fessiers:100},loadReference(50,'machine')],
  ['adduction-machine','Adduction machine',{adducteurs:100},loadReference(50,'machine')],
  ['adduction-poulie','Adduction à la poulie',{adducteurs:100},loadReference(10,'cable')],
  ['fentes-laterales','Fentes latérales',{adducteurs:45,fessiers:30,quadriceps:25},loadReference(20,'external')],
  ['mollets-debout','Mollets debout',{mollets:100},loadReference(75,'machine')],
  ['mollets-presse','Mollets à la presse',{mollets:100},loadReference(100,'machine')],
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

