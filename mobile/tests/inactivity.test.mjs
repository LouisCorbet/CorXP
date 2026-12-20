import test from 'node:test';
import assert from 'node:assert/strict';
import {replayXp} from '../src/domain/inactivity.ts';
import {calculateSummary} from '../src/domain/activity.ts';
import {dailyXp} from '../src/domain/dailyXp.ts';

const day=n=>'2026-03-'+String(n).padStart(2,'0');
const period=n=>({start:day(1),today:day(n)});
const gain={day:day(1),xp:1200,skills:{biceps:750,triceps:250,cardio:50}};
test('deux jokers et aucune perte le jour en cours',()=>{
  assert.deepEqual(replayXp([gain],period(4)).losses,[]);
  const result=replayXp([gain],period(5));
  assert.deepEqual(result.skills,{biceps:675,triceps:225,cardio:50});
  assert.equal(result.domainXp,1100);
  assert.deepEqual(result.losses,[{day:day(4),xp:100}]);
  assert.deepEqual(replayXp([gain],period(7)).losses.map(l=>l.xp),[100,158.5,200]);
});
test('reprise, récompense isolée et arrondis',()=>{
  const gains=[gain,{day:day(3),xp:10},{...gain,day:day(5)}];
  const result=replayXp(gains,period(9));
  assert.deepEqual(result.losses.map(l=>l.day),[day(4),day(8)]);
  assert.equal(result.domainXp,2210);
  const tiny=replayXp([{day:day(1),xp:300,skills:{biceps:100,triceps:100,dorsaux:100}}],period(6));
  assert.equal(Object.values(tiny.skills).reduce((a,b)=>a+b),41.5);
});
test('pas de dette après épuisement ni de malus rétroactif',()=>{
  const small={day:day(1),xp:40,skills:{biceps:20}};
  assert.deepEqual(replayXp([small],{start:day(20),today:day(23)}).losses,[]);
  const result=replayXp([small,{...gain,day:day(29)}],period(30));
  assert.equal(result.domainXp,1200);
  assert.deepEqual(result.skills,gain.skills);
  assert.deepEqual(result.losses,[{day:day(4),xp:40}]);
  assert.deepEqual(replayXp([],period(30)).losses,[]);
});
test('recalcul stable et graphique signé au changement d’heure',()=>{
  const entries=[{id:'a',createdAt:day(26)+'T12:00:00Z',localDay:day(26),bodyweightKg:70,
    items:[{id:'i',exerciseId:'dc-barre',sets:[{id:'s',reps:20,weightKg:100}]}]}];
  const original=calculateSummary(entries);
  const result=calculateSummary(entries,[],period(30));
  assert.deepEqual(result,calculateSummary(entries,[],period(30)));
  assert.equal(result.domainXp,original.domainXp-100);
  assert.deepEqual(result.unlocks,original.unlocks);
  const chart=dailyXp(result.losses.map(l=>({day:l.day,xp:-l.xp})),new Date(2026,2,30));
  assert.equal(chart[1].xp,-100);
});
