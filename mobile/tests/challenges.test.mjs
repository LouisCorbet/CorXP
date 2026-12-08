import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSummary } from '../src/domain/activity.ts';
import { CHALLENGES } from '../src/domain/challengeSelection.ts';
import { advanceChallenges, challengeMultiplier, challengeProgress, challengeEnd } from '../src/domain/challenges.ts';

const HOUR = 3_600_000;
const DAY = 24*HOUR;
const start = new Date(2026,10,22,0,0,0,0).getTime();
const window = (challengeId,cadence='daily',startsAt=start)=>({
  challengeId,cadence,startsAt,endsAt:challengeEnd(cadence,startsAt),confirmed:[],
});
const active = (daily,weekly=window('all','weekly'))=>({active:{daily,weekly},bonuses:[]});
const lift = (offset,series=1,exerciseId='dc-barre')=>{
  const at = new Date(start+offset);
  return {
    id:String(offset),createdAt:at.toISOString(),localDay:at.toISOString().slice(0,10),bodyweightKg:75,
    items:[{id:'exercise',exerciseId,sets:Array.from({length:series},(_,i)=>({id:String(i),reps:10,weightKg:100}))}],
  };
};

test('les deux catalogues ont 100 défis de 24 h et 50 défis hebdomadaires uniques de ×1,50 à ×2,50 et les hebdos sont automatiques',()=>{
  for (const pool of Object.values(CHALLENGES)) {
    assert.equal(pool.length,pool===CHALLENGES.daily?100:50);
    assert.equal(new Set(pool.map(challenge=>challenge.id)).size,pool.length);
    assert.deepEqual([...new Set(pool.map(challenge=>challenge.multiplier))].sort((a,b)=>a-b),[1.5,1.75,2,2.25,2.5]);
  }
  assert.ok(CHALLENGES.weekly.every(challenge=>!challenge.rules.some(rule=>rule.type==='attest')));
});

test('une confirmation active le bonus, renouvelle le défi et reste idempotente',()=>{
  const daily = window('water');
  const now = start+HOUR;
  const entries = [lift(HOUR/2)];
  const next = advanceChallenges(active(daily),entries,75,now,daily);
  assert.equal(next.bonuses.length,1);
  assert.equal(next.bonuses[0].endsAt,start+DAY);
  assert.equal(next.active.daily.startsAt,now);
  assert.equal(next.active.daily.endsAt,start+DAY);
  assert.notEqual(next.active.daily.challengeId,'water');
  assert.strictEqual(advanceChallenges(next,entries,75,now,daily),next);
  const summary=calculateSummary(entries,next.bonuses);
  assert.equal(next.bonuses[0].completedAt,now);
  const achievement=summary.unlocks.find(unlock=>unlock.id==='challenge-first');
  assert.equal(achievement.at,new Date(now).toISOString());
  assert.equal(summary.domainXp,calculateSummary(entries).domainXp+50+achievement.rewardXp);
});

test('les défis mixtes attendent les données automatiques avant la confirmation',()=>{
  const daily = window('water-cardio');
  const state = active(daily);
  const now = start+HOUR;
  assert.strictEqual(advanceChallenges(state,[],75,now,daily),state);
  const cardio = lift(HOUR/2);
  cardio.items=[{id:'cardio',exerciseId:'velo',sets:[{id:'s',seconds:900}]}];
  assert.strictEqual(advanceChallenges(state,[cardio],75,now),state);
  assert.equal(advanceChallenges(state,[cardio],75,now,daily).bonuses[0].multiplier,2);
});

test('le défi hebdo se renouvelle après des séries sur des jours distincts',()=>{
  const weekly=window('three-days','weekly');
  const state=active(window('water','daily',start+2*DAY),weekly);
  const entries=[lift(HOUR,3),lift(DAY+HOUR,3),lift(2*DAY+HOUR,3)];
  const now=start+2*DAY+2*HOUR;
  assert.strictEqual(advanceChallenges(state,entries.slice(0,2),75,now),state);
  const next=advanceChallenges(state,entries,75,now);
  assert.equal(next.bonuses[0].endsAt,start+7*DAY);
  assert.equal(next.active.weekly.startsAt,now);
  assert.equal(next.active.weekly.endsAt,start+9*DAY);
});

test('les fenêtres se multiplient aux bornes exactes et les XP de succès gardent leur valeur',()=>{
  const bonuses=[{...window('water'),multiplier:1.5},{...window('all','weekly',start+HOUR),multiplier:2.5}];
  assert.equal(challengeMultiplier(start-1,bonuses),1);
  assert.equal(challengeMultiplier(start,bonuses),1.5);
  assert.equal(challengeMultiplier(start+HOUR,bonuses),3.75);
  assert.equal(challengeMultiplier(start+DAY,bonuses),2.5);
  const boosted = calculateSummary([lift(2*HOUR)],bonuses);
  assert.equal(boosted.entriesWithXp[0].practiceXp,375);
  const achievementXp=calculateSummary([lift(2*HOUR)]).entriesWithXp[0].achievementXp;
  assert.equal(boosted.entriesWithXp[0].achievementXp,achievementXp);
  assert.equal(boosted.domainXp,375+achievementXp+100);
  assert.equal(Object.values(boosted.skills).reduce((sum,xp)=>sum+xp,0),375);
});

test('une confirmation expirée ne valide pas le défi qui vient de le remplacer',()=>{
  const daily=window('sleep');
  const next=advanceChallenges(active(daily),[],75,start+2*DAY+HOUR,daily);
  assert.equal(next.bonuses.length,0);
  assert.equal(next.active.daily.startsAt,start+2*DAY);
  assert.equal(next.active.daily.endsAt,start+3*DAY);
});

