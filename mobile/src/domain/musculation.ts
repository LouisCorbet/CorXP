import { allocateXp } from './xp';
/** Règles de progression déterministes de CorXP — version métier 3. */
export const CURVE = { base: 100, k: 2.627, asymptote: 1.01 } as const;
export const MUSCLES=['pectoraux','epaules','dorsaux','trapezes','lombaires','biceps','triceps','avant_bras','abdominaux','obliques','fessiers','quadriceps','ischio_jambiers','adducteurs','mollets'] as const;
export type Muscle=typeof MUSCLES[number];
export type Skill = Muscle | 'cardio';
export type Contribution = Partial<Record<Skill, number>>;
export type Intensity = 'low' | 'medium' | 'high';
export const INTENSITY = { low: 0.5, medium: 1, high: 1.5 } as const;
export const RULES_VERSION = 3;
export const XP_PER_REFERENCE_SET=100;
export const XP_PER_CARDIO_MINUTE=20;
export type XpBreakdown = { domainXp: number; skills: Partial<Record<Skill, number>> };

export function xpToNextLevel(level: number): number {
  if (!Number.isSafeInteger(level) || level < 1) throw new RangeError('Niveau invalide');
  return Math.ceil(CURVE.base * Math.pow(level, CURVE.asymptote + CURVE.k / Math.log(level + 1)));
}

export function progressFromTotalXp(totalXp: number): { level: number; earnedInLevel: number; requiredForNext: number } {
  if (!Number.isFinite(totalXp) || totalXp < 0) throw new RangeError('XP invalides');
  let level = 1;
  let remaining = totalXp;
  while (remaining >= xpToNextLevel(level)) {
    remaining -= xpToNextLevel(level);
    level++;
    if (!Number.isSafeInteger(level)) throw new RangeError('Niveau trop élevé');
  }
  return { level, earnedInLevel: Math.round(remaining * 100) / 100, requiredForNext: xpToNextLevel(level) };
}

function assertContributions(contributions: Contribution, allowCardio: boolean): void {
  const values = Object.entries(contributions);
  if (!values.length) throw new RangeError('Aucune contribution');
  const total = values.reduce((sum, [key, value]) => {
    if (!MUSCLES.includes(key as Muscle) && !(allowCardio && key === 'cardio')) throw new RangeError('Compétence inconnue');
    if (value === undefined || !Number.isFinite(value) || value < 0 || value > 100) throw new RangeError('Contribution invalide');
    return sum + value;
  }, 0);
  if (Math.abs(total - 100) > 1e-7) throw new RangeError('Contributions différentes de 100 %');
}
const centi = (value: number) => Math.round(value * 100) / 100;

/** The domain is calculated first; muscles only receive a proportional allocation of it. */
export function distributePracticeXp(domainXp:number,contributions:Contribution,allowCardio=false):XpBreakdown{
  assertContributions(contributions,allowCardio);
  const total=centi(domainXp);
  const skills=Object.fromEntries(allocateXp(total,Object.entries(contributions).map(([skillId,percent])=>({skillId,percent:percent!})))
    .map(row=>[row.skillId,row.xp])) as XpBreakdown['skills'];
  return {domainXp:total,skills};
}
export function xpForWeightedSet(weightKg:number,repetitions:number,contributions:Contribution,referenceKg:number,referenceRepetitions:number):XpBreakdown {
  if(!Number.isFinite(weightKg)||weightKg<0)throw new RangeError('Poids invalide');
  if(!Number.isSafeInteger(repetitions)||repetitions<1)throw new RangeError('Répétitions invalides');
  if(!Number.isFinite(referenceKg)||referenceKg<=0)throw new RangeError('Charge de référence invalide');
  if(!Number.isSafeInteger(referenceRepetitions)||referenceRepetitions<1)throw new RangeError('Répétitions de référence invalides');
  const total=XP_PER_REFERENCE_SET*(repetitions*weightKg)/(referenceRepetitions*referenceKg);
  return distributePracticeXp(total,contributions);
}

export function effectiveBodyweightKg(bodyweightKg: number, fraction: number, addedKg = 0, assistedKg = 0): number {
  if (![bodyweightKg, fraction, addedKg, assistedKg].every(n => Number.isFinite(n) && n >= 0) || fraction > 1) {
    throw new RangeError('Paramètres de poids du corps invalides');
  }
  return Math.max(0, bodyweightKg * fraction + addedKg - assistedKg);
}

/** La répartition cardio est appliquée à l'XP de base temporelle, sans multiplicateur de force. */
export function xpForCardio(minutes: number, intensity: Intensity, contributions: Contribution): XpBreakdown {
  if (!Number.isFinite(minutes) || minutes <= 0) throw new RangeError('Durée invalide');
  if (!(intensity in INTENSITY)) throw new RangeError('Intensité invalide');
  assertContributions(contributions, true);
  if (!contributions.cardio || contributions.cardio <= 50) throw new RangeError('Cardio doit être majoritaire');
  return distributePracticeXp(XP_PER_CARDIO_MINUTE*minutes*INTENSITY[intensity],contributions,true);
}

/** Les succès ne créditent que le domaine. */
export function addAchievementReward(practice: XpBreakdown, newAchievementRewards: readonly number[]): XpBreakdown {
  if (newAchievementRewards.some(x => !Number.isFinite(x) || x < 0)) throw new RangeError('Récompense invalide');
  return { skills: { ...practice.skills }, domainXp: centi(practice.domainXp + newAchievementRewards.reduce((a, b) => a + b, 0)) };
}

