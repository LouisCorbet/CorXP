import { CHALLENGES } from './challengeSelection';
import { isCompatible, EMPTY_CHALLENGE_CONTEXT, type ChallengeContext, type Goal } from './challengeGoals';
import { calculateSummary, type ActivityEntry } from './activity';
import { LEGACY_CHALLENGES, type Metric, type Attestation, type Cadence, type Challenge, type Rule } from './challengeCatalog';
import { EXERCISES, getExercise } from './exercises';

const DAY = 86_400_000;
export const CADENCES = ['daily', 'weekly'] as const;
// Calendar days, in the device's local timezone. On a 25-hour DST day,
// the previous midnight is used if necessary to respect the elapsed-time cap.
// A single long calendar day is the unavoidable exception to both constraints.
export function challengeEnd(cadence:Cadence,start:number):number {
  const days=cadence==='daily'?1:7;
  const end=new Date(start);
  end.setHours(0,0,0,0);
  end.setDate(end.getDate()+days);
  if(cadence==='weekly'&&end.getTime()-start>7*DAY)end.setDate(end.getDate()-1);
  return end.getTime();
}
function alignWindow<T extends ChallengeWindow>(window:T):T {
  const endsAt=Math.min(window.endsAt,challengeEnd(window.cadence,window.startsAt));
  return endsAt===window.endsAt?window:{...window,endsAt};
}
function renewedStart(cadence:Cadence,expiredAt:number,now:number):number {
  // Advance by calendar days rather than milliseconds (DST-safe).
  const start=new Date(expiredAt);
  const days=cadence==='daily'?1:7;
  const today=new Date(now);today.setHours(0,0,0,0);
  const calendarIndex=(d:Date)=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAY;
  const skipped=Math.max(0,Math.floor((calendarIndex(today)-calendarIndex(start))/days));
  start.setDate(start.getDate()+skipped*days);
  while(challengeEnd(cadence,start.getTime())<=now)start.setTime(challengeEnd(cadence,start.getTime()));
  return start.getTime();
}

export type ChallengeCursor = {entryId:string;setIndex:number;offset:number};
export type ChallengeWindow = {
  cursor?:ChallengeCursor;
  challengeId: string;
  cadence: Cadence;
  startsAt: number;
  endsAt: number;
  confirmed: Attestation[];
  goal?:Goal;
  weightKg?:number;
  leanKg?:number;
};
export type ChallengeBonus = ChallengeWindow & { multiplier: number; completedAt?: number };
export type ChallengeState = {
  active: Partial<Record<Cadence,ChallengeWindow>>;
  bonuses: ChallengeBonus[];
  parked?:Partial<Record<Goal,Partial<Record<Cadence,ChallengeWindow>>>>;
};
export const EMPTY_CHALLENGES: ChallengeState = {active:{},bonuses:[]};

type Row = { setIndex:number; offset:number; size:number; whole:boolean; exerciseId: string; day: string; at: number; reps: number; seconds: number; weightKg:number; intensity?:string; entryId:string; templateId?:string };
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
  return [...entries].sort((a,b)=>a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id)).flatMap(entry=>{
    let setIndex=0;
    return entry.items.flatMap(item=>item.sets.map(set=>({
      exerciseId:item.exerciseId,day:entry.localDay,at:Date.parse(entry.createdAt),
      reps:'seconds' in set?0:set.reps,seconds:'seconds' in set?set.seconds:0,
      weightKg:'seconds' in set?0:set.weightKg,intensity:'seconds' in set?set.intensity:undefined,
      entryId:entry.id,templateId:entry.templateId,setIndex:setIndex++,offset:0,
      size:'seconds' in set?set.seconds:set.reps,whole:true
    })));
  });
}

