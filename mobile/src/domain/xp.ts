export type AllocationRule = Readonly<{ skillId: string; percent: number }>;
export type XpAllocation = Readonly<{ skillId: string; xp: number }>;

// Le calcul de la musculation se fonde sur la charge et les répétitions.
// La convention de charge pour les exercices au poids du corps sera définie plus tard.
export function xpForSet(weightKg: number, repetitions: number): number {
  if (!Number.isFinite(weightKg) || weightKg < 0) {
    throw new RangeError('weightKg doit être un nombre positif ou nul');
  }
  if (!Number.isSafeInteger(repetitions) || repetitions < 1) {
    throw new RangeError('repetitions doit être un entier strictement positif');
  }
  return Math.round(weightKg * repetitions * 100) / 100;
}

// Attributions en centi-XP : la somme conserve exactement le total après arrondi.
// Les centi-XP restants sont attribués par plus fort reste, puis ID alphabétique.
export function allocateXp(totalXp: number, rules: ReadonlyArray<AllocationRule>): XpAllocation[] {
  if (!Number.isFinite(totalXp) || totalXp < 0) {
    throw new RangeError('totalXp doit être positif ou nul');
  }
  if (rules.length === 0) throw new RangeError('Une règle est nécessaire');
  const ids = new Set<string>();
  for (const rule of rules) {
    if (!rule.skillId || ids.has(rule.skillId)) throw new RangeError('ID compétence invalide ou dupliqué');
    if (!Number.isFinite(rule.percent) || rule.percent < 0 || rule.percent > 100) {
      throw new RangeError('Pourcentage invalide');
    }
    ids.add(rule.skillId);
  }
  const sum = rules.reduce((acc, rule) => acc + rule.percent, 0);
  if (Math.abs(sum - 100) > 1e-7) throw new RangeError('Les pourcentages doivent totaliser 100');

  const totalUnits = Math.round(totalXp * 100);
  const units = rules.map(rule => {
    const exact = totalUnits * rule.percent / 100;
    const base = Math.floor(exact);
    return { skillId: rule.skillId, base, remainder: exact - base };
  });
  let remaining = totalUnits - units.reduce((acc, unit) => acc + unit.base, 0);
  for (const unit of [...units].sort((a, b) => b.remainder - a.remainder || a.skillId.localeCompare(b.skillId))) {
    if (remaining <= 0) break;
    unit.base += 1;
    remaining -= 1;
  }
  return units.map(unit => ({ skillId: unit.skillId, xp: unit.base / 100 }));
}
