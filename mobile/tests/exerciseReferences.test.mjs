import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, getExercise } from '../src/domain/exercises.ts';
import { CALIBRATION_PROFILE, loadReference, durationReference, validateExerciseReference } from '../src/domain/exerciseReferences.ts';
import { calculateEntry, calculateSummary } from '../src/domain/activity.ts';
import { xpForWeightedSet } from '../src/domain/musculation.ts';

const calculate=(ex,weight,reps=10)=>xpForWeightedSet(weight,reps,ex.contributions,ex.reference.value,ex.reference.repetitions);
const sumSkills=xp=>Math.round(Object.values(xp.skills).reduce((sum,value)=>sum+value,0)*100)/100;

test('tous les exercices ont un étalon explicite : 10RM estimé ou durée',()=>{
  assert.ok(EXERCISES.length>=82);assert.ok(EXERCISES.filter(ex=>ex.reference.unit==='kg').length>=67);
  for(const ex of EXERCISES){
    assert.ok(Number.isFinite(ex.reference.value)&&ex.reference.value>0,ex.id);
    assert.doesNotThrow(()=>validateExerciseReference(ex.kind,ex.reference),ex.id);
    assert.equal(ex.reference.unit,['weighted','bodyweight'].includes(ex.kind)?'kg':'seconds',ex.id);
    if(ex.reference.unit==='kg')assert.equal(ex.reference.repetitions,10,ex.id);
  }
  assert.equal(getExercise('dc-barre').reference.value,CALIBRATION_PROFILE.benchPress10RmKg);
  assert.equal(CALIBRATION_PROFILE.benchPress10RmKg,100);
  assert.equal(CALIBRATION_PROFILE.bodyweightKg,70);
});

test('référence, répétitions et unités invalides : ajout refusé',()=>{
  for(const value of [0,-1,NaN,Infinity]){
    assert.throws(()=>loadReference(value,'bar',10));assert.throws(()=>durationReference(value));
    assert.throws(()=>loadReference(100,'bar',value));
  }
  assert.throws(()=>loadReference(100,'bar'));
  assert.throws(()=>loadReference(100,'bar',1.5));
  assert.throws(()=>validateExerciseReference('weighted',undefined));
  assert.throws(()=>validateExerciseReference('weighted',durationReference(60)));
  assert.throws(()=>validateExerciseReference('cardio',loadReference(20,'machine',10)));
  assert.throws(()=>validateExerciseReference('bodyweight',loadReference(20,'bar',10)));
  assert.throws(()=>validateExerciseReference('weighted',loadReference(42,'bodyweight',10)));
  assert.throws(()=>loadReference(20,'unknown',10));
  assert.throws(()=>validateExerciseReference('weighted',{...loadReference(100,'bar',10),repetitions:0}));
});

test('exemple validé : DC 15 × 50 pour un étalon 10 × 100 = 75 Musculation',()=>{
  const dc=getExercise('dc-barre'),xp=calculate(dc,50,15);
  assert.equal(xp.domainXp,75);
  assert.deepEqual(xp.skills,{pectoraux:52.5,triceps:15,epaules:7.5});
  assert.equal(sumSkills(xp),75);
});

test('exemple validé : fly 15 × 15 pour un étalon 10 × 30 = 75 Musculation',()=>{
  const fly=getExercise('fly-machine'),xp=calculate(fly,15,15);
  assert.equal(fly.reference.value,30);assert.equal(xp.domainXp,75);
  assert.deepEqual(xp.skills,{pectoraux:71.25,epaules:3.75});
  assert.equal(sumSkills(xp),75);
});

test('les XP Musculation ne dépendent pas des pourcentages de répartition',()=>{
  const a=xpForWeightedSet(50,15,{pectoraux:100},100,10);
  const b=xpForWeightedSet(50,15,{pectoraux:70,triceps:20,epaules:10},100,10);
  assert.equal(a.domainXp,75);assert.equal(b.domainXp,75);
  assert.equal(a.skills.pectoraux,75);assert.equal(b.skills.pectoraux,52.5);
});

