import type { Cadence, Challenge, Metric, Rule } from './challengeCatalog';
import type { Goal, Preference } from './challengeGoals';

const lifting=['balanced','lean','bulk','strength','loss'] as const;
const hypertrophy=['balanced','lean','bulk'] as const;
const records=['balanced','lean','bulk','strength'] as const;
const cardio=['balanced','loss','endurance'] as const;
const endurance=['balanced','endurance'] as const;
type Variant=[name:string,target:number,multiplier:number];

function totals(metric:Metric,variants:Variant[],profiles?:readonly Goal[],preference?:Preference,extra: {days?:number;exercises?:number}={}){
  return variants.map(([name,target,multiplier])=>({name,multiplier,profiles,preference,rules:[{type:'total',metric,target,...extra}] as Rule[]}));
}
const one=(name:string,multiplier:number,rule:Rule,profiles?:readonly Goal[],preference?:Preference)=>
  ({name,multiplier,rules:[rule],profiles,preference});
const record=(name:string,metric:'reps'|'load'|'repeat',minimumReps:number,target:number,multiplier:number)=>
  one(name,multiplier,{type:'record',metric,minimumReps,target},records,'records');
const attendance=(name:string,target:number,activity:'all'|'strength'|'cardio',multiplier:number,spread=false)=>
  one(name,multiplier,{type:'attendance',target,activity,spread},activity==='cardio'?cardio:activity==='strength'?lifting:undefined);
const block=(name:string,metric:'cardio'|'low-cardio'|'medium-cardio'|'high-cardio',minutes:number,count:number,multiplier:number)=>
  one(name,multiplier,{type:'block',metric,target:minutes*60,count},metric==='high-cardio'?endurance:cardio,'structure');
const template=(name:string,target:number,multiplier:number)=>
  one(name,multiplier,{type:'template',target},lifting);
const variety=(name:string,target:number,multiplier:number,inactiveDays?:number)=>
  one(name,multiplier,{type:'discovery',target,inactiveDays},undefined,'variety');

