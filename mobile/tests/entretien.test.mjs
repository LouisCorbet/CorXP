import test from 'node:test';
import assert from 'node:assert/strict';
import {ENTRETIEN_TASKS,ENTRETIEN_GROUPS,entretienGroupFor,ENTRETIEN_SKILLS,ENTRETIEN_ACHIEVEMENTS,entretienBaseXp,entretienLevelCost,entretienProgress,calculateEntretien} from '../src/domain/entretien.ts';
const entry=(id,taskId,day,options={})=>({id,taskId,localDay:day,createdAt:day+'T12:00:00.000Z',...options});
test('catalogue complet 30/12/8',()=>{
 assert.equal(ENTRETIEN_TASKS.length,50);
 for(const [skill,count] of [['nettoyage',30],['rangement',12],['maintenance',8]])assert.equal(ENTRETIEN_TASKS.filter(t=>t.skill===skill).length,count);
 assert.equal(new Set(ENTRETIEN_TASKS.map(t=>t.id)).size,50);
});
test('progression croissante, sans plafond 200',()=>{
 for(let n=1;n<250;n++)assert.ok(entretienLevelCost(n+1)>entretienLevelCost(n));
 assert.equal(entretienProgress(0).level,1);
 assert.equal(entretienProgress(entretienLevelCost(1)).level,2);
});
test('tailles et durées validées',()=>{
 assert.equal(entretienBaseXp(entry('a','maintenance-1','2026-01-01',{size:'medium'})),175);
 assert.equal(entretienBaseXp(entry('a','maintenance-2','2026-01-01',{size:'large'})),280);
 assert.equal(entretienBaseXp(entry('a','maintenance-4','2026-01-01',{minutes:30})),120);
 assert.throws(()=>entretienBaseXp(entry('a','maintenance-4','2026-01-01',{minutes:0})));
});
test('XP activité crédités une seule fois au domaine et à la compétence',()=>{
 const result=calculateEntretien([entry('a','nettoyage-1','2026-01-01')]);
 assert.equal(result.entriesWithXp[0].activityXp,207);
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
  assert.equal(matches.length,1,task.name);
  assert.equal(entretienGroupFor(task),matches[0].name);
 }
});
test('les rangs d’une même série sont strictement croissants',()=>{
 const series=new Map();
 for(const achievement of ENTRETIEN_ACHIEVEMENTS){
  const key=achievement.id.replace(/-\\d+$/,'');
  const previous=series.get(key);
  if(previous!==undefined)assert.ok(achievement.target>previous,key);
  series.set(key,achievement.target);
 }
});
