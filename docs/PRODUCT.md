# Périmètre fonctionnel — décisions retenues

CorXP est une application de progression personnelle inspirée des métiers/compétences de jeux vidéo, mais fondée sur les actions **réellement pratiquées**.

## Règles validées

- Les **domaines** (ex. Musculation, Commerce) comprennent plusieurs compétences.
- Les **saisies** sont des actions enregistrées avec des champs communs (ID, horodatages, domaine) et des données spécialisées par module.
- Une saisie peut attribuer l'XP à **plusieurs compétences** via une répartition explicite.
- Seule la pratique procure de l'XP ; les **succès** sont débloqués automatiquement à partir des performances, et ne donnent **pas** d'XP.
- Musculation : XP bruts d'une série = charge en kg × répétitions, répartis entre les muscles selon des coefficients (somme 100 %).
- La saisie en salle doit être rapide : exercices récents/favoris, dernière série préremplie, chrono de récupération, sessions reconstituées.
- Les domaines partagent le moteur XP, mais disposent chacun de leurs écrans et outils spécialisés.
- Widgets Android d'écran d'accueil : aperçu progression et éventuellement actions rapides.
- V1 100 % locale, sans compte ni synchronisation ; export/import de sauvegarde souhaitable.
- À terme : comptes et sauvegarde/synchronisation distante **possibles**, sans les construire dès maintenant.

## Points volontairement non tranchés

Courbe de niveaux, règles d'arrondi XP, métriques précises des niveaux globaux, conventions poids du corps, design définitif, exigences des widgets interactifs, synchronisation multi-appareils.

Ces décisions seront prises avec le propriétaire du produit au fil des demandes, pas imposées par le socle technique.
