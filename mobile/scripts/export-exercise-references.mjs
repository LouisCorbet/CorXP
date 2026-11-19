import { writeFileSync } from 'node:fs';
import { EXERCISES } from '../src/domain/exercises.ts';
import { LOAD_CONVENTIONS } from '../src/domain/exerciseReferences.ts';
const header=`# Références d’équilibrage des exercices — règles XP v2

Cette grille initiale est une proposition de paramètres de jeu, à affiner selon les essais. Elle ne décrit pas des performances universelles ni les 10RM personnelles de l’utilisateur. Les références sont obligatoires dans le catalogue et ne sont jamais déduites automatiquement du nombre de poulies.

## Règle de comparaison

À nombre de répétitions identique et au même rapport charge / référence de l’exercice, le muscle principal reçoit autant d’XP pour tous les exercices. Avec cette grille, 10 répétitions à 75 kg au développé couché et 10 répétitions à 25 kg au fly machine donnent chacune **85 XP aux pectoraux**. Le DC crédite aussi davantage les triceps et les épaules : les totaux du domaine ne sont donc pas nécessairement égaux.

Les chiffres « 100 kg au DC / 30 kg au fly » étaient un exemple de principe, pas des valeurs imposées. Avec les références retenues 75 / 25, 100 kg au DC correspond à environ 33,33 kg au fly pour le crédit aux pectoraux, à répétitions égales.

### Formule de force

- Base : (charge effective / référence de l’exercice) × répétitions × 8,5.
- XP d’un muscle : base × (part du muscle / part du muscle principal) × (référence musculaire du principal / référence musculaire de ce muscle).
- Les 15 références musculaires historiques sont conservées pour les muscles secondaires ; leur somme 850 fournit le facteur global 8,5 (= 850 / 100).
- Chaque muscle est arrondi au centième après le calcul exact ; le domaine reçoit la somme de ces valeurs.
- Doubler la charge ou le nombre de répétitions double le crédit, à l’arrondi près.

### Conventions de saisie

- Barre : charge totale, barre comprise.
- Haltères : poids d’un seul haltère, y compris les mouvements bilatéraux ; la référence utilise la même unité. Ne pas additionner automatiquement deux haltères dans les anciennes saisies.
- Poulies à deux côtés : poids affiché sur une pile, par côté.
- Machine : charge indiquée ou chargée sur la machine. Les transmissions, leviers et appareils sont différents ; les références proposées sont nominales et peuvent demander une calibration propre au matériel. Une référence commune ne mesure pas la résistance réelle de toutes les machines.
- Poids du corps : fraction déjà définie dans le catalogue × poids du profil au moment de la saisie + lest. Les références ci-dessous correspondent à un profil de base de 70 kg sans lest ; le calcul réel utilise le poids enregistré dans chaque saisie.
- Le nombre de répétitions est celui saisi dans l’application ; aucune conversion rétroactive du nombre de côtés ou d’haltères n’est effectuée.

### Durée

Le cardio et les exercices uniquement chronométrés gardent une référence de 60 secondes, pour 100 XP. Le cardio conserve ses intensités 0,5 / 1 / 1,5 et sa répartition ; le gainage et le farmer walk restent basés uniquement sur la durée. Une charge n’est pas inventée lorsqu’elle n’est pas saisie.

## Grille complète

| Exercice | Référence | Convention |
|---|---:|---|
`;
const rows=EXERCISES.map(ex=>`| ${ex.name} | ${ex.reference.value.toLocaleString('fr-FR')} ${ex.reference.unit==='kg'?'kg':'s'} | ${ex.reference.unit==='kg'?LOAD_CONVENTIONS[ex.reference.convention]:ex.kind==='cardio'?'Durée à intensité moyenne':'Durée seule'} |`).join('\n');
const footer=`

## Ajouter ou modifier un exercice

La définition de chaque exercice exige une référence explicite : charge positive et convention pour une saisie de force, durée positive pour une saisie chronométrée. Aucun repli vers 20 ou 50 kg n’existe. Le typage refuse une nouvelle définition sans référence ; la validation du catalogue refuse les unités incompatibles ou les valeurs nulles/négatives. Les tests couvrent les ${EXERCISES.length} exercices et l’égalité du crédit au muscle principal.

Le détail du calcul et les valeurs proposées à la première saisie utilisent cette même référence. Pour une série au poids du corps, l’ajout de lest reste nul par défaut.

## Historique et progression

Les données brutes (charge, répétitions, durée, poids du profil, date) ne sont ni écrasées ni converties. Comme convenu pour les paramètres d’équilibrage, l’historique est recalculé avec les règles v2 ; les XP et les niveaux Musculation peuvent donc augmenter ou diminuer. Les succès gardent leurs critères et ne sont pas crédités une deuxième fois. La courbe de niveaux, le domaine Entretien et les records de charge ne changent pas.

Ce document est généré depuis le catalogue avec \`node --import=tsx scripts/export-exercise-references.mjs\` dans le dossier mobile.
`;
writeFileSync(new URL('../../docs/EXERCISE_REFERENCES.md',import.meta.url),header+rows+footer);
