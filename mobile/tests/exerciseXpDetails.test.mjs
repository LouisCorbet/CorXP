import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, getExercise } from '../src/domain/exercises.ts';
import { exerciseXpDetails } from '../src/domain/exerciseXpDetails.ts';
import { xpForWeightedSet } from '../src/domain/musculation.ts';

test('la fiche du DC décrit son étalon 10 × 100 et sa répartition 70/20/10',()=>{
  const ex=getExercise('dc-barre'),d=exerciseXpDetails(ex,70);
  const expected=xpForWeightedSet(100,10,ex.contributions,100,10);
  assert.equal(d.weightKg,100);assert.equal(d.referenceRepetitions,10);assert.equal(d.domainXp,100);
  for(const row of d.rows){assert.equal(row.xp,d.domainXp*row.percent/100);assert.equal(row.xp,expected.skills[row.skill])}
  assert.equal(Math.round(d.rows.reduce((sum,r)=>sum+r.xp,0)*100)/100,d.domainXp);
});
test('la fiche du fly utilise 30 kg pour 10 répétitions',()=>{
  const d=exerciseXpDetails(getExercise('fly-machine'),70);
  assert.equal(d.weightKg,30);assert.equal(d.repetitions,10);assert.equal(d.domainXp,100);
  assert.equal(d.rows.find(r=>r.skill==='pectoraux').xp,95);
});
test('exemple poids du corps : poids de profil actuel et étalon fixe distincts',()=>{
  const ex=getExercise('pompes'),a=exerciseXpDetails(ex,70),b=exerciseXpDetails(ex,80);
  assert.equal(a.weightKg,42);assert.equal(b.weightKg,48);assert.equal(a.fraction,.6);
  assert.equal(a.exerciseReference.value,70);assert.equal(a.repetitions,10);
  assert.equal(a.domainXp,60);assert.ok(b.domainXp>a.domainXp);
});
test('cardio 20 XP et gainage 100 XP par minute réparties directement',()=>{
  for(const id of ['velo','gainage-planche']){
    const d=exerciseXpDetails(getExercise(id),70);
    assert.equal(d.weighted,false);assert.equal(d.minutes,1);assert.equal(d.domainXp,id==='velo'?20:100);
    for(const row of d.rows)assert.equal(row.xp,row.percent*d.domainXp/100);
  }
});
test('toutes les fiches reflètent le moteur sans mutation du catalogue',()=>{
  const before=JSON.stringify(EXERCISES);
  for(const ex of EXERCISES){
    const d=exerciseXpDetails(ex,73.5);assert.ok(d.domainXp>0,ex.id);
    assert.equal(d.rows.reduce((n,r)=>n+r.percent,0),100,ex.id);
    assert.equal(Math.round(d.rows.reduce((n,r)=>n+r.xp,0)*100)/100,d.domainXp,ex.id);
  }
  assert.equal(JSON.stringify(EXERCISES),before);
});
