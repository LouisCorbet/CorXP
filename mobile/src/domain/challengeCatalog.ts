import type { Goal, Preference } from './challengeGoals';
export type Cadence = 'daily' | 'weekly';
export type Metric = 'series' | 'reps' | 'cardio' | 'gainage' | 'kg' | 'low-cardio' | 'medium-cardio' | 'high-cardio' | 'timed';
export type Attestation = 'water' | 'sleep' | 'protein' | 'lean-protein' | 'calories' | 'water-breaks';
export type Rule =
  | { type: 'total'; metric: Metric; target: number; group?: string; exercises?: number; days?: number }
  | { type: 'exercise'; target: number; series: number; days?: number; inactiveDays?: number }
  | { type: 'days'; target: number; rules: Rule[] }
  | { type: 'achievement'; target: number }
  | { type: 'record'; metric:'reps'|'load'|'repeat'; target:number; minimumReps:number }
  | { type: 'discovery'; target:number; inactiveDays?:number }
  | { type: 'measure'; fat:boolean }
  | { type: 'attendance'; target:number; activity:'all'|'strength'|'cardio'; spread?:boolean }
  | { type: 'block'; metric:'cardio'|'low-cardio'|'medium-cardio'|'high-cardio'; target:number; count:number }
  | { type: 'template'; target:number }
  | { type: 'attest'; key: Attestation };

export type Challenge = {
  id: string;
  cadence: Cadence;
  name: string;
  multiplier: number;
  rules: Rule[];
  profiles?:readonly Goal[];
  preference?:Preference;
};

const total = (metric: Metric, target: number, options: {group?: string; exercises?: number; days?: number} = {}): Rule =>
  ({type:'total',metric,target,...options});
const s = (target: number, group?: string): Rule => total('series',target,{group});
const r = (target: number, group?: string): Rule => total('reps',target,{group});
const c = (minutes: number, days?: number): Rule => total('cardio',minutes * 60,{days});
const g = (minutes: number, days?: number): Rule => total('gainage',minutes * 60,{days});
const e = (target: number, series = 1, days?: number, inactiveDays?: number): Rule =>
  ({type:'exercise',target,series,days,inactiveDays});
const d = (target: number, ...rules: Rule[]): Rule => ({type:'days',target,rules});
const a = (key: Attestation): Rule => ({type:'attest',key});

type Definition = [id: string, name: string, multiplier: number, ...rules: Rule[]];

