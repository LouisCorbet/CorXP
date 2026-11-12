import test from 'node:test';
import assert from 'node:assert/strict';
import { allocateXp, xpForSet } from '../src/domain/xp.ts';

test('80 kg x 10 reps = 800 XP', () => {
  assert.equal(xpForSet(80, 10), 800);
});
test('les répartitions conservent le total', () => {
  const xp = allocateXp(800, [
    { skillId: 'pectoraux', percent: 60 },
    { skillId: 'triceps', percent: 25 },
    { skillId: 'epaules', percent: 15 }
  ]);
  assert.deepEqual(xp, [
    { skillId: 'pectoraux', xp: 480 },
    { skillId: 'triceps', xp: 200 },
    { skillId: 'epaules', xp: 120 }
  ]);
});
test('répartition par plus fort reste des centi-XP', () => {
  const xp = allocateXp(1, [
    { skillId: 'a', percent: 33.33 },
    { skillId: 'b', percent: 33.33 },
    { skillId: 'c', percent: 33.34 }
  ]);
  assert.equal(Math.round(xp.reduce((sum, item) => sum + item.xp, 0) * 100), 100);
});
test('refuse les coefficients incohérents', () => {
  assert.throws(() => allocateXp(100, [{ skillId: 'a', percent: 99 }]));
});
test('refuse les répétitions non entières', () => {
  assert.throws(() => xpForSet(10, 1.5));
});
