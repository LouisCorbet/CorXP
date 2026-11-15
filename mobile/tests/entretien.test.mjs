import {xpToNextLevel,progressFromTotalXp} from '../src/domain/musculation.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {ENTRETIEN_TASKS,ENTRETIEN_GROUPS,entretienGroupFor,ENTRETIEN_SKILLS,ENTRETIEN_ACHIEVEMENTS,entretienBaseXp,entretienLevelCost,entretienProgress,entretienXpForBase,ENTRETIEN_REWARDS,calculateEntretien,entretienAchievementValue} from '../src/domain/entretien.ts';
const entry=(id,taskId,day,options={})=>({id,taskId,localDay:day,createdAt:day+'T12:00:00.000Z',...options});
test('catalogue complet 31/11/8',()=>{
 assert.equal(ENTRETIEN_TASKS.length,50);
 for(const [skill,count] of [['nettoyage',31],['rangement',11],['maintenance',8]])assert.equal(ENTRETIEN_TASKS.filter(t=>t.skill===skill).length,count);
 assert.equal(new Set(ENTRETIEN_TASKS.map(t=>t.id)).size,50);
});
test('progression croissante, sans plafond 200',()=>{
 for(let n=1;n<250;n++)assert.ok(entretienLevelCost(n+1)>entretienLevelCost(n));
 assert.equal(entretienProgress(0).level,1);
 assert.equal(entretienProgress(entretienLevelCost(1)).level,2);
});
test('mêmes coûts et mêmes niveaux que Musculation',()=>{
 for(let level=1;level<=250;level++)assert.equal(entretienLevelCost(level),xpToNextLevel(level));
 for(const xp of [0,54,100,108,500,1157,4000,20000,1000000])assert.deepEqual(entretienProgress(xp),progressFromTotalXp(xp));
});
test('deux passages d’aspirateur : 108 XP et niveau 2, non niveau 7',()=>{
 const once=calculateEntretien([entry('a','nettoyage-1','2026-01-05')]);
 const twice=calculateEntretien([entry('a','nettoyage-1','2026-01-05'),entry('b','nettoyage-1','2026-01-05')]);
 assert.equal(entretienXpForBase(90),54);
 assert.equal(once.domainXp,54);
 assert.equal(entretienProgress(once.domainXp).level,1);
 assert.equal(twice.domainXp,108);
 assert.equal(twice.skills.nettoyage,108);
 assert.equal(entretienProgress(twice.domainXp).level,2);
 assert.equal(entretienProgress(twice.skills.nettoyage).level,2);
});
test('troisième passage : succès déclenché et récompense recalibrée',()=>{
 const entries=['a','b','c'].map(id=>entry(id,'nettoyage-1','2026-01-05'));
 const result=calculateEntretien(entries);
 const success=ENTRETIEN_ACHIEVEMENTS.find(a=>a.id==='aspirateur-0');
 assert.equal(success.rewardXp,60);
 assert.deepEqual(ENTRETIEN_REWARDS,[60,150,350,700,1500,3000,6000,12000,24000]);
 assert.equal(result.unlocks.filter(u=>u.id==='aspirateur-0').length,1);
 assert.equal(result.domainXp,222);
 assert.equal(entretienProgress(result.domainXp).level,2);
});
test('activité longue et tâche minutée : gains adaptés',()=>{
 assert.equal(entretienXpForBase(450),270);
 assert.equal(entretienXpForBase(entretienBaseXp(entry('m','maintenance-1','2026-01-05',{minutes:30}))),54);
});
test('tailles et durées validées',()=>{
 assert.equal(entretienBaseXp(entry('a','maintenance-1','2026-01-01',{minutes:10})),30);
 assert.equal(entretienBaseXp(entry('a','maintenance-2','2026-01-01',{minutes:20})),60);
 assert.equal(entretienBaseXp(entry('a','maintenance-6','2026-01-01',{minutes:5})),15);
 assert.equal(entretienBaseXp(entry('a','maintenance-4','2026-01-01',{minutes:30})),120);
 assert.equal(entretienBaseXp(entry('legacy','maintenance-1','2026-01-01',{size:'medium'})),175);
 assert.equal(entretienBaseXp(entry('legacy2','maintenance-2','2026-01-01',{size:'large'})),280);
 assert.equal(entretienBaseXp(entry('legacy3','maintenance-6','2026-01-01')),125);
 assert.throws(()=>entretienBaseXp(entry('a','maintenance-4','2026-01-01',{minutes:0})));
});
test('XP activité crédités une seule fois au domaine et à la compétence',()=>{
 const result=calculateEntretien([entry('a','nettoyage-1','2026-01-01')]);
 assert.equal(result.entriesWithXp[0].activityXp,54);
 assert.equal(result.domainXp,result.skills.nettoyage);
 assert.equal(result.skills.rangement,0);
});
test('recalcul déterministe et suppression logique',()=>{
 const entries=[entry('a','nettoyage-1','2026-01-01'),entry('b','rangement-1','2026-01-02')];
 const result=calculateEntretien(entries);
 assert.deepEqual(result,calculateEntretien([...entries].reverse()));
 assert.ok(result.domainXp>calculateEntretien(entries.slice(0,1)).domainXp);
});
test('rangs de succès cohérents',()=>{
 for(const a of ENTRETIEN_ACHIEVEMENTS){
  assert.ok(a.rank>=0&&a.rank<9);
  assert.ok(a.rewardXp>0);
  assert.ok(ENTRETIEN_SKILLS.includes(a.skill));
 }
});

test('chaque activité appartient à une seule sous-catégorie',()=>{
 for(const task of ENTRETIEN_TASKS){
  const number=Number(task.id.split('-')[1]);
  const matches=ENTRETIEN_GROUPS[task.skill].filter(group=>group.ids.includes(number));
  if(task.id==='rangement-1'){
   assert.equal(entretienGroupFor(task),'Linge et machines');
   continue;
  }
  assert.equal(matches.length,1,task.name);
  assert.equal(entretienGroupFor(task),matches[0].name);
 }
});
test('les rangs d’une même série sont strictement croissants',()=>{
 const series=new Map();
 for(const achievement of ENTRETIEN_ACHIEVEMENTS){
  const key=achievement.id.replace(/-\d+$/,'');
  const previous=series.get(key);
  if(previous!==undefined)assert.ok(achievement.target>previous,key);
  series.set(key,achievement.target);
 }
});

test('machine à laver : catégorie nettoyage avec ID historique stable',()=>{
 const machine=ENTRETIEN_TASKS.find(task=>task.id==='rangement-1');
 assert.equal(machine.skill,'nettoyage');
 assert.equal(calculateEntretien([entry('m','rangement-1','2026-01-01')]).skills.rangement,0);
 assert.ok(calculateEntretien([entry('m','rangement-1','2026-01-01')]).skills.nettoyage>0);
});
test('compteurs des succès : répétitions, variété et assiduité',()=>{
 const entries=[entry('a','nettoyage-1','2026-01-05'),entry('b','nettoyage-1','2026-01-12')];
 assert.equal(entretienAchievementValue(entries,ENTRETIEN_ACHIEVEMENTS.find(a=>a.id==='aspirateur-0')),2);
 assert.equal(entretienAchievementValue(entries,ENTRETIEN_ACHIEVEMENTS.find(a=>a.id==='assidu-nettoyage-0')),2);
 assert.equal(entretienAchievementValue(entries,ENTRETIEN_ACHIEVEMENTS.find(a=>a.id==='variete-nettoyage-0')),1);
});
