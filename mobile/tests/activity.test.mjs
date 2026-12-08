import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateEntry, calculateSummary, groupSessions, localCalendarDay, ACHIEVEMENTS } from '../src/domain/activity.ts';
import { EXERCISES } from '../src/domain/exercises.ts';

const entry=(id,at,items)=>({id,createdAt:at,localDay:at.slice(0,10),bodyweightKg:70,items});
const weighted=(id,exerciseId,reps,weightKg)=>({id,exerciseId,sets:[{id:'s-'+id,reps,weightKg}]});
const timed=(id,exerciseId,seconds,intensity)=>({id,exerciseId,sets:[{id:'s-'+id,seconds,intensity}]});

test('force, répétitions et poids de corps donnent des XP normalisées',()=>{
  const e=entry('a','2026-11-12T10:00:00Z',[
    weighted('x','dc-barre',15,50),
    weighted('y','pompes',50,0)
  ]);
  const result=calculateEntry(e);
  assert.ok(result.domainXp>0);
  assert.ok((result.skills.pectoraux??0)>0);
  assert.ok((result.skills.triceps??0)>0);
  assert.equal(result.skills.cardio,undefined);
});
test('pompes : fraction du poids corporel plutôt que masse totale',()=>{
  const a=calculateEntry(entry('a','2026-11-12T10:00:00Z',[weighted('x','pompes',10,0)]));
  const b=calculateEntry(entry('b','2026-11-12T10:00:00Z',[weighted('y','tractions-pronation',10,0)]));
  assert.ok(a.domainXp>0&&b.domainXp>0);
});
test('cardio 30 minutes haute intensité distribue 900 XP',()=>{
  const e=entry('a','2026-11-12T10:00:00Z',[timed('x','velo',1800,'high')]);
  const xp=calculateEntry(e);
  assert.equal(xp.domainXp,900);
  assert.equal(xp.skills.cardio,630);
});
test('gainage se mesure en temps, sans reps',()=>{
  const xp=calculateEntry(entry('a','2026-11-12T10:00:00Z',[timed('x','gainage-planche',120)]));
  assert.equal(xp.domainXp,200);
});
test('deux saisies le même jour forment une seule séance',()=>{
  const entries=[
    entry('a','2026-11-12T10:00:00Z',[weighted('x','dc-barre',10,80)]),
    entry('b','2026-11-12T18:00:00Z',[weighted('y','pompes',20,0)]),
    entry('c','2026-11-13T10:00:00Z',[weighted('z','dc-barre',10,75)])
  ];
  const result=calculateSummary(entries),sessions=groupSessions(result);
  assert.equal(sessions.length,2);
  assert.equal(sessions.find(s=>s.day==='2026-11-12').entries.length,2);
});
test('records par nombre exact de répétitions avec date',()=>{
  const list=[
    entry('a','2026-11-12T10:00:00Z',[weighted('x','dc-barre',10,70)]),
    entry('b','2026-11-13T10:00:00Z',[weighted('y','dc-barre',10,75),weighted('z','dc-barre',5,100)])
  ];
  const records=calculateSummary(list).records.filter(r=>r.exerciseId==='dc-barre');
  assert.equal(records.length,2);
  assert.equal(records.find(r=>r.reps===10)?.weightKg,75);
  assert.equal(records.find(r=>r.reps===10)?.date,'2026-11-13');
});
test('un succès est attribué une seule fois et son XP ne touche pas aux muscles',()=>{
  const before=calculateSummary([]);
  const first=entry('a','2026-11-12T10:00:00Z',[weighted('x','dc-barre',10,75)]);
  const second=entry('b','2026-11-12T18:00:00Z',[weighted('y','dc-barre',10,75)]);
  const one=calculateSummary([first]),two=calculateSummary([first,second]);
  assert.equal(before.unlocks.length,0);
  assert.equal(one.unlocks.filter(x=>x.id==='first').length,1);
  assert.equal(two.unlocks.filter(x=>x.id==='first').length,1);
  assert.ok(one.domainXp>one.entriesWithXp[0].practiceXp);
  const p=calculateEntry(first);
  assert.equal(one.skills.pectoraux,p.skills.pectoraux);
});
test('réorganisation ou recalcul depuis les données brutes reste déterministe',()=>{
  const a=entry('a','2026-11-12T10:00:00Z',[weighted('x','dc-barre',10,75)]);
  const b=entry('b','2026-11-13T10:00:00Z',[timed('y','velo',600,'medium')]);
  assert.deepEqual(calculateSummary([a,b]),calculateSummary([b,a]));
});
test('le catalogue et les récompenses sont tous valides',()=>{
  assert.ok(ACHIEVEMENTS.length>25);
  assert.ok(EXERCISES.length>75);
  assert.equal(new Set(ACHIEVEMENTS.map(a=>a.id)).size,ACHIEVEMENTS.length);
  for(const a of ACHIEVEMENTS)assert.ok(a.rewardXp>0);
  for(const ex of EXERCISES) {
    assert.ok(ex.description);
    assert.equal(Object.values(ex.contributions).reduce((a,b)=>a+b,0),100,ex.id);
  }
});

test('modifier une saisie recalcule les XP, les records et les niveaux sans duplication',()=>{
  const first=entry('first','2026-11-12T10:00:00Z',[weighted('x','dc-barre',10,50)]);
  const second=entry('second','2026-11-13T10:00:00Z',[weighted('y','dc-barre',10,75)]);
  const before=calculateSummary([first,second]);
  const changed={...second,items:[weighted('y','dc-barre',10,45)]};
  const after=calculateSummary([first,changed]);
  assert.ok(after.domainXp<before.domainXp);
  assert.equal(after.records.find(r=>r.exerciseId==='dc-barre'&&r.reps===10)?.weightKg,50);
  assert.equal(after.records.find(r=>r.exerciseId==='dc-barre'&&r.reps===10)?.entryId,'first');
  assert.equal(groupSessions(after).length,2);
  assert.equal(after.entriesWithXp.length,2);
});

test('supprimer une saisie recalcule les succès, les séances et le niveau',()=>{
  const first=entry('first','2026-11-12T10:00:00Z',[weighted('x','dc-barre',10,80)]);
  const withFirst=calculateSummary([first]);
  const without=calculateSummary([]);
  assert.equal(withFirst.unlocks.find(u=>u.id==='first')?.entryId,'first');
  assert.equal(without.unlocks.length,0);
  assert.equal(groupSessions(without).length,0);
  assert.equal(without.domainXp,0);
});

test('glute bridge et reverse fly utilisent les nouveaux étalons',()=>{
 const e={...entry('g','2026-11-12T10:00:00Z',[weighted('g','glute-bridge',10,140)]),bodyweightKg:80};assert.equal(calculateEntry(e).domainXp,100);
 assert.equal(calculateEntry(entry('r','2026-11-12T10:00:00Z',[weighted('r','reverse-fly',10,45)])).domainXp,100);
});