const daily: Definition[] = [
  ['first','Première cartouche',1.5,s(1)],
  ['water','Gourde de combat',1.5,a('water')],
  ['sleep','Dodo, gains, repeat',1.5,a('sleep')],
  ['duo','Jamais seul',1.5,e(2)],
  ['short-cardio','Échauffe la playlist',1.5,c(5)],
  ['short-plank','La demi-planche',1.5,g(0.5)],
  ['pushups','La pompe d’amorçage',1.5,r(10,'pompes')],
  ['chinups','Tiens la barre',1.5,r(5,'tractions-supination')],
  ['trio','Les trois mousquetaires',1.75,e(3)],
  ['return','Le retour du revenant',1.75,e(1,1,undefined,30)],
  ['cardio','Métro, cardio, dodo',1.75,c(15)],
  ['plank','Planche à repasser',1.75,g(2)],
  ['lunges','Fentes à emporter',1.75,r(20,'fentes')],
  ['bench','Pecs express',1.75,s(3,'couche')],
  ['fly','Vol plané',1.75,s(3,'ecartes')],
  ['shrug','Ça hausse les épaules',1.75,r(25,'shrugs-halteres')],
  ['press','Debout les deltos',1.75,s(3,'militaire')],
  ['fifty','50 nuances de reps',1.75,total('reps',50,{exercises:2})],
  ['small-mix','Un peu de tout',1.75,s(2),c(5)],
  ['small-core','Sans bouger, ou presque',1.75,s(2),g(1)],
  ['protein','Le seigneur des shakers',2,a('protein')],
  ['long-cardio','Le cardio, ce traître',2,c(25)],
  ['thirty-pushups','Pompes funèbres',2,r(30,'pompes')],
  ['three-three','Le contrat 3–3',2,e(2,3)],
  ['press-mix','Fan club du développé',2,s(2,'couche'),s(2,'militaire')],
  ['romanian-mix','Roumain de service',2,s(3,'sdterre-roumain'),s(2,'fentes')],
  ['chest-mix','Pecs et compagnie',2,s(3,'couche'),s(2,'ecartes')],
  ['fifteen-chinups','En suspension',2,r(15,'tractions-supination')],
  ['shoulders','Épaules à la carte',2,s(2,'militaire'),s(2,'laterales')],
  ['cardio-core','Sueur et béton',2,c(15),g(2)],
  ['two-three','Six coups, trois cibles',2,e(3,2)],
  ['water-cardio','Chaud devant, froid dedans',2,c(15),a('water')],
  ['split','Le split en kit',2,s(2,'couche'),s(2,'jambes')],
  ['double-return','Retour au catalogue',2.25,e(2,2,undefined,14)],
  ['push-pull-legs','Pousse, tire, plie',2.25,s(2,'couche'),s(2,'tractions-supination'),s(2,'fentes')],
  ['hundred','Cent pour cent',2.25,total('reps',100,{exercises:4})],
  ['six','La vitrine',2.25,e(6)],
  ['two-five','Deux par deux',2.25,e(5,2)],
  ['sandwich','La séance sandwich',2.25,total('series',6,{exercises:3}),c(20)],
  ['strength-core','Béton armé',2.25,g(4),s(4)],
  ['shoulders-plus','Le haut du panier',2.25,s(3,'militaire'),s(2,'laterales'),s(2,'shrugs-halteres')],
  ['floor','Le sol, ce collègue',2.25,r(40,'pompes'),g(3)],
  ['legs','Cuisses en télétravail',2.25,s(3,'fentes'),s(3,'sdterre-roumain')],
  ['twelve','La Ligue des douze',2.5,total('series',12,{exercises:4})],
  ['all','Le menu complet',2.5,total('series',6,{exercises:3}),c(15),g(2)],
  ['buffet','Le buffet des reps',2.5,total('reps',120,{exercises:5})],
  ['three-four','Triplé sans prolongation',2.5,e(4,3)],
  ['cardio-plus','Cardio et compagnie',2.5,c(35),total('series',6,{exercises:2})],
  ['pushup-plus','Pompes à la chaîne',2.5,r(50,'pompes'),total('series',6,{exercises:2,group:'hors-pompes'})],
  ['achievement','Le trophée du jour',2.25,{type:'achievement',target:1}],
  ['achievement-duo','Double vitrine',2.5,{type:'achievement',target:1},e(3)],
  ['recovery','Le triplé du lendemain',2.5,a('sleep'),a('water'),a('protein')],
];

