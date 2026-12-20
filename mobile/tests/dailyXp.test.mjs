import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyXp} from '../src/domain/dailyXp.ts';

test('sept dates locales même sans entraînement',()=>{
  const now=new Date(2026,0,2,0,5);
  const week=dailyXp([],now);
  assert.equal(week.length,7);
  assert.equal(week[6].day,'2025-12-27');
  assert.ok(week.every(d=>d.xp===0));
  assert.deepEqual(dailyXp([],now,true),[]);
});

test('historique inclusif et jours de repos autour du changement d’heure',()=>{
  const now=new Date(2026,2,30,0,1);
  const sessions=[{day:'2026-03-28',xp:10.25},{day:'2026-03-20',xp:200}];
  const history=dailyXp(sessions,now,true);
  assert.equal(history.length,11);
  assert.deepEqual(history.slice(0,3),[{day:'2026-03-30',xp:0},{day:'2026-03-29',xp:0},sessions[0]]);
  assert.deepEqual(history.at(-1),sessions[1]);
  assert.deepEqual(dailyXp(sessions,now),history.slice(0,7));
});
