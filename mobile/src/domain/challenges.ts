import { calculateSummary, type ActivityEntry } from './activity';
import { CHALLENGES, type Attestation, type Cadence, type Challenge, type Rule } from './challengeCatalog';
import { EXERCISES, getExercise } from './exercises';

const DAY = 86_400_000;
export const CADENCES = ['daily', 'weekly'] as const;
const duration = {daily:DAY,weekly:7*DAY};

export type ChallengeWindow = {
  challengeId: string;
  cadence: Cadence;
  startsAt: number;
  endsAt: number;
  confirmed: Attestation[];
};
export type ChallengeBonus = ChallengeWindow & { multiplier: number; completedAt?: number };
export type ChallengeState = {
  active: Partial<Record<Cadence,ChallengeWindow>>;
  bonuses: ChallengeBonus[];
};
export const EMPTY_CHALLENGES: ChallengeState = {active:{},bonuses:[]};

type Row = { exerciseId: string; day: string; at: number; reps: number; seconds: number };
type Check = { label: string; current: number; target: number; attestation?: Attestation };

const groupNames: Record<string,string> = {
  couche:'développé couché', militaire:'développé militaire',
  fentes:'fentes', laterales:'élévations latérales', ecartes:'écartés',
  jambes:'exercices jambes', 'hors-pompes':'exercices hors pompes',
  'fentes-roumain':'fentes ou soulevé de terre roumain',
};
const matches = (id: string, group?: string): boolean => {
  if (!group) return true;
  switch (group) {
    case 'couche': return ['dc-barre','dc-halteres','dc-machine','dc-convergente','dc-prise-serree'].includes(id);
    case 'militaire': return id.startsWith('dm-');
    case 'fentes': return id.startsWith('fentes-');
    case 'laterales': return id.startsWith('elevations-laterales-');
    case 'ecartes': return id.startsWith('fly-') || id === 'ecartes-poulie' || id === 'pec-deck';
    case 'jambes': return ['quadriceps','ischio_jambiers','fessiers','adducteurs','mollets'].some(muscle=>muscle===getExercise(id)?.dominant);
    case 'hors-pompes': return id !== 'pompes';
    case 'fentes-roumain': return id.startsWith('fentes-') || id === 'sdterre-roumain';
    default: return id === group;
  }
};

function rowsFrom(entries: readonly ActivityEntry[]): Row[] {
  return entries.flatMap(entry=>entry.items.flatMap(item=>item.sets.map(set=>({
    exerciseId:item.exerciseId, day:entry.localDay, at:Date.parse(entry.createdAt),
    reps:'seconds' in set?0:set.reps, seconds:'seconds' in set?set.seconds:0,
  }))));
}

function groupBy(rows: Row[], key: 'day' | 'exerciseId'): Map<string,Row[]> {
  const groups = new Map<string,Row[]>();
  for (const row of rows) {
    const group = groups.get(row[key]);
    if (group) group.push(row);
    else groups.set(row[key],[row]);
  }
  return groups;
}

function attestationLabel(key: Attestation, weightKg: number): string {
  switch (key) {
    case 'water': return 'J’ai bu 2 L d’eau durant le défi';
    case 'sleep': return 'J’ai dormi au moins 8 h (réveil durant le défi)';
    case 'protein': return `J’ai consommé au moins ${Math.round(weightKg*1.6)} g de protéines durant le défi`;
  }
}

function describe(rule: Rule, weightKg: number): string {
  switch (rule.type) {
    case 'achievement': return `${rule.target} nouveau(x) succès de musculation`;
    case 'attest': return attestationLabel(rule.key,weightKg);
    case 'days': return `Sur ${rule.target} jours distincts, chaque jour : ${rule.rules.map(child=>describe(child,weightKg)).join(' + ')}`;
    case 'exercise': return `${rule.target} exercice(s) avec ${rule.series} série(s) chacun${rule.days?` par jour sur ${rule.days} jours`:''}${rule.inactiveDays?` (déjà pratiqués, absents depuis ${rule.inactiveDays} j)`:''}`;
    case 'total': {
      const group = rule.group ? ` · ${groupNames[rule.group]??getExercise(rule.group)?.name??rule.group}` : '';
      const amount = rule.metric==='series' ? `${rule.target} série(s)` : rule.metric==='reps' ? `${rule.target} répétition(s)`
        : `${rule.target<60?`${rule.target} s`:`${rule.target/60} min`} de ${rule.metric}`;
      return `${amount}${group}${rule.exercises?` sur ${rule.exercises} exercices ou plus`:''}${rule.days?` sur ${rule.days} jours distincts ou plus`:''}`;
    }
  }
}

function inactiveExercises(rows: Row[], start: number, days: number): Set<string> {
  const last = new Map<string,number>();
  for (const row of rows) {
    if (row.reps>0 && row.at<start) last.set(row.exerciseId,Math.max(row.at,last.get(row.exerciseId)??0));
  }
  return new Set([...last].filter(([,at])=>at<=start-days*DAY).map(([id])=>id));
}