const daily=[
  one('Dodo, gains, repeat',1.5,{type:'attest',key:'sleep'}),
  one('Gourde de combat',1.5,{type:'attest',key:'water'},undefined,'water'),
  one('La gourde en trois temps',1.5,{type:'attest',key:'water-breaks'},undefined,'water'),
  one('Le seigneur des shakers',1.75,{type:'attest',key:'protein'},['balanced','lean','bulk','strength'],'food'),
  one('Protéines au kilo près',2,{type:'attest',key:'lean-protein'},['lean','bulk','strength','loss'],'food'),
  one('Le plein, chef',2,{type:'attest',key:'calories'},['bulk'],'food'),
  one('Passage sur la balance',1.5,{type:'measure',fat:false},undefined,'measures'),
  one('Point de repère',1.75,{type:'measure',fat:true},undefined,'measures'),
  variety('Le retour du revenant',1,1.75,30), variety('Première rencontre',1,1.75),
  template('C’est dans le plan',1,1.75),
  record('Une de plus','reps',1,1,1.75),record('Deux de mieux','reps',1,2,2),
  record('En série','reps',8,1,2),record('La douzième heure','reps',12,1,2.25),
  record('Même nombre, plus lourd','load',1,1,2),record('Le lourd en cinq','load',5,1,2.25),
  record('Huit et mieux','load',8,1,2.5),record('Bis repetita','repeat',1,1,1.5),
  record('Copie conforme','repeat',8,1,1.75),
  ...totals('series',[
    ['Première cartouche',1,1.5],['Deux temps',2,1.5],['Un trio de séries',3,1.5],['Quatre à la suite',4,1.5],
    ['Les cinq doigts',5,1.75],['Demi-douzaine',6,1.75],['Les sept samouraïs',7,1.75],['Huit au compteur',8,1.75],
    ['Compte rond',10,2],['Onze de départ',11,2],['La douzaine',12,2.25],
    ['Treize porte-bonheur',13,2.25],['Deux fois sept',14,2.25],['Quinze au compteur',15,2.5],['Le carré de quatre',16,2.5],
  ]),
  ...totals('reps',[
    ['Petit compteur',20,1.5],['Le quart de cent',25,1.5],['Trente sans détour',30,1.5],['Tour de piste',40,1.75],
    ['Une moitié',50,1.75],['Soixante au compteur',60,1.75],['Trois quarts',75,2],['Près du but',90,2],
    ['Cent pour cent',100,2.25],['Le buffet des reps',120,2.5],['Cent cinquante',150,2.5],
  ],hypertrophy,'volume'),
  ...totals('kg',[
    ['Poids plume',250,1.5],['Demi-tonne',500,1.5],['Trois quarts de tonne',750,1.75],['La tonne',1000,1.75],
    ['Le cap des 1 500',1500,2],['Double tonne',2000,2],
    ['Deux tonnes et demie',2500,2.25],['Trois tonnes',3000,2.25],['Quatre tonnes',4000,2.5],['Cinq tonnes',5000,2.5],
  ],lifting,'volume'),
  ...totals('cardio',[
    ['Le premier souffle',300,1.5],['Échauffe la playlist',600,1.5],['Cardio de poche',900,1.75],
    ['Vingt minutes chrono',1200,1.75],['Le cardio, ce traître',1500,2],['Demi-heure',1800,2],
    ['Le fond de caisse',2400,2.25],['Trois quarts d’heure',2700,2.5],
  ]),
  ...totals('low-cardio',[
    ['Balade tranquille',600,1.5],['Sans se presser',900,1.5],['Le moteur diesel',1200,1.75],
    ['Le petit train',1500,2],['Train de campagne',1800,2],['Petit train, long trajet',2100,2.25],['Promenade prolongée',2700,2.5],
  ],cardio),
  ...totals('medium-cardio',[
    ['Rythme de croisière',600,1.75],['La cadence',900,2],['Vingt au rythme',1200,2.25],['Cap sur trente',1800,2.5],
  ],endurance),
  ...totals('high-cardio',[
    ['Coup de boost',180,1.75],['Un cran au-dessus',300,2],['En accéléré',480,2.25],
  ],endurance),
  ...totals('timed',[
    ['L’aiguille tourne',60,1.5],['Deux minutes au chrono',120,1.75],['Trois minutes au chrono',180,2],
  ],undefined,'volume'),
  ...totals('gainage',[
    ['La demi-planche',30,1.5],['Planche minute',60,1.75],['Béton armé',120,2],
  ]),
  block('Un bloc de dix','cardio',10,1,1.75),block('Le bloc des vingt','cardio',20,1,2),
  block('Deuxième souffle','low-cardio',10,2,2),block('Le bloc des trente','low-cardio',30,1,2.25),
  block('Double cadence','medium-cardio',8,2,2.25),block('Deux accélérations','high-cardio',3,2,2.5),
  one('Les trois mousquetaires',1.75,{type:'exercise',target:3,series:1},lifting,'structure'),
  one('La main pleine',2,{type:'exercise',target:5,series:1},lifting,'structure'),
  one('Deux par deux',2,{type:'exercise',target:2,series:2},lifting,'structure'),
  one('Trois fois deux',2.25,{type:'exercise',target:3,series:2},lifting,'structure'),
  one('Le trophée du jour',2.25,{type:'achievement',target:1}),
  one('Double vitrine',2.5,{type:'achievement',target:2}),
  attendance('Au rendez-vous',1,'all',1.5),
  one('On change de décor',2,{type:'total',metric:'cardio',target:1200,exercises:2},cardio,'structure'),
  one('Souffle et séries',2,{type:'days',target:1,rules:[{type:'total',metric:'cardio',target:600},{type:'total',metric:'series',target:3}]},cardio,'structure'),
  one('Petite séance complète',2.25,{type:'days',target:1,rules:[{type:'total',metric:'low-cardio',target:600},{type:'total',metric:'series',target:5}]},lifting,'structure'),
];

