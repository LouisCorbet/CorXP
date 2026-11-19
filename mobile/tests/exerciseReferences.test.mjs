import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, getExercise } from '../src/domain/exercises.ts';
import { loadReference, durationReference, validateExerciseReference } from '../src/domain/exerciseReferences.ts';
import { calculateEntry, calculateSummary } from '../src/domain/activity.ts';
import { xpForWeightedSet, REFERENCE_TOTAL_KG, MUSCLE_REFERENCE_KG } from '../src/domain/musculation.ts';

const calculate=(ex,weight,reps=10)=>xpForWeightedSet(weight,reps,ex.contributions,ex.reference.value,ex.dominant);

test('chaque exercice possède une référence explicite compatible avec sa saisie',()=>{
  assert.ok(EXERCISES.length>=82);
  assert.ok(EXERCISES.filter(ex=>ex.reference.unit==='kg').length>=67);
  for(const ex of EXERCISES){
    assert.ok(Number.isFinite(ex.reference.value)&&ex.reference.value>0,ex.id);
    assert.doesNotThrow(()=>validateExerciseReference(ex.kind,ex.reference),ex.id);
    assert.equal(ex.reference.unit,['weighted','bodyweight'].includes(ex.kind)?'kg':'seconds',ex.id);
  }
});

test('référence manquante, nulle ou dans une mauvaise unité : ajout refusé',()=>{
  for(const value of [0,-1,NaN,Infinity]){
    assert.throws(()=>loadReference(value,'bar'));assert.throws(()=>durationReference(value));
  }
  assert.throws(()=>validateExerciseReference('weighted',undefined));
  assert.throws(()=>validateExerciseReference('weighted',durationReference(60)));
  assert.throws(()=>validateExerciseReference('cardio',loadReference(20,'machine')));
  assert.throws(()=>validateExerciseReference('bodyweight',loadReference(20,'bar')));
  assert.throws(()=>validateExerciseReference('weighted',loadReference(42,'bodyweight')));
  assert.throws(()=>loadReference(20,'unknown'));
});

test('DC et fly : des références différentes donnent exactement autant d’XP aux pectoraux',()=>{
  const dc=getExercise('dc-barre'),fly=getExercise('fly-machine');
  assert.equal(dc.reference.value,75);assert.equal(fly.reference.value,25);
  for(const ratio of [0.5,1,1.5,2]){
    const a=calculate(dc,dc.reference.value*ratio),b=calculate(fly,fly.reference.value*ratio);
    assert.equal(a.skills.pectoraux,b.skills.pectoraux);
    assert.equal(a.skills.pectoraux,Math.round(85*ratio*100)/100);
    assert.ok(a.domainXp>b.domainXp); // Compound movement also credits secondary muscles.
  }
});

test('l’exemple 100 kg au DC et 30 kg au fly fonctionne si ces deux charges sont leurs références',()=>{
  const dc=getExercise('dc-barre'),fly=getExercise('fly-machine');
  const a=xpForWeightedSet(100,10,dc.contributions,100,dc.dominant);
  const b=xpForWeightedSet(30,10,fly.contributions,30,fly.dominant);
  assert.equal(a.skills.pectoraux,b.skills.pectoraux);
});

test('invariant sur tous les exercices de force : même référence relative, même crédit au muscle principal',()=>{
  for(const ex of EXERCISES.filter(ex=>ex.reference.unit==='kg')){
    for(const ratio of [0,0.5,1,2]){
      const xp=calculate(ex,ex.reference.value*ratio,12);
      assert.equal(xp.skills[ex.dominant],Math.round(12*REFERENCE_TOTAL_KG/100*ratio*100)/100,ex.id);
      assert.equal(xp.domainXp,Math.round(Object.values(xp.skills).reduce((a,b)=>a+b,0)*100)/100,ex.id);
    }
  }
});

test('les muscles secondaires gardent leur répartition et pondération de force',()=>{
  const ex=getExercise('dc-barre'),xp=calculate(ex,75);
  assert.equal(xp.skills.triceps,Math.round(85*(20/70)*(75/35)*100)/100);
  assert.equal(xp.skills.epaules,Math.round(85*(10/70)*(75/40)*100)/100);
  assert.equal(MUSCLE_REFERENCE_KG.pectoraux,75);
});

test('poids du corps : fraction + lest sont normalisés par la référence effective',()=>{
  const ex=getExercise('pompes');
  const entry={id:'p',createdAt:'2026-11-19T10:00:00Z',localDay:'2026-11-19',bodyweightKg:70,
    items:[{id:'i',exerciseId:ex.id,sets:[{id:'s',reps:10,weightKg:0}]}]};
  assert.equal(calculateEntry(entry).skills.pectoraux,85);
  const heavier={...entry,items:[{...entry.items[0],sets:[{id:'s',reps:10,weightKg:21}]}]};
  assert.equal(calculateEntry(heavier).skills.pectoraux,127.5);
});

test('recalcul de l’historique déterministe sans mutation ni duplication de succès',()=>{
  const entries=['dc-barre','fly-machine'].map((id,i)=>({id:'e'+i,createdAt:`2026-11-19T1${i}:00:00Z`,localDay:'2026-11-19',bodyweightKg:70,
    items:[{id:'i'+i,exerciseId:id,sets:[{id:'s'+i,reps:10,weightKg:getExercise(id).reference.value}]}]}));
  const raw=structuredClone(entries),a=calculateSummary(entries),b=calculateSummary([...entries].reverse());
  assert.deepEqual(a,b);assert.deepEqual(entries,raw);
  assert.equal(a.entriesWithXp.length,2);
  assert.equal(new Set(a.unlocks.map(u=>u.id)).size,a.unlocks.length);
});
