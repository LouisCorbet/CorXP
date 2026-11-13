import test from 'node:test';
import assert from 'node:assert/strict';
import { globalProgressFromDomains } from '../src/domain/globalProgress.ts';
import { progressFromTotalXp } from '../src/domain/musculation.ts';

test('global XP with the existing Musculation domain matches its XP without duplication',()=>{
  const single=globalProgressFromDomains([1250]);
  assert.equal(single.totalXp,1250);
  assert.deepEqual({level:single.level,earnedInLevel:single.earnedInLevel,requiredForNext:single.requiredForNext},progressFromTotalXp(1250));
});

test('global XP aggregates independent domains and recomputes the global level',()=>{
  const progress=globalProgressFromDomains([1000,2000,350.5]);
  assert.equal(progress.totalXp,3350.5);
  assert.deepEqual({level:progress.level,earnedInLevel:progress.earnedInLevel,requiredForNext:progress.requiredForNext},progressFromTotalXp(3350.5));
});

test('empty domain list gives level one and invalid domain XP is rejected',()=>{
  assert.equal(globalProgressFromDomains([]).level,1);
  assert.equal(globalProgressFromDomains([]).totalXp,0);
  assert.throws(()=>globalProgressFromDomains([-2]),RangeError);
  assert.throws(()=>globalProgressFromDomains([NaN]),RangeError);
});