const weekly=[
  attendance('On remet ça',2,'all',1.5),attendance('Jamais deux sans trois',3,'all',1.75),
  attendance('Quatre rendez-vous',4,'all',2),attendance('Une semaine bien remplie',5,'all',2.5),
  attendance('Deux passages en salle',2,'strength',1.75),attendance('Trois séances au compteur',3,'strength',2),
  attendance('Quatre jours de muscu',4,'strength',2.25),
  attendance('Deux sorties',2,'cardio',1.75),attendance('Trois sorties',3,'cardio',2),attendance('Quatre sorties',4,'cardio',2.5),
  attendance('Deux temps dans la semaine',2,'all',1.75,true),
  attendance('Les deux moitiés',3,'strength',2.25,true),attendance('Relais cardio',3,'cardio',2.25,true),
  template('La routine',2,1.75),template('Le programme suivi',3,2.25),
  record('Une rep de gagnée', 'reps',1,1,1.75),record('Deux progrès en reps','reps',1,2,2.25),
  record('Une charge de mieux','load',1,1,2),record('Double progression','load',1,2,2.5),
  record('Les acquis restent','repeat',1,2,1.75),
  variety('Retour dans la rotation',1,1.75,30),variety('La semaine découverte',2,2.25),
  one('Bilan de la balance',1.5,{type:'measure',fat:false},undefined,'measures'),
  one('Bilan de composition',1.75,{type:'measure',fat:true},undefined,'measures'),
  ...totals('series',[
    ['La douzaine sur sept jours',12,1.5],['Vingt séries',20,1.75],['Le club des trente',30,2],
    ['Quarante séries',40,2.25],['Cinquante séries',50,2.5],
  ],lifting,'volume',{days:2}),
  ...totals('reps',[
    ['Les cent de la semaine',100,1.75],['Deux cents reps',200,2],['Trois cents reps',300,2.5],
  ],hypertrophy,'volume',{days:2}),
  ...totals('kg',[
    ['Les deux tonnes',2000,1.75],['Cinq tonnes en sept jours',5000,2],
    ['Le convoi',8000,2.25],['Les dix tonnes',10000,2.5],
  ],lifting,'volume',{days:2}),
  ...totals('cardio',[
    ['Le retour du cardio',2700,1.75],['Une heure au compteur',3600,2],['Une heure trente',5400,2.25],['Deux heures',7200,2.5],
  ],cardio,undefined,{days:2}),
  ...totals('low-cardio',[
    ['La semaine tranquille',1800,1.5],['Le tour sans se presser',3600,2],['Le train de la semaine',5400,2.5],
  ],cardio,undefined,{days:2}),
  ...totals('medium-cardio',[['Le rythme sur sept jours',2400,2]],endurance,undefined,{days:2}),
  ...totals('high-cardio',[['La semaine en accéléré',600,2.25]],endurance,undefined,{days:2}),
  ...totals('gainage',[['Planche hebdomadaire',360,2]],undefined,undefined,{days:2}),
  block('Deux grands blocs','cardio',20,2,2.25),
  one('Deux décors dans la semaine',1.75,{type:'total',metric:'cardio',target:1800,exercises:2},cardio,'structure'),
  one('Le rayon des trophées',2,{type:'achievement',target:1}),
  one('Vitrine bien remplie',2.5,{type:'achievement',target:2}),
];

export const CHALLENGES:Record<Cadence,Challenge[]>={
  daily:daily.map((challenge,index)=>({...challenge,cadence:'daily',id:`daily-v2-${index+1}`})),
  weekly:weekly.map((challenge,index)=>({...challenge,cadence:'weekly',id:`weekly-v2-${index+1}`})),
};
