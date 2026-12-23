import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimateEntryCalories, estimateExerciseCalories } from '../src/domain/calories.ts';

const item = { id:'item', exerciseId:'dc-barre', sets:[1,2,3].map(id=>({id:String(id),reps:10,weightKg:60})) };
test('estime la dépense avec le poids et la durée des séries', () => {
  assert.equal(estimateExerciseCalories(item, 80), 35);
  assert.equal(estimateExerciseCalories(item, 40), 17.5);
});
test('additionne les exercices sans arrondir et ignore les séries vides', () => {
  const entry={id:'a', createdAt:'', localDay:'', bodyweightKg:80, items:[item,{...item,id:'b',sets:[{id:'empty',reps:0,weightKg:0}]}]};
  assert.equal(estimateEntryCalories(entry),35);
});
test('utilise la durée renseignée pour le cardio', () => {
  const cardio={id:'c',exerciseId:'velo',sets:[{id:'1',seconds:600}]};
  assert.ok(Math.abs(estimateExerciseCalories(cardio,80)-46.6666666667)<0.001);
});
