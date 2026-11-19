/** Règles de progression déterministes de CorXP — version métier 2. */
export const CURVE = { base: 100, k: 2.627, asymptote: 1.01 } as const;
export const MUSCLE_REFERENCE_KG = {
  pectoraux: 75, epaules: 40, dorsaux: 70, trapezes: 65, lombaires: 60,
  biceps: 30, triceps: 35, avant_bras: 25, abdominaux: 35, obliques: 25,
  fessiers: 110, quadriceps: 100, ischio_jambiers: 55, adducteurs: 50, mollets: 75
} as const;
export type Muscle = keyof typeof MUSCLE_REFERENCE_KG;
export type Skill = Muscle | 'cardio';
export type Contribution = Partial<Record<Skill, number>>;
export type Intensity = 'low' | 'medium' | 'high';
export const INTENSITY = { low: 0.5, medium: 1, high: 1.5 } as const;
export const RULES_VERSION = 2;
export const REFERENCE_TOTAL_KG = Object.values(MUSCLE_REFERENCE_KG).reduce((a, b) => a + b, 0);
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
    if (!(key in MUSCLE_REFERENCE_KG) && !(allowCardio && key === 'cardio')) throw new RangeError('Compétence inconnue');
    if (value === undefined || !Number.isFinite(value) || value < 0 || value > 100) throw new RangeError('Contribution invalide');
    return sum + value;
  }, 0);
  if (Math.abs(total - 100) > 1e-7) throw new RangeError('Contributions différentes de 100 %');
}
const centi = (value: number) => Math.round(value * 100) / 100;

/** Equal relative loads credit equal primary XP; secondary shares keep the muscle weighting. */
export function xpForWeightedSet(weightKg:number,repetitions:number,contributions:Contribution,referenceKg:number,primary:Muscle):XpBreakdown {
  if(!Number.isFinite(weightKg)||weightKg<0)throw new RangeError('Poids invalide');
  if(!Number.isSafeInteger(repetitions)||repetitions<1)throw new RangeError('Répétitions invalides');
  if(!Number.isFinite(referenceKg)||referenceKg<=0)throw new RangeError('Charge de référence invalide');
  assertContributions(contributions,false);
  const primaryPercent=contributions[primary];
  if(!(primary in MUSCLE_REFERENCE_KG)||!primaryPercent)throw new RangeError('Muscle principal absent de la répartition');
  const base=(weightKg/referenceKg)*repetitions*REFERENCE_TOTAL_KG/100;
  const skills:XpBreakdown['skills']={};
  for(const [muscle,percent] of Object.entries(contributions)){
    const key=muscle as Muscle;
    skills[key]=centi(base*(percent!/primaryPercent)*(MUSCLE_REFERENCE_KG[primary]/MUSCLE_REFERENCE_KG[key]));
  }
  return {skills,domainXp:centi(Object.values(skills).reduce((sum,value)=>sum+(value??0),0))};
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
  const total = centi(100 * minutes * INTENSITY[intensity]);
  const skills: XpBreakdown['skills'] = {};
  for (const [skill, percent] of Object.entries(contributions)) {
    skills[skill as Skill] = centi(total * percent! / 100);
  }
  return { domainXp: total, skills };
}

/** Les succès ne créditent que le domaine. */
export function addAchievementReward(practice: XpBreakdown, newAchievementRewards: readonly number[]): XpBreakdown {
  if (newAchievementRewards.some(x => !Number.isFinite(x) || x < 0)) throw new RangeError('Récompense invalide');
  return { skills: { ...practice.skills }, domainXp: centi(practice.domainXp + newAchievementRewards.reduce((a, b) => a + b, 0)) };
}