test('le défi protéines affiche la cible calculée à partir du poids',()=>{
  const [progress]=challengeProgress(window('protein'),[],75,start);
  assert.match(progress.label,/120 g/);
});

test('un défi lié aux succès compte uniquement les nouveaux succès des saisies de sa fenêtre',()=>{
  const daily=window('achievement','daily',start+HOUR);
  const state=active(daily);
  const now=start+4*HOUR;
  const entry=lift(2*HOUR);
  assert.equal(advanceChallenges(state,[entry],75,now).bonuses[0].challengeId,'achievement');
  const oldEntry=lift(0);
  assert.strictEqual(advanceChallenges(state,[oldEntry,entry],75,now),state);
  assert.strictEqual(advanceChallenges(state,[],75,now),state);
});

test('les succès de défis se débloquent même sans saisie et ne comptent qu’une fois',()=>{
  const bonuses=Array.from({length:5},(_,index)=>({
    ...window('short-cardio','weekly',start+index*HOUR),completedAt:start+(index+1)*HOUR,multiplier:1.5,
  }));
  const summary=calculateSummary([],bonuses);
  assert.deepEqual(summary.unlocks.map(unlock=>unlock.id),['challenge-first','challenge-weekly-5']);
  assert.equal(summary.challengeCounts['challenges-weekly'],5);
  assert.equal(summary.domainXp,1100);
});

test('un défi incompatible est mis de côté et retrouvé intact en revenant au profil de départ',()=>{
  const challenge=CHALLENGES.daily.find(item=>item.name==='Le plein, chef');
  const daily={...window(challenge.id),goal:'bulk',weightKg:75};
  const bulk={settings:{goal:'bulk',preferences:['food']},measurements:[]};
  const loss={settings:{goal:'loss',preferences:[]},measurements:[]};
  const before=active(daily);
  const switched=advanceChallenges(before,[],75,start+HOUR,undefined,loss);
  assert.notEqual(switched.active.daily.challengeId,challenge.id);
  assert.equal(switched.parked.bulk.daily,daily);
  const restored=advanceChallenges(switched,[],95,start+2*HOUR,undefined,bulk);
  assert.equal(restored.active.daily,daily);
  assert.match(challengeProgress(restored.active.daily,[],95,start+2*HOUR,bulk)[0].label,/2400 kcal/);
  const again=advanceChallenges(restored,[],75,start+3*HOUR,undefined,loss);
  assert.equal(again.active.daily,switched.active.daily);
});

test('un record de charge utilise uniquement une référence avec le même nombre de répétitions',()=>{
  const challenge=CHALLENGES.daily.find(item=>item.name==='Même nombre, plus lourd');
  const daily=window(challenge.id);
  const before=lift(-HOUR);
  const current=lift(HOUR);
  current.items[0].sets[0].weightKg=105;
  current.items[0].sets[0].reps=9;
  assert.equal(challengeProgress(daily,[before,current],75,start+HOUR)[0].current,0);
  current.items[0].sets[0].reps=10;
  assert.equal(challengeProgress(daily,[before,current],75,start+HOUR)[0].current,1);
});

 test('les défis et leurs bonus se terminent à minuit local, sans prolongation après réussite',()=>{
  const noon=new Date(2026,11,8,12).getTime();
  const midnight=new Date(2026,11,9,0).getTime();
  const weekEnd=new Date(2026,11,15,0).getTime();
  assert.equal(challengeEnd('daily',noon),midnight);
  assert.equal(challengeEnd('weekly',noon),weekEnd);
  const daily=window('water','daily',noon);
  const next=advanceChallenges(active(daily,window('three-days','weekly',noon)),[],75,noon+HOUR,daily);
  assert.equal(next.bonuses[0].endsAt,midnight);
  assert.equal(challengeMultiplier(noon,next.bonuses),1.5);
  assert.equal(challengeMultiplier(midnight-1,next.bonuses),1.5);
  assert.equal(challengeMultiplier(midnight,next.bonuses),1);
  assert.equal(next.active.daily.endsAt,midnight);
});
test('un défi ancien encore actif est réaligné sur minuit',()=>{
  const noon=new Date(2026,11,8,12).getTime();
  const daily={...window('water','daily',noon),endsAt:noon+DAY};
  const next=advanceChallenges(active(daily,window('three-days','weekly',noon)),[],75,noon+HOUR);
  assert.equal(next.active.daily.endsAt,new Date(2026,11,9).getTime());
});

test('une saisie est consommée dans l’ordre et le reste est disponible pour le défi suivant',()=>{
 const first=CHALLENGES.daily.find(c=>c.name==='Petit compteur');
 const second=CHALLENGES.daily.find(c=>c.name==='Le quart de cent');
 const original=CHALLENGES.daily.slice();const random=Math.random;
 try{
  CHALLENGES.daily.splice(0,CHALLENGES.daily.length,first,second);Math.random=()=>0;
  const e=lift(HOUR);e.items[0].sets[0].reps=30;
  const next=advanceChallenges(active(window(first.id)),[e],75,start+HOUR,undefined,undefined,e.id);
  assert.equal(next.bonuses.filter(b=>b.cadence==='daily').length,1);
  assert.equal(next.active.daily.challengeId,second.id);
  assert.equal(next.active.daily.cursor.offset,20);
  assert.equal(challengeProgress(next.active.daily,[e],75,start+HOUR)[0].current,10);
 }finally{CHALLENGES.daily.splice(0,CHALLENGES.daily.length,...original);Math.random=random;}
});
