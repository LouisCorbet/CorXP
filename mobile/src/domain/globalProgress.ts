import { progressFromTotalXp } from './musculation';

/** Niveau du profil CorXP : somme des XP de chaque domaine.
 * Aujourd'hui, seul le domaine Musculation existe ; ce calcul reste
 * indépendant de l'UI et accepte les futurs domaines sans les confondre.
 */
export function globalProgressFromDomains(domainXp:readonly number[]) {
  if(domainXp.some(x=>!Number.isFinite(x)||x<0))throw new RangeError('XP de domaine invalides');
  const totalXp=Math.round(domainXp.reduce((sum,x)=>sum+x,0)*100)/100;
  return {totalXp,...progressFromTotalXp(totalXp)};
}
