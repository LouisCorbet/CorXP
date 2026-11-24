import type { Challenge } from './challengeCatalog';

export const GOALS = {
  balanced:'Équilibré', lean:'Prise de masse sèche', bulk:'Prise de masse généreuse',
  strength:'Force', loss:'Perte de gras', endurance:'Endurance',
} as const;
export type Goal = keyof typeof GOALS;
export const PREFERENCES = {
  structure:'Ajouter des contraintes', records:'Battre mes records', variety:'Varier mes exercices',
  water:'Boire davantage', measures:'Suivre mes mesures', food:'Défis alimentaires', volume:'Objectifs chiffrés',
} as const;
export type Preference = keyof typeof PREFERENCES;
export type ChallengeSettings = {goal:Goal;preferences:Preference[]};
export const DEFAULT_CHALLENGE_SETTINGS:ChallengeSettings={goal:'balanced',preferences:['volume']};
export type BodyMeasurement={at:number;weightKg:number;fat?:number};
export type ChallengeContext={settings:ChallengeSettings;measurements:BodyMeasurement[]};
export const EMPTY_CHALLENGE_CONTEXT:ChallengeContext={settings:DEFAULT_CHALLENGE_SETTINGS,measurements:[]};

export function isCompatible(challenge:Challenge,settings:ChallengeSettings){
  return (challenge.profiles?.includes(settings.goal)??true)
    && (!challenge.preference||settings.preferences.includes(challenge.preference));
}
