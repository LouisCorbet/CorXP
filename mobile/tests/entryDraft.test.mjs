import test from 'node:test';
import assert from 'node:assert/strict';
import { copyExercises, lastExerciseSets, replaceExercise } from '../src/domain/entryDraft.ts';
import { calculateEntry, calculateSummary, groupSessions } from '../src/domain/activity.ts';

const item=(id,exerciseId,sets)=>({id,exerciseId,sets});
const strength=(id,reps=10,weightKg=50)=>({id,reps,weightKg});
const entry=(id,at,items,bodyweightKg=70)=>({id,createdAt:at,localDay:at.slice(0,10),bodyweightKg,items});

test('rejouer une journée copie toutes les saisies sans réutiliser ni modifier leurs identités',()=>{
  const entries=[
    entry('a','2026-11-18T09:00:00Z',[item('dc','dc-barre',[strength('s1'),strength('s2',8,60)])]),
    entry('b','2026-11-18T11:00:00Z',[item('velo','velo',[{id:'s3',seconds:600,intensity:'high'}])])
  ];
  const session=groupSessions(calculateSummary(entries))[0];
  const originals=structuredClone(entries);
  const copied=copyExercises(session.entries.flatMap(e=>e.items));
  assert.equal(copied.length,2);
  const ids=new Set(entries.flatMap(e=>e.items.flatMap(i=>[i.id,...i.sets.map(s=>s.id)])));
  for(const i of copied){assert.ok(!ids.has(i.id));for(const s of i.sets)assert.ok(!ids.has(s.id))}
  assert.equal(copied[0].sets.length,2);
  assert.equal(copied[1].sets[0].intensity,'high');
  copied[0].sets[0].weightKg=999;
  assert.deepEqual(entries,originals);
  const newSession=entry('new','2026-11-19T11:00:00Z',copyExercises(session.entries.flatMap(e=>e.items)),80);
  assert.equal(groupSessions(calculateSummary([...entries,newSession])).length,2);
  assert.equal(newSession.bodyweightKg,80);
});

test('préremplissage : toutes les séries de la dernière journée où cet exercice a été pratiqué',()=>{
  const entries=[
    entry('old','2026-11-16T12:00:00Z',[item('old-dc','dc-barre',[strength('old',5,40)])]),
    entry('last2','2026-11-18T14:00:00Z',[item('dc2','dc-barre',[strength('third',6,70)])]),
    entry('unrelated','2026-11-19T14:00:00Z',[item('p','pompes',[strength('push',20,0)])]),
    entry('last1','2026-11-18T10:00:00Z',[item('dc1','dc-barre',[strength('first',10,60),strength('second',8,65)])])
  ];
  const sets=lastExerciseSets(entries,'dc-barre');
  assert.deepEqual(sets.map(({reps,weightKg})=>({reps,weightKg})),[
    {reps:10,weightKg:60},{reps:8,weightKg:65},{reps:6,weightKg:70}
  ]);
  sets[0].weightKg=999;
  assert.equal(entries[3].items[0].sets[0].weightKg,60);
  assert.equal(lastExerciseSets(entries,'velo'),undefined);
});

test('cardio, gainage et lest conservent durées, intensités et charges',()=>{
  const e=entry('a','2026-11-18T10:00:00Z',[
    item('v','velo',[{id:'v1',seconds:600,intensity:'low'},{id:'v2',seconds:300,intensity:'high'}]),
    item('g','gainage-planche',[{id:'g1',seconds:90}]),item('p','pompes',[strength('p1',12,5)])
  ]);
  assert.deepEqual(lastExerciseSets([e],'velo').map(s=>[s.seconds,s.intensity]),[[600,'low'],[300,'high']]);
  assert.equal(lastExerciseSets([e],'gainage-planche')[0].seconds,90);
  assert.equal(lastExerciseSets([e],'pompes')[0].weightKg,5);
});

test('modifier un exercice conserve sa date, son poids de référence et tous les exercices voisins',()=>{
  const e=entry('a','2026-11-18T10:00:00Z',[
    item('dc','dc-barre',[strength('dc1')]),item('p','pompes',[strength('p1',15,0)]),
    item('v','velo',[{id:'v1',seconds:600,intensity:'high'}])
  ],65);
  const original=structuredClone(e);
  const changed=replaceExercise(e,'dc',[{...e.items[0],sets:[strength('dc1',12,80)]}]);
  assert.equal(changed.id,e.id);assert.equal(changed.createdAt,e.createdAt);
  assert.equal(changed.localDay,e.localDay);assert.equal(changed.bodyweightKg,65);
  assert.deepEqual(changed.items.slice(1),e.items.slice(1));
  assert.deepEqual(e,original);
  assert.ok(calculateEntry(changed).domainXp>calculateEntry(e).domainXp);
  assert.equal(calculateSummary([changed]).entriesWithXp.length,1);
  assert.equal(groupSessions(calculateSummary([changed])).length,1);
});
