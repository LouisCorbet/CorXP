import test from 'node:test';
import assert from 'node:assert/strict';
import { allocateXp } from '../src/domain/xp.ts';
import { xpForWeightedSet } from '../src/domain/musculation.ts';

test('80 kg × 10 avec un étalon 100 kg × 10 = 80 XP Musculation', () => {
  assert.equal(xpForWeightedSet(80,10,{pectoraux:100},100,10).domainXp,80);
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
  assert.throws(() => xpForWeightedSet(10,1.5,{pectoraux:100},100,10));
});

