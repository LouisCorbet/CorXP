import test from 'node:test';
import assert from 'node:assert/strict';
import { CURVE, REFERENCE_TOTAL_KG, xpToNextLevel, progressFromTotalXp, xpForWeightedSet, effectiveBodyweightKg, xpForCardio, addAchievementReward } from '../src/domain/musculation.ts';
import { EXERCISES, getExercise } from '../src/domain/exercises.ts';

test('courbe retenue et premier niveau', () => {
  assert.equal(CURVE.k, 2.627);
  assert.equal(xpToNextLevel(1), 100);
  assert.equal(progressFromTotalXp(100).level, 2);
  assert.ok(xpToNextLevel(11) > xpToNextLevel(10));
});
test('références musculaires', () => assert.equal(REFERENCE_TOTAL_KG, 850));
test('exemple normalisé à la référence : crédit principal et secondaire', () => {
  const x = xpForWeightedSet(100, 1, { pectoraux: 90, triceps: 10 }, 100, 'pectoraux');
  assert.equal(x.skills.pectoraux, 8.5);
  assert.equal(x.skills.triceps, 2.02);
  assert.equal(x.domainXp, 10.52);
});
test('pompes et tractions utilisent une fraction du poids corporel', () => {
  assert.equal(effectiveBodyweightKg(70, .6), 42);
  assert.equal(effectiveBodyweightKg(70, 1), 70);
});
test('cardio : intensité et répartition', () => {
  const x = xpForCardio(30, 'high', { cardio: 70, quadriceps: 20, mollets: 10 });
  assert.equal(x.domainXp, 4500);
  assert.equal(x.skills.cardio, 3150);
  assert.equal(x.skills.quadriceps, 900);
});
test('succès ajoutés au seul domaine', () => {
  const r = addAchievementReward({domainXp:100,skills:{pectoraux:80}},[250]);
  assert.equal(r.domainXp,350);
  assert.equal(r.skills.pectoraux,80);
});
test('catalogue cohérent : IDs uniques, pourcentages 100, dominant réel', () => {
  assert.equal(new Set(EXERCISES.map(x=>x.id)).size, EXERCISES.length);
  for (const ex of EXERCISES) {
    assert.equal(Object.values(ex.contributions).reduce((a,b)=>a+b,0), 100, ex.id);
    assert.equal(ex.dominant, Object.entries(ex.contributions).sort((a,b)=>b[1]-a[1])[0][0],ex.id);
  }
  assert.equal(getExercise('tractions-supination')?.kind,'bodyweight');
  assert.equal(getExercise('pompes')?.bodyweightFraction,.6);
  assert.equal(getExercise('gainage-planche')?.kind,'timed');
  assert.ok(EXERCISES.length >= 75);
});