const weekly: Definition[] = [
  ['two-days','On remet ça',1.5,d(2,s(2))],
  ['four','Le tour du proprio',1.5,e(4)],
  ['short-cardio','Cardio de poche',1.5,c(20,2)],
  ['short-plank','Deux zéros, une planche',1.5,d(2,g(1))],
  ['pushups','Les pompes reviennent',1.5,d(2,r(10,'pompes'))],
  ['bench','Le banc de touche',1.5,d(2,s(1,'couche'))],
  ['legs-days','Coucou les jambes',1.5,s(1,'fentes'),s(1,'sdterre-roumain'),total('series',2,{group:'fentes-roumain',days:2})],
  ['short-mix','Tout doux mais deux fois',1.5,d(2,c(5),g(0.5))],
  ['three-days','Jamais deux sans trois',1.75,d(3,s(3))],
  ['eight','La tournée des machines',1.75,e(8)],
  ['hundred','Les 100 du dimanche',1.75,total('reps',100,{days:3})],
  ['cardio','Le retour du cardio',1.75,c(45,2)],
  ['plank','La planche de salut',1.75,g(6,3)],
  ['fifty-pushups','Pompes à épisodes',1.75,total('reps',50,{group:'pompes',days:3})],
  ['chinups','Barre à rebondissements',1.75,total('reps',20,{group:'tractions-supination',days:2})],
  ['return','Retour vers le passé',1.75,e(2,1,undefined,30)],
  ['bench-repeat','Le banc est réservé',1.75,d(2,s(3,'couche'))],
  ['shoulders','Épaules à mi-temps',1.75,d(2,s(1,'militaire')),s(3,'laterales')],
  ['lunges','Fentes en feuilleton',1.75,total('reps',40,{group:'fentes',days:2})],
  ['discovery','Menu découverte',1.75,e(5),c(15),g(2)],
  ['thirty','Le club des trente',2,total('series',30,{days:3})],
  ['same','Fidélité au poste',2,e(1,2,3)],
  ['three-six','Les six fidèles',2,e(6,3)],
  ['ten','On a changé la déco',2,e(10)],
  ['hour','Une heure au compteur',2,c(60,3)],
  ['eight-plank','Planche hebdomadaire',2,g(8,3)],
  ['press-mix','Assis, debout, couché',2,s(6,'couche'),s(6,'militaire'),s(6,'fentes')],
  ['chest','De la suite dans les pecs',2,d(2,s(2,'ecartes'),s(2,'couche'))],
  ['romanian','Le roumain revient jeudi',2,d(2,s(3,'sdterre-roumain'))],
  ['floor','Le sol prend cher',2,total('reps',60,{group:'pompes',days:2}),g(5,2)],
  ['two-hundred','200 et quelques',2,total('reps',200,{exercises:4,days:3})],
  ['cardio-four-days','Les quatre rendez-vous',2,d(4,c(10))],
  ['repeat-menu','On refait le menu',2,d(2,s(3),c(10))],
  ['four-days','Mercredi, c’est jamais fini',2.25,d(4,s(3))],
  ['forty','40 séries plus tard',2.25,total('series',40,{days:4,exercises:6})],
  ['casting','Changement de casting',2.25,d(3,e(3,2))],
  ['pillars','Les trois piliers',2.25,total('series',24,{days:3}),c(30),g(5)],
  ['two-ten','Collection automne-haltères',2.25,e(10,2)],
  ['legs','La baraque à fentes',2.25,total('reps',60,{group:'fentes',days:2}),s(6,'sdterre-roumain')],
  ['bar','L’appel de la barre',2.25,total('reps',30,{group:'tractions-supination',days:3}),total('reps',50,{group:'pompes',days:2})],
  ['shoulders-repeat','Épaules, saison 2',2.25,d(2,s(3,'militaire'),s(2,'laterales'),s(2,'shrugs-halteres'))],
  ['core-cardio','Indéboulonnable',2.25,g(10,4),c(30,2)],
  ['three-hundred','Le chiffre rond',2.25,total('reps',300,{exercises:6,days:3})],
  ['forty-five','La semaine en béton',2.5,total('series',45,{exercises:8,days:4})],
  ['cardio-boss','Cardio, le boss final',2.5,c(90),d(3,c(15))],
  ['twelve','Le grand écart du catalogue',2.5,e(12,2),total('series',24,{days:3})],
  ['hundred-pushups','Cent pompes, quatre chapitres',2.5,total('reps',100,{group:'pompes',days:4}),g(8,3)],
  ['all-repeat','Le menu complet, la revanche',2.5,d(3,s(4),c(10),g(1))],
  ['four-times','Quatre fois au charbon',2.5,d(4,e(3,2))],
  ['achievement','Le rayon des trophées',2,{type:'achievement',target:1}],
  ['achievement-duo','Vitrine bien remplie',2.5,{type:'achievement',target:2}],
  ['all','La semaine des trois compteurs',2.5,total('series',36,{days:3}),c(60,3),g(8,2)],
];

export const LEGACY_CHALLENGES: Record<Cadence, Challenge[]> = {
  daily: daily.map(([id,name,multiplier,...rules])=>({id,cadence:'daily',name,multiplier,rules})),
  weekly: weekly.map(([id,name,multiplier,...rules])=>({id,cadence:'weekly',name,multiplier,rules})),
};