function compareCursor(row:Row,c:ChallengeCursor):number{
  return row.entryId.localeCompare(c.entryId)||row.setIndex-c.setIndex;
}
function fragment(row:Row,from:number,to:number):Row{
  return {...row,offset:from,reps:row.reps?to-from:0,seconds:row.seconds?to-from:0,whole:from===0&&to===row.size};
}
function eligibleRows(window:ChallengeWindow,rows:Row[],now:number):Row[]{
  return rows.flatMap(row=>{
    if(row.at<window.startsAt||row.at>=window.endsAt||row.at>now)return [];
    const c=window.cursor;
    if(!c||row.at!==window.startsAt)return [row];
    const cmp=compareCursor(row,c);
    if(cmp<0)return [];
    if(cmp>0)return [row];
    return c.offset<row.size?[fragment(row,c.offset,row.size)]:[];
  });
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

function attestationLabel(key: Attestation, weightKg: number, leanKg?:number): string {
  switch (key) {
    case 'calories': return `J’ai atteint le seuil du défi de ${Math.round(weightKg*32)} kcal durant le défi`;
    case 'lean-protein': return leanKg===undefined?'Atteindre la cible calculée à partir de la masse maigre':`J’ai consommé au moins ${Math.round(leanKg*2)} g de protéines durant le défi`;
    case 'water-breaks': return 'J’ai bu de l’eau à trois moments différents durant le défi';
    case 'water': return 'J’ai bu 2 L d’eau durant le défi';
    case 'sleep': return 'J’ai dormi au moins 8 h (réveil durant le défi)';
    case 'protein': return `J’ai consommé au moins ${Math.round(weightKg*1.6)} g de protéines durant le défi`;
  }
}

export function describeChallengeRule(rule: Rule, weightKg: number, leanKg?:number):string {
  switch (rule.type) {
    case 'record': return rule.metric==='repeat'? `Reproduis une série déjà réalisée sur ${rule.target} exercice(s) au choix (au moins ${rule.minimumReps} répétition(s))`
      : `Sur ${rule.metric==='load'?rule.target:1} exercice(s) au choix, ${rule.metric==='load'?'augmente la charge à répétitions identiques et bats ton meilleur poids':`améliore ton meilleur nombre de répétitions à la même charge de ${rule.target} ou plus`} (référence : au moins ${rule.minimumReps} répétition(s))`;
    case 'discovery': return `Enregistre ${rule.target} exercice(s) au choix ${rule.inactiveDays?`absent(s) depuis ${rule.inactiveDays} jours ou plus`:'jamais pratiqué(s)'}`;
    case 'measure': return rule.fat?'Enregistre une mesure de masse grasse dans le profil':'Enregistre ton poids dans le profil';
    case 'attendance': return `Enregistre ${rule.target} jour(s) ${rule.activity==='cardio'?'de cardio':rule.activity==='strength'?'de musculation':'d’activité'}${rule.spread?' avec une activité dans chaque partie de la semaine':''}`;
    case 'block': return `Enregistre ${rule.count} bloc(s) de ${rule.target/60} min de ${metricLabel(rule.metric)}`;
    case 'template': return `Valide ${rule.target} séance(s) issue(s) d’une saisie type`;
    case 'achievement': return `${rule.target} nouveau(x) succès de musculation`;
    case 'attest': return attestationLabel(rule.key,weightKg,leanKg);
    case 'days': return `Sur ${rule.target} jours distincts, chaque jour : ${rule.rules.map(child=>describeChallengeRule(child,weightKg,leanKg)).join(' + ')}`;
    case 'exercise': return `${rule.target} exercice(s) avec ${rule.series} série(s) chacun${rule.days?` par jour sur ${rule.days} jours`:''}${rule.inactiveDays?` (déjà pratiqués, absents depuis ${rule.inactiveDays} j)`:''}`;
    case 'total': {
      const group = rule.group ? ` · ${groupNames[rule.group]??getExercise(rule.group)?.name??rule.group}` : '';
      const amount = rule.metric==='series' ? `${rule.target} série(s)` : rule.metric==='reps' ? `${rule.target} répétition(s)`
        : rule.metric==='kg' ? `${rule.target} kg de charge cumulée` : `${rule.target<60?`${rule.target} s`:`${rule.target/60} min`} de ${metricLabel(rule.metric)}`;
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

const metricLabel=(metric:Metric)=>({
  cardio:'cardio','low-cardio':'cardio à basse intensité','medium-cardio':'cardio à intensité moyenne',
  'high-cardio':'cardio à haute intensité',timed:'travail chronométré',gainage:'gainage',
} as Partial<Record<Metric,string>>)[metric]??metric;

function matchesMetric(row:Row,metric:Metric):boolean{
  if(metric==='series')return row.reps>0&&row.whole;
  if(metric==='reps')return row.reps>0;
  if(metric==='kg')return row.reps>0&&row.weightKg>0;
  if(metric==='gainage')return row.seconds>0&&row.exerciseId.startsWith('gainage-');
  if(metric==='timed')return row.seconds>0&&getExercise(row.exerciseId)?.kind==='timed';
  return row.seconds>0&&getExercise(row.exerciseId)?.kind==='cardio'&&
    (metric==='cardio'||metric===(row.intensity??'medium')+'-cardio');
}

function evaluate(rule: Rule, rows: Row[], history: Row[], window: ChallengeWindow, weightKg: number, context:ChallengeContext, now:number): Check[] {
  const label = describeChallengeRule(rule,weightKg,window.leanKg);
  switch (rule.type) {
    case 'record': {
      const prior=groupBy(history.filter(row=>row.at<window.startsAt&&row.reps>=rule.minimumReps),'exerciseId');
      const successes=rows.filter(row=>row.reps>0&&row.whole).filter(row=>{
        const old=prior.get(row.exerciseId)??[];
        if(rule.metric==='repeat')return old.some(set=>set.reps===row.reps&&set.weightKg===row.weightKg);
        const comparable=old.filter(set=>rule.metric==='reps'?set.weightKg===row.weightKg:set.reps===row.reps&&set.weightKg>0);
        if(!comparable.length)return false;
        const baseline=Math.max(...comparable.map(set=>rule.metric==='reps'?set.reps:set.weightKg));
        return rule.metric==='reps'?row.reps>=baseline+rule.target:row.weightKg>baseline;
      });
      return [{label,current:groupBy(successes,'exerciseId').size,target:rule.metric==='reps'?1:rule.target}];
    }
    case 'discovery': {
      const prior=history.filter(row=>row.at<window.startsAt);
      const known=new Set(prior.map(row=>row.exerciseId));
      const inactive=rule.inactiveDays?inactiveExercises(prior,window.startsAt,rule.inactiveDays):null;
      return [{label,current:groupBy(rows.filter(row=>inactive?inactive.has(row.exerciseId):!known.has(row.exerciseId)),'exerciseId').size,target:rule.target}];
    }
    case 'measure': return [{label,current:Number(context.measurements.some(item=>
      item.at>=window.startsAt&&item.at<window.endsAt&&item.at<=now&&(!rule.fat||item.fat!==undefined))),target:1}];
    case 'attendance': {
      const eligible=rows.filter(row=>rule.activity==='all'||(rule.activity==='strength'?row.reps>0:matchesMetric(row,'cardio')));
      const checks=[{label,current:groupBy(eligible,'day').size,target:rule.target}];
      if(rule.spread){
        const midpoint=window.startsAt+3*DAY;
        checks.push({label:'Jours 1 à 3',current:Number(eligible.some(row=>row.at<midpoint)),target:1},
          {label:'Jours 4 à 7',current:Number(eligible.some(row=>row.at>=midpoint)),target:1});
      }
      return checks;
    }
    case 'template': return [{label,current:new Set(rows.filter(row=>row.templateId&&(!window.cursor||row.at!==window.startsAt||row.entryId!==window.cursor.entryId)).map(row=>row.entryId)).size,target:rule.target}];
    case 'block': return [{label,current:rows.filter(row=>row.whole&&matchesMetric(row,rule.metric)&&row.seconds>=rule.target).length,target:rule.count}];
    case 'achievement': throw new Error('Un succès se vérifie sur l’historique des saisies');
    case 'attest': return [{label,current:Number(window.confirmed.includes(rule.key)),target:1,attestation:rule.key}];
    case 'days': {
      const current = [...groupBy(rows,'day').values()].filter(day=>
        rule.rules.every(child=>evaluate(child,day,history,window,weightKg,context,now).every(check=>check.current>=check.target))
      ).length;
      return [{label,current,target:rule.target}];
    }
    case 'exercise': {
      const eligible = rule.inactiveDays ? inactiveExercises(history,window.startsAt,rule.inactiveDays) : null;
      const groups = groupBy(rows.filter(row=>row.reps>0&&row.whole&&(!eligible||eligible.has(row.exerciseId))),'exerciseId');
      const qualifiedDays = (sets: Row[])=>[...groupBy(sets,'day').values()].filter(day=>day.length>=rule.series).length;
      const current = [...groups.values()].filter(sets=>rule.days?qualifiedDays(sets)>=rule.days:sets.length>=rule.series).length;
      if (rule.days && rule.target===1) {
        return [{label,current:Math.max(0,...[...groups.values()].map(qualifiedDays)),target:rule.days}];
      }
      const names = eligible ? EXERCISES.filter(exercise=>eligible.has(exercise.id)).map(exercise=>exercise.name) : [];
      return [{label:names.length?`${label}\nÉligibles : ${names.join(', ')}`:label,current,target:rule.target}];
    }
    case 'total': {
      const relevant=rows.filter(row=>matches(row.exerciseId,rule.group)&&matchesMetric(row,rule.metric));
      const timed=!['series','reps','kg'].includes(rule.metric);
      const value=relevant.reduce((sum,row)=>sum+(timed?row.seconds:rule.metric==='kg'?row.reps*row.weightKg:rule.metric==='reps'?row.reps:1),0);
      const checks:Check[]=[{label:timed?`${label} (secondes)`:label,current:value,target:rule.target}];
      if (rule.exercises) checks.push({label:'Exercices distincts',current:groupBy(relevant,'exerciseId').size,target:rule.exercises});
      if (rule.days) checks.push({label:'Jours distincts',current:groupBy(relevant,'day').size,target:rule.days});
      return checks;
    }
  }
}

export function getChallenge(window: ChallengeWindow): Challenge | undefined {
  return CHALLENGES[window.cadence].find(challenge=>challenge.id===window.challengeId)
    ?? LEGACY_CHALLENGES[window.cadence].find(challenge=>challenge.id===window.challengeId);
}

function progressFor(window: ChallengeWindow, entries: readonly ActivityEntry[], rows: Row[], weightKg: number, now: number, context:ChallengeContext=EMPTY_CHALLENGE_CONTEXT) {
  const eligible = eligibleRows(window,rows,now);
  return getChallenge(window)?.rules.flatMap(rule=>{
    if(rule.type!=='achievement')return evaluate(rule,eligible,rows,window,window.weightKg??weightKg,context,now);
    const current=calculateSummary(entries).unlocks.filter(unlock=>{
      const at=Date.parse(unlock.at);
      return at>=window.startsAt&&at<window.endsAt&&at<=now&&!(window.cursor&&at===window.startsAt&&unlock.entryId&&unlock.entryId.localeCompare(window.cursor.entryId)<=0);
    }).length;
    return [{label:describeChallengeRule(rule,weightKg),current,target:rule.target}];
  })??[];
}

export function challengeProgress(window: ChallengeWindow, entries: readonly ActivityEntry[], weightKg: number, now: number, context:ChallengeContext=EMPTY_CHALLENGE_CONTEXT) {
  return progressFor(window,entries,rowsFrom(entries),weightKg,now,context);
}

function draw(cadence:Cadence,start:number,rows:Row[],weightKg:number,context:ChallengeContext,previous?:string):ChallengeWindow{
  const fat=context.measurements.find(item=>item.at<=start&&item.fat!==undefined)?.fat;
  const eligible=CHALLENGES[cadence].filter(challenge=>isCompatible(challenge,context.settings)&&challenge.rules.every(rule=>{
    if(rule.type==='attest'&&rule.key==='lean-protein')return fat!==undefined;
    if(rule.type==='record')return rows.some(row=>row.at<start&&row.reps>=rule.minimumReps&&(rule.metric!=='load'||row.weightKg>0));
    if(rule.type==='discovery'&&rule.inactiveDays)return inactiveExercises(rows,start,rule.inactiveDays).size>=rule.target;
    if(rule.type==='template')return rows.some(row=>row.templateId);
    if(rule.type==='measure')return !context.measurements.some(item=>
      (!rule.fat||item.fat!==undefined)&&item.at>start-7*DAY&&item.at<=start);
    return true;
  }));
  const alternatives=eligible.filter(challenge=>challenge.id!==previous);
  const choices=alternatives.length?alternatives:eligible;
  const preferred=choices.filter(challenge=>challenge.preference||
    (context.settings.goal==='loss'&&challenge.rules.some(rule=>rule.type==='total'&&rule.metric==='low-cardio')));
  const pool=preferred.length&&Math.random()<0.6?preferred:choices;
  const choice=pool[Math.floor(Math.random()*pool.length)];
  return {challengeId:choice.id,cadence,startsAt:start,endsAt:challengeEnd(cadence,start),confirmed:[],
    goal:context.settings.goal,weightKg,leanKg:fat===undefined?undefined:weightKg*(1-fat/100)};
}

export function advanceChallenges(state: ChallengeState, entries: readonly ActivityEntry[], weightKg: number, now: number,
  confirmation?: ChallengeWindow, context:ChallengeContext=EMPTY_CHALLENGE_CONTEXT, submittedId?:string): ChallengeState {
  const rows = rowsFrom(entries);
  let next = state;
  const bonuses=state.bonuses.map(bonus=>bonus.endsAt>now?{...bonus,endsAt:Math.min(bonus.endsAt,Math.max(challengeEnd(bonus.cadence,bonus.startsAt),bonus.completedAt??bonus.startsAt))}:bonus);
  if(bonuses.some((bonus,i)=>bonus.endsAt!==state.bonuses[i].endsAt))next={...next,bonuses};
  for (const cadence of CADENCES) {
    const previous = state.active[cadence];
    let window = previous?alignWindow(previous):undefined;
    const goal=context.settings.goal;
    const parked=next.parked?.[goal]?.[cadence];
    const saved=parked?alignWindow(parked):undefined;
    if(window&&window.goal!==undefined&&window.goal!==goal){
      const challenge=getChallenge(window);
      if((saved&&now<saved.endsAt)||(challenge?.profiles&&!challenge.profiles.includes(goal))){
        if(now<window.endsAt)next={...next,parked:{...next.parked,[window.goal]:{...next.parked?.[window.goal],[cadence]:window}}};
        window=saved&&now<saved.endsAt?saved:undefined;
        if(window)next={...next,parked:{...next.parked,[goal]:{...next.parked?.[goal],[cadence]:undefined}}};
      }
    }
    if (!window || !getChallenge(window) || now>=window.endsAt) {
      const start = window && now>=window.endsAt
        ? renewedStart(cadence,window.endsAt,now)
        : now;
      window = draw(cadence,start,rows,weightKg,context,previous?.challengeId);
    }
    let checks = progressFor(window,entries,rows,weightKg,now,context);
    if (confirmation && previous && window.startsAt===previous.startsAt && window.challengeId===previous.challengeId && confirmation.cadence===cadence
      && confirmation.startsAt===window.startsAt && confirmation.challengeId===window.challengeId && JSON.stringify(confirmation.cursor)===JSON.stringify(window.cursor)
      && checks.every(check=>check.attestation||check.current>=check.target)) {
      const confirmed = checks.flatMap(check=>check.attestation?[check.attestation]:[]);
      if (confirmed.length) {
        window = {...window,confirmed};
        checks = progressFor(window,entries,rows,weightKg,now,context);
      }
    }
    while (checks.length&&checks.every(check=>check.current>=check.target)) {
      const completedChallenge:Challenge=getChallenge(window)!;
      const bonus:ChallengeBonus={...window,multiplier:completedChallenge.multiplier,completedAt:now};
      const submitted:ActivityEntry|undefined=submittedId?entries.find(entry=>entry.id===submittedId):undefined;
      const candidates:Row[]=submitted?eligibleRows(window,rows,now).filter(row=>row.entryId===submitted.id):[];
      // For manual confirmations and edits, retain the previous renewal semantics.
      let boundary:Row|undefined;
      if(candidates.length&&!confirmation){
        const prior=rows.filter(row=>row.entryId!==submittedId);
        const earlier=entries.filter(entry=>entry.id!==submittedId);
        const accepted:Row[]=[];
        // Achievements and templates use the complete entry and are indivisible.
        const indivisible:boolean=completedChallenge.rules.some((rule:Rule)=>rule.type==='achievement'||rule.type==='template'||rule.type==='measure'||rule.type==='attest');
        const complete=(partial:Row[])=>progressFor(window!,indivisible?entries:earlier,[...prior,...accepted,...partial],weightKg,now,context).every(check=>check.current>=check.target);
        if(indivisible){boundary=candidates[candidates.length-1];}
        else if(!complete([])){
          for(const row of candidates){
            if(complete([row])){
              // Monotone totals may complete inside a series; series/record/block rules only
              // see whole rows. Binary search avoids iterating through every repetition.
              let low=row.offset+1,high=row.offset+row.reps+row.seconds;
              while(low<high){
                const mid=Math.floor((low+high)/2);
                if(complete([fragment(row,row.offset,mid)]))high=mid;else low=mid+1;
              }
              boundary=fragment(row,row.offset,low);break;
            }
            accepted.push(row);
          }
        }
      }
      next={...next,bonuses:[...next.bonuses,bonus]};
      if(!boundary){
        const start=rows.some(row=>row.at===now)?now+1:now;
        window=draw(cadence,start,rows,weightKg,context,completedChallenge.id);
        break;
      }
      const cursor:ChallengeCursor={entryId:boundary.entryId,setIndex:boundary.setIndex,offset:boundary.offset+boundary.reps+boundary.seconds};
      // The next window begins at the very next repetition, not the next entry.
      window={...draw(cadence,boundary.at,rows,weightKg,context,completedChallenge.id),cursor};
      checks=progressFor(window,entries,rows,weightKg,now,context);
      if(!eligibleRows(window,rows,now).some(row=>row.entryId===submittedId))break;
    }
    if (window!==previous) next = {...next,active:{...next.active,[cadence]:window}};
  }
  return next;
}

export function challengeMultiplier(at: number, bonuses: readonly ChallengeBonus[]): number {
  return bonuses.reduce((multiplier,bonus)=>bonus.startsAt<=at&&at<bonus.endsAt?multiplier*bonus.multiplier:multiplier,1);
}