function evaluate(rule: Rule, rows: Row[], history: Row[], window: ChallengeWindow, weightKg: number): Check[] {
  const label = describe(rule,weightKg);
  switch (rule.type) {
    case 'achievement': throw new Error('Un succès se vérifie sur l’historique des saisies');
    case 'attest': return [{label,current:Number(window.confirmed.includes(rule.key)),target:1,attestation:rule.key}];
    case 'days': {
      const current = [...groupBy(rows,'day').values()].filter(day=>
        rule.rules.every(child=>evaluate(child,day,history,window,weightKg).every(check=>check.current>=check.target))
      ).length;
      return [{label,current,target:rule.target}];
    }
    case 'exercise': {
      const eligible = rule.inactiveDays ? inactiveExercises(history,window.startsAt,rule.inactiveDays) : null;
      const groups = groupBy(rows.filter(row=>row.reps>0&&(!eligible||eligible.has(row.exerciseId))),'exerciseId');
      const qualifiedDays = (sets: Row[])=>[...groupBy(sets,'day').values()].filter(day=>day.length>=rule.series).length;
      const current = [...groups.values()].filter(sets=>rule.days?qualifiedDays(sets)>=rule.days:sets.length>=rule.series).length;
      if (rule.days && rule.target===1) {
        return [{label,current:Math.max(0,...[...groups.values()].map(qualifiedDays)),target:rule.days}];
      }
      const names = eligible ? EXERCISES.filter(exercise=>eligible.has(exercise.id)).map(exercise=>exercise.name) : [];
      return [{label:names.length?`${label}\nÉligibles : ${names.join(', ')}`:label,current,target:rule.target}];
    }
    case 'total': {
      const relevant = rows.filter(row=>{
        if (!matches(row.exerciseId,rule.group)) return false;
        if (rule.metric==='series'||rule.metric==='reps') return row.reps>0;
        if (rule.metric==='cardio') return row.seconds>0 && getExercise(row.exerciseId)?.kind==='cardio';
        return row.seconds>0 && row.exerciseId.startsWith('gainage-');
      });
      const timed = rule.metric==='cardio'||rule.metric==='gainage';
      const value = relevant.reduce((sum,row)=>sum+(timed?row.seconds:rule.metric==='reps'?row.reps:1),0);
      const checks: Check[] = [{label:timed?`${label} (secondes)`:label,current:value,target:rule.target}];
      if (rule.exercises) checks.push({label:'Exercices distincts',current:groupBy(relevant,'exerciseId').size,target:rule.exercises});
      if (rule.days) checks.push({label:'Jours distincts',current:groupBy(relevant,'day').size,target:rule.days});
      return checks;
    }
  }
}

export function getChallenge(window: ChallengeWindow): Challenge | undefined {
  return CHALLENGES[window.cadence].find(challenge=>challenge.id===window.challengeId);
}

function progressFor(window: ChallengeWindow, entries: readonly ActivityEntry[], rows: Row[], weightKg: number, now: number) {
  const eligible = rows.filter(row=>row.at>=window.startsAt&&row.at<window.endsAt&&row.at<=now);
  return getChallenge(window)?.rules.flatMap(rule=>{
    if(rule.type!=='achievement')return evaluate(rule,eligible,rows,window,weightKg);
    const current=calculateSummary(entries).unlocks.filter(unlock=>{
      const at=Date.parse(unlock.at);
      return at>=window.startsAt&&at<window.endsAt&&at<=now;
    }).length;
    return [{label:describe(rule,weightKg),current,target:rule.target}];
  })??[];
}

export function challengeProgress(window: ChallengeWindow, entries: readonly ActivityEntry[], weightKg: number, now: number) {
  return progressFor(window,entries,rowsFrom(entries),weightKg,now);
}

function draw(cadence: Cadence, start: number, rows: Row[], weightKg: number, previous?: string): ChallengeWindow {
  const candidates = CHALLENGES[cadence].filter(challenge=>challenge.id!==previous && challenge.rules.every(rule=>{
    if (rule.type==='attest'&&rule.key==='protein') return Number.isFinite(weightKg)&&weightKg>0;
    if (rule.type==='exercise'&&rule.inactiveDays) return inactiveExercises(rows,start,rule.inactiveDays).size>=rule.target;
    return true;
  }));
  const choice = candidates[Math.floor(Math.random()*candidates.length)];
  return {challengeId:choice.id,cadence,startsAt:start,endsAt:start+duration[cadence],confirmed:[]};
}

export function advanceChallenges(state: ChallengeState, entries: readonly ActivityEntry[], weightKg: number, now: number,
  confirmation?: ChallengeWindow): ChallengeState {
  const rows = rowsFrom(entries);
  let next = state;
  for (const cadence of CADENCES) {
    const previous = state.active[cadence];
    let window = previous;
    if (!window || !getChallenge(window) || now>=window.endsAt) {
      const start = window && now>=window.endsAt
        ? window.endsAt+Math.floor((now-window.endsAt)/duration[cadence])*duration[cadence]
        : now;
      window = draw(cadence,start,rows,weightKg,previous?.challengeId);
    }
    const challenge = getChallenge(window)!;
    let checks = progressFor(window,entries,rows,weightKg,now);
    if (confirmation && window===previous && confirmation.cadence===cadence
      && confirmation.startsAt===window.startsAt && confirmation.challengeId===window.challengeId
      && checks.every(check=>check.attestation||check.current>=check.target)) {
      const confirmed = checks.flatMap(check=>check.attestation?[check.attestation]:[]);
      if (confirmed.length) {
        window = {...window,confirmed};
        checks = progressFor(window,entries,rows,weightKg,now);
      }
    }
    if (checks.every(check=>check.current>=check.target)) {
      const bonus = {...window,multiplier:challenge.multiplier,completedAt:now};
      // Prevent the last qualifying entry from counting towards the next challenge.
      const start = rows.some(row=>row.at===now)?now+1:now;
      next = {...next,bonuses:[...next.bonuses,bonus]};
      window = draw(cadence,start,rows,weightKg,challenge.id);
    }
    if (window!==previous) next = {...next,active:{...next.active,[cadence]:window}};
  }
  return next;
}

export function challengeMultiplier(at: number, bonuses: readonly ChallengeBonus[]): number {
  return bonuses.reduce((multiplier,bonus)=>bonus.startsAt<=at&&at<bonus.endsAt?multiplier*bonus.multiplier:multiplier,1);
}
