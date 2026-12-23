import type { ActivityEntry, EntryExercise } from './activity';
import { getExercise } from './exercises';

// Une série de force inclut un temps moyen pour le repos et la préparation.
const SECONDS_PER_REP = 3;
const REST_AND_SETUP_SECONDS = 120;
const STRENGTH_MET = 3.5;

export function estimateExerciseCalories(item: EntryExercise, bodyweightKg: number): number {
  if (!Number.isFinite(bodyweightKg) || bodyweightKg <= 0) return 0;
  const exercise = getExercise(item.exerciseId);
  const seconds = item.sets.reduce((total, set) => {
    if ('seconds' in set) {
      if (!Number.isFinite(set.seconds) || set.seconds <= 0) return total;
      return total + set.seconds + (exercise?.kind === 'cardio' ? 0 : REST_AND_SETUP_SECONDS);
    }
    if (!Number.isFinite(set.reps) || set.reps <= 0) return total;
    return total + set.reps * SECONDS_PER_REP + REST_AND_SETUP_SECONDS;
  }, 0);
  return STRENGTH_MET * bodyweightKg * seconds / 3600;
}

export function estimateEntryCalories(entry: ActivityEntry): number {
  return entry.items.reduce((total, item) => total + estimateExerciseCalories(item, entry.bodyweightKg), 0);
}
