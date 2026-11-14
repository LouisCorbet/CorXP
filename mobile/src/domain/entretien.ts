export type EntretienSkill='nettoyage'|'rangement'|'maintenance';
export type EntretienMode='fixed'|'size'|'minutes';
export type EntretienTask={id:string;name:string;skill:EntretienSkill;xp:number;mode?:EntretienMode};
const tasks=(skill:EntretienSkill,items:[string,number,EntretienMode?][]):EntretienTask[]=>
 items.map(([name,xp,mode],index)=>({id:`${skill}-${index+1}`,name,skill,xp,mode:mode??'fixed'}));
export const ENTRETIEN_TASKS:EntretienTask[]=[
 ...tasks('nettoyage',[
 ['Passer l’aspirateur',90],['Passer la serpillière',100],['Laver les vitres',200],
 ['Nettoyer le four',350],['Nettoyer les plaques de cuisson',35],['Nettoyer le réfrigérateur',200],
 ['Nettoyer entièrement un tapis ou canapé',450],['Nettoyer une tache sur tapis ou canapé',45],
 ['Nettoyer une table',10],['Nettoyer un plan de travail',10],['Nettoyer l’évier',30],
 ['Nettoyer la vitre de douche',50],['Nettoyer la machine à laver',120],
 ['Nettoyer les portes de placard',80],['Nettoyer la crédence',35],
 ['Nettoyer le dessus des meubles de cuisine',200],['Nettoyer les toilettes',80],
 ['Nettoyer le micro-ondes',50],['Nettoyer les plinthes',170],['Nettoyer une étagère',30],
 ['Sortir la poubelle',15],['Sortir la poubelle de tri',15],['Sortir le verre',30],
 ['Jeter les déchets de l’intérieur de la voiture',30],['Aspirer l’intérieur de la voiture',150],
 ['Laver l’extérieur de la voiture',200],['Vider un siphon',150],['Vider la litière du chat',40],
 ['Nettoyer un vomi de chat',70],['Vider la poubelle du bureau',10]
 ]),
 ...tasks('rangement',[
 ['Faire tourner une machine',15],['Ranger le linge propre',45],['Étendre le linge',35],
 ['Changer les draps',65],['Jeter un objet inutile',10],['Ranger l’administratif',200],
 ['Ranger tout un placard',350],['Descendre les encombrants à la cave',180],
 ['Débarrasser la table',10],['Débarrasser le lave-vaisselle',30],
 ['Ranger les médicaments',70],['Ranger une étagère ou un tiroir',75]
 ]),
 ...tasks('maintenance',[
 ['Réparation',3,'minutes'],['Entretien technique',3,'minutes'],
 ['Installer un équipement ou meuble',175],['Travaux',4,'minutes'],
 ['Arroser les plantes',20],['Faire une maintenance informatique',3,'minutes'],
 ['Maintenance de véhicule',3,'minutes'],['Faire un voyage à la déchetterie',175]
 ])
].map(task=>task.id==='rangement-1'?{...task,skill:'nettoyage' as const}:task);
export const ENTRETIEN_GROUPS:Record<EntretienSkill,{name:string;ids:number[]}[]>={
 nettoyage:[
 {name:'Sols et surfaces',ids:[1,2,8,9,10,11,14,15,16,19,20]},
 {name:'Cuisine et sanitaires',ids:[3,4,5,6,12,13,17,18,27]},
 {name:'Déchets et animaux',ids:[21,22,23,28,29,30]},
 {name:'Voiture et textiles',ids:[7,24,25,26]},
 {name:'Linge et machines',ids:[]}
 ],
 rangement:[
 {name:'Linge',ids:[2,3,4]},
 {name:'Organisation',ids:[5,6,7,8,11,12]},
 {name:'Cuisine',ids:[9,10]}
 ],
 maintenance:[
 {name:'Réparations et travaux',ids:[1,2,3,4]},
 {name:'Entretien courant',ids:[5,6,7,8]}
 ]
};
export function entretienGroupFor(task:EntretienTask):string{
 if(task.id==='rangement-1')return 'Linge et machines';
 const index=Number(task.id.split('-')[1]);
 return ENTRETIEN_GROUPS[task.skill].find(group=>group.ids.includes(index))?.name??'Autres';
}
export const ENTRETIEN_SKILLS:EntretienSkill[]=['nettoyage','rangement','maintenance'];
export const ENTRETIEN_LABELS:Record<EntretienSkill,string>={nettoyage:'Nettoyage',rangement:'Rangement',maintenance:'Maintenance'};
export type EntretienEntry={id:string;taskId:string;createdAt:string;localDay:string;size?:'small'|'medium'|'large';minutes?:number};
export const ENTRETIEN_REWARDS=[100,250,500,1250,3000,6250,12500,25000,50000] as const;
export const ENTRETIEN_TIERS=['Quartz','Émeraude','Saphir','Rubis','Diamant','Diamant II','Diamant III','Diamant IV','Diamant V'] as const;
export const ENTRETIEN_MILESTONES=[3,6,12,26,52,78,104,156,260] as const;
export function entretienLevelCost(level:number):number {
 if(!Number.isSafeInteger(level)||level<1)throw new RangeError('Niveau invalide');
 return Math.ceil(9.5*Math.pow(level,1.5));
}
export function entretienProgress(total:number){
 if(!Number.isFinite(total)||total<0)throw new RangeError('XP invalides');
 let level=1,remaining=total;
 while(remaining>=entretienLevelCost(level)){remaining-=entretienLevelCost(level);level++;if(!Number.isSafeInteger(level))throw new RangeError('Niveau trop élevé');}
 return {level,earnedInLevel:remaining,requiredForNext:entretienLevelCost(level)};
}
export function entretienBaseXp(entry:EntretienEntry):number{
 const task=ENTRETIEN_TASKS.find(t=>t.id===entry.taskId);
 if(!task)throw new RangeError('Activité inconnue');
 if(task.mode==='size'){
  const values=task.id==='maintenance-1'?[75,175,350]:[60,140,280];
  const index=({small:0,medium:1,large:2} as const)[entry.size??'small'];
  if(index===undefined)throw new RangeError('Taille invalide');
  return values[index];
 }
 if(task.mode==='minutes'){
  // Compatibilité des anciennes saisies : ces activités étaient auparavant à taille ou XP fixes.
  if(entry.minutes===undefined){
   if((task.id==='maintenance-1'||task.id==='maintenance-2')&&entry.size){
    const legacy=task.id==='maintenance-1'?[75,175,350]:[60,140,280];
    const pos=({small:0,medium:1,large:2} as const)[entry.size];
    if(pos===undefined)throw new RangeError('Taille historique invalide');
    return legacy[pos];
   }
   if(task.id==='maintenance-6')return 125;
  }
  if(typeof entry.minutes!=='number'||!Number.isFinite(entry.minutes)||entry.minutes<1||entry.minutes>1440)throw new RangeError('Durée entre 1 et 1440 minutes requise');
  return task.xp*entry.minutes!;
 }
 return task.xp;
}
export type EntretienAchievement={id:string;title:string;description:string;skill:EntretienSkill;rank:number;rewardXp:number;kind:'mastery'|'streak'|'variety';target:number;taskId?:string};
const rankAchievements=(id:string,title:string,description:string,skill:EntretienSkill,kind:EntretienAchievement['kind'],targets:readonly number[],taskId?:string):EntretienAchievement[]=>
 targets.map((target,rank)=>({id:`${id}-${rank}`,title:`${title} · ${ENTRETIEN_TIERS[rank]}`,description:`${description} : ${target}`,skill,rank,rewardXp:ENTRETIEN_REWARDS[rank],kind,target,taskId}));
