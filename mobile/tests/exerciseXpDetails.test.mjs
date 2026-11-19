import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, getExercise } from '../src/domain/exercises.ts';
import { exerciseXpDetails } from '../src/domain/exerciseXpDetails.ts';
import { MUSCLE_REFERENCE_KG, REFERENCE_TOTAL_KG, xpForWeightedSet } from '../src/domain/musculation.ts';

test('les détails affichés suivent les pondérations exactes du développé couché',()=>{
  const d=exerciseXpDetails(getExercise('dc-barre'),70);
  const ex=getExercise('dc-barre');
  const expected=xpForWeightedSet(75,10,ex.contributions,ex.reference.value,ex.dominant);
  assert.equal(d.weightKg,75);assert.equal(d.baseXp,85);assert.equal(d.domainXp,expected.domainXp);
  for(const row of d.rows){
    assert.equal(row.referenceKg,MUSCLE_REFERENCE_KG[row.skill]);
    assert.equal(row.muscleMultiplier,MUSCLE_REFERENCE_KG.pectoraux/row.referenceKg);
    assert.equal(row.xp,Math.round(d.baseXp*row.shareRatio*row.muscleMultiplier*100)/100);
    assert.equal(row.xp,expected.skills[row.skill]);
  }
  assert.equal(d.domainXp,Math.round(d.rows.reduce((sum,r)=>sum+r.xp,0)*100)/100);
});

test('poids de corps : la charge de l’exemple suit le poids du profil et la fraction mobilisée',()=>{
  const ex=getExercise('pompes');
  const a=exerciseXpDetails(ex,70),b=exerciseXpDetails(ex,80);
  assert.equal(a.weightKg,42);assert.equal(b.weightKg,48);
  assert.equal(a.fraction,0.6);assert.equal(a.repetitions,10);
  assert.ok(b.domainXp>a.domainXp);
});

test('cardio et gainage expliquent la durée sans appliquer les coefficients de force',()=>{
  const cardio=exerciseXpDetails(getExercise('velo'),70);
  const gainage=exerciseXpDetails(getExercise('gainage-planche'),70);
  for(const d of [cardio,gainage]){
    assert.equal(d.weighted,false);assert.equal(d.minutes,1);assert.equal(d.baseXp,100);
    assert.equal(d.domainXp,100);
    for(const row of d.rows){assert.equal(row.referenceKg,null);assert.equal(row.muscleMultiplier,1);assert.equal(row.xp,row.percent)}
  }
  assert.equal(cardio.intensity,'medium');
});

test('tous les exercices disposent d’un exemple valide, sans mutation du catalogue',()=>{
  const before=JSON.stringify(EXERCISES);
  for(const ex of EXERCISES){
    const d=exerciseXpDetails(ex,73.5);
    assert.ok(d.domainXp>0,ex.id);
    assert.equal(d.rows.reduce((n,r)=>n+r.percent,0),100,ex.id);
    assert.ok(d.rows.every(r=>Number.isFinite(r.xp)&&r.xp>=0),ex.id);
  }
  assert.equal(JSON.stringify(EXERCISES),before);
});