test('invariant du catalogue : 100 XP à chaque étalon, répartition proportionnelle sans inflation',()=>{
  for(const ex of EXERCISES.filter(ex=>ex.reference.unit==='kg')){
    for(const ratio of [0,0.5,1,2]){
      const xp=calculate(ex,ex.reference.value*ratio,12);
      assert.equal(xp.domainXp,120*ratio,ex.id);
      assert.equal(sumSkills(xp),xp.domainXp,ex.id);
      for(const [skill,percent] of Object.entries(ex.contributions))
        assert.ok(Math.abs(xp.skills[skill]-xp.domainXp*percent/100)<=0.0100001,`${ex.id}/${skill}`);
    }
    assert.equal(calculate(ex,ex.reference.value,ex.reference.repetitions).domainXp,100,ex.id);
  }
});

test('arrondis : la répartition conserve les centièmes et reste déterministe',()=>{
  const shares={pectoraux:33.33,triceps:33.33,epaules:33.34};
  const a=xpForWeightedSet(.001,10,shares,10,10); // 0.01 global XP, indivisible in three.
  assert.equal(a.domainXp,.01);assert.equal(sumSkills(a),.01);
  const b=xpForWeightedSet(.001,10,{epaules:33.34,triceps:33.33,pectoraux:33.33},10,10);
  assert.deepEqual(a.skills,b.skills);
});

test('le nombre de répétitions de référence participe au dénominateur',()=>{
  assert.equal(xpForWeightedSet(50,15,{pectoraux:100},100,10).domainXp,75);
  assert.equal(xpForWeightedSet(50,15,{pectoraux:100},100,20).domainXp,37.5);
});

test('poids du corps : les étalons utilisent la charge effective et le poids historique',()=>{
  for(const ex of EXERCISES.filter(ex=>ex.kind==='bodyweight')){
    const bodyweight=CALIBRATION_PROFILE.bodyweightKg,added=ex.reference.value-bodyweight*ex.bodyweightFraction;
    assert.ok(added>=0,ex.id);
    const entry={id:'p',createdAt:'2026-11-19T10:00:00Z',localDay:'2026-11-19',bodyweightKg:bodyweight,
      items:[{id:'i',exerciseId:ex.id,sets:[{id:'s',reps:10,weightKg:added}]}]};
    assert.equal(calculateEntry(entry).domainXp,100,ex.id);
    const before=calculateEntry(entry);
    const later={...entry,bodyweightKg:bodyweight+10};
    assert.ok(calculateEntry(later).domainXp>before.domainXp,ex.id);
    assert.deepEqual(calculateEntry(entry),before);
  }
});

test('séance de référence : DC + fly machine + pompes = 750 XP de pratique',()=>{
  const sets=(weightKg,reps,count)=>Array.from({length:count},(_,i)=>({id:String(i),weightKg,reps}));
  const entry={id:'session',createdAt:'2026-11-19T10:00:00Z',localDay:'2026-11-19',bodyweightKg:70,
    items:[{id:'dc',exerciseId:'dc-barre',sets:sets(50,15,3)},
      {id:'fly',exerciseId:'fly-machine',sets:sets(15,15,3)},
      {id:'push',exerciseId:'pompes',sets:sets(0,50,1)}]};
  const xp=calculateEntry(entry);
  assert.equal(xp.domainXp,750);assert.equal(sumSkills(xp),750);
  assert.deepEqual(xp.skills,{pectoraux:551.25,triceps:120,epaules:78.75});
});

test('recalcul historique déterministe sans mutation ni duplication de succès',()=>{
  const entries=['dc-barre','fly-machine'].map((id,i)=>({id:'e'+i,createdAt:`2026-11-19T1${i}:00:00Z`,localDay:'2026-11-19',bodyweightKg:70,
    items:[{id:'i'+i,exerciseId:id,sets:[{id:'s'+i,reps:10,weightKg:getExercise(id).reference.value}]}]}));
  const raw=structuredClone(entries),a=calculateSummary(entries),b=calculateSummary([...entries].reverse());
  assert.deepEqual(a,b);assert.deepEqual(entries,raw);assert.equal(a.entriesWithXp.length,2);
  assert.equal(new Set(a.unlocks.map(u=>u.id)).size,a.unlocks.length);
});
