import { writeFileSync } from 'node:fs';
import { EXERCISES } from '../src/domain/exercises.ts';
import { CALIBRATION_PROFILE, LOAD_CONVENTIONS } from '../src/domain/exerciseReferences.ts';
const fmt=n=>n.toLocaleString('fr-FR',{maximumFractionDigits:2});
const header=`# Étalons 10RM estimés — règles XP v3

## Profil de calibration

Grille de jeu estimée pour un homme dont l’étalon au développé couché barre est **10 répétitions à ${CALIBRATION_PROFILE.benchPress10RmKg} kg**. Un résultat au DC ne fournit pas les vrais 10RM des autres exercices : les valeurs ci-dessous sont des choix de calibration, pas des performances individuelles mesurées ou des prédictions universelles.

Pour les exercices au poids du corps, le profil étalon pèse **${CALIBRATION_PROFILE.bodyweightKg} kg**. Les références sont des charges effectives, incluant un lest théorique indiqué dans le tableau. Le calcul d’une saisie utilise toujours le poids corporel conservé dans cette saisie, pas le poids du profil étalon.

Les machines et poulies ont des transmissions et configurations différentes ; leurs valeurs sont nominales et restent ajustables selon le matériel. Aucune division automatique fondée uniquement sur le nombre de poulies n’est appliquée.

## Calcul validé

1. **XP Musculation** = 100 × (répétitions × charge effective) / (répétitions de référence × charge de référence).
2. **XP de chaque muscle** = XP Musculation × pourcentage d’implication / 100.
3. Aucun coefficient supplémentaire lié à la force du muscle ou à sa part comme muscle principal. Les anciennes références musculaires 75/35/40/etc. ne participent plus au calcul.
4. Le total du domaine est calculé en premier et ne dépend pas de la répartition musculaire. Les allocations arrondies au centième conservent exactement ce total par la méthode des plus forts restes (égalité départagée par identifiant alphabétique).
5. Les bonus de succès s’ajoutent uniquement aux XP du domaine, jamais aux muscles.

### Exemples

| Série | Étalon | XP Musculation | Répartition musculaire |
|---|---|---:|---|
| DC : 15 × 50 kg | 10 × 100 kg | 75 | Pectoraux 52,5 ; triceps 15 ; épaules 7,5 |
| Fly machine : 15 × 15 kg | 10 × 30 kg | 75 | Pectoraux 71,25 ; épaules 3,75 |

Tous les exercices de force rapportent **100 XP Musculation à leur propre étalon**. Un exercice isolé peut en attribuer une plus grande part à un seul muscle ; le domaine reçoit toujours la même base de 100 XP.

## Conventions

- Barre : total, barre comprise.
- Haltères : poids d’un seul haltère, même pour un mouvement bilatéral.
- Deux poulies : poids affiché sur une pile, par côté.
- Machine : charge affichée ou chargée sur le matériel utilisé.
- Poids du corps : poids corporel historique × fraction mobilisée + lest. Le tableau donne la charge effective totale et son équivalent en lest pour le profil de ${CALIBRATION_PROFILE.bodyweightKg} kg.
- Aucune conversion rétroactive des kilos ou du nombre de répétitions saisis n’est effectuée.

## Grille des ${EXERCISES.length} exercices

| Exercice | Étalon | Convention / hypothèse |
|---|---:|---|
`;
const rows=EXERCISES.map(ex=>{
  const ref=ex.reference;
  const value=ref.unit==='kg'?`${ref.repetitions} × ${fmt(ref.value)} kg`:`${fmt(ref.value)} s`;
  let note=ref.unit==='kg'?LOAD_CONVENTIONS[ref.convention]:ex.kind==='cardio'?'Durée à intensité moyenne':'Durée seule';
  if(ex.kind==='bodyweight')note+=` ; à ${CALIBRATION_PROFILE.bodyweightKg} kg de corps : +${fmt(ref.value-CALIBRATION_PROFILE.bodyweightKg*ex.bodyweightFraction)} kg de lest`;
  return `| ${ex.name} | ${value} | ${note} |`;
}).join('\n');
const footer=`

## Durée et cardio

Les 15 exercices saisis uniquement en durée gardent un étalon de **60 secondes pour 100 XP**. Le cardio conserve ses coefficients d’intensité 0,5 / 1 / 1,5 et sa répartition proportionnelle. Le gainage et le farmer walk restent calculés en durée ; aucun faux 10RM n’est attribué à une saisie qui ne mesure pas la charge.

## Ajouter un exercice

Chaque exercice de force doit fournir explicitement une charge de référence, sa convention et un nombre de répétitions de référence strictement positif (10 dans cette grille). Un exercice chronométré doit fournir sa durée de référence. Aucune valeur de remplacement implicite n’existe. Le typage et la validation du catalogue refusent les données manquantes, négatives ou incompatibles.

## Historique

Les poids, répétitions, dates et poids corporels déjà enregistrés restent intacts. Les XP et niveaux Musculation sont recalculés avec ces règles v3, comme prévu pour les paramètres d’équilibrage. Changer uniquement le poids du profil ne modifie pas les saisies passées. Les critères des succès et la courbe des niveaux restent identiques ; les succès ne sont pas crédités deux fois. Le domaine Entretien ne change pas.

Génération : \`node --import=tsx scripts/export-exercise-references.mjs\` depuis le dossier mobile.
`;
writeFileSync(new URL('../../docs/EXERCISE_REFERENCES.md',import.meta.url),header+rows+footer);