export const ENTRETIEN_ACHIEVEMENTS:EntretienAchievement[]=[
 ...rankAchievements('aspirateur','Fée du logis','Passages d’aspirateur','nettoyage','mastery',[3,10,25,60,120,200,300,450,650],'nettoyage-1'),
 ...rankAchievements('evier','Bob l’éponge','Éviers nettoyés','nettoyage','mastery',[5,15,40,100,200,350,500,750,1000],'nettoyage-11'),
 ...rankAchievements('vitres','Maniacodépressif','Lavage des vitres','nettoyage','mastery',[1,3,6,12,24,36,50,70,100],'nettoyage-3'),
 ...rankAchievements('litiere','Sac à crottes','Litières vidées','nettoyage','mastery',[5,20,50,120,250,400,600,900,1300],'nettoyage-28'),
 ...rankAchievements('linge','Maître du linge','Lessives lancées','nettoyage','mastery',[5,20,50,100,200,300,450,650,900],'rangement-1'),
 ...rankAchievements('placard','Tetris domestique','Placards rangés','rangement','mastery',[1,3,6,12,24,36,50,70,100],'rangement-7'),
 ...rankAchievements('reparation','MacGyver du dimanche','Réparations','maintenance','mastery',[1,3,6,12,24,40,60,90,130],'maintenance-1'),
 ...ENTRETIEN_SKILLS.flatMap(skill=>rankAchievements(`assidu-${skill}`,'Toujours sur le pont','Semaines actives consécutives',skill,'streak',ENTRETIEN_MILESTONES)),
 ...ENTRETIEN_SKILLS.flatMap(skill=>rankAchievements(`variete-${skill}`,'Couteau suisse','Activités différentes réalisées',skill,'variety',
  skill==='nettoyage'?[2,4,6,9,12,16,20,25,31]:skill==='rangement'?[1,2,3,4,5,6,7,9,11]:[1,2,3,4,5,6,7,8]))
];
export type EntretienSummary={domainXp:number;skills:Record<EntretienSkill,number>;unlocks:{id:string;at:string;rewardXp:number}[];entriesWithXp:{entry:EntretienEntry;activityXp:number;achievementXp:number}[]};
function weekIndex(day:string):number {
 const d=new Date(day+'T12:00:00Z');
 if(Number.isNaN(d.getTime()))throw new RangeError('Date invalide');
 const monday=d.getTime()-((d.getUTCDay()+6)%7)*86400000;
 return Math.round((monday-Date.UTC(1970,0,5,12))/604800000);
}
export function calculateEntretien(entries:readonly EntretienEntry[]):EntretienSummary{
 const skills:Record<EntretienSkill,number>={nettoyage:0,rangement:0,maintenance:0};
 const unlocks:EntretienSummary['unlocks']=[],entriesWithXp:EntretienSummary['entriesWithXp']=[];
 const counts=new Map<string,number>(),unique=new Map<EntretienSkill,Set<string>>();
 const weeks=new Map<EntretienSkill,Set<number>>();
 const unlocked=new Set<string>();
 let domainXp=0;
 for(const entry of [...entries].sort((a,b)=>a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id))){
  const task=ENTRETIEN_TASKS.find(t=>t.id===entry.taskId);if(!task)continue;
  const base=entretienBaseXp(entry);
  const level=entretienProgress(skills[task.skill]).level;
  const activityXp=Math.round(base*2.3*(1+0.08*Math.sqrt(level-1)));
  counts.set(task.id,(counts.get(task.id)??0)+1);
  if(!unique.has(task.skill))unique.set(task.skill,new Set());
  unique.get(task.skill)!.add(task.id);
  if(!weeks.has(task.skill))weeks.set(task.skill,new Set());
  const currentWeek=weekIndex(entry.localDay);weeks.get(task.skill)!.add(currentWeek);
  let streak=0;while(weeks.get(task.skill)!.has(currentWeek-streak))streak++;
  let achievementXp=0;
  for(const a of ENTRETIEN_ACHIEVEMENTS){
   if(a.skill!==task.skill||unlocked.has(a.id))continue;
   const value=a.kind==='mastery'?(counts.get(a.taskId!)??0):a.kind==='variety'?unique.get(task.skill)!.size:streak;
   if(value>=a.target){unlocked.add(a.id);unlocks.push({id:a.id,at:entry.createdAt,rewardXp:a.rewardXp});achievementXp+=a.rewardXp;}
  }
  skills[task.skill]+=activityXp+achievementXp;
  domainXp+=activityXp+achievementXp;
  entriesWithXp.push({entry,activityXp,achievementXp});
 }
 return {domainXp,skills,unlocks,entriesWithXp};
}

/** Progression des succès, calculée sur les activités enregistrées. */
export function entretienAchievementValue(entries:readonly EntretienEntry[],achievement:EntretienAchievement):number{
 const matching=entries.filter(e=>ENTRETIEN_TASKS.find(t=>t.id===e.taskId)?.skill===achievement.skill);
 if(achievement.kind==='mastery')return matching.filter(e=>e.taskId===achievement.taskId).length;
 if(achievement.kind==='variety')return new Set(matching.map(e=>e.taskId)).size;
 const weeks=[...new Set(matching.map(e=>weekIndex(e.localDay)))].sort((a,b)=>a-b);
 let longest=0,current=0,previous:number|undefined;
 for(const week of weeks){
  current=previous!==undefined&&week===previous+1?current+1:1;
  longest=Math.max(longest,current);
  previous=week;
 }
 return longest;
}
