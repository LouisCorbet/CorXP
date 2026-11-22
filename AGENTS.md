# Versions CorXP

À chaque PR qui modifie l’application ou sa distribution, choisir le prochain numéro à partir de `main`. Incrémenter le majeur pour une rupture de compatibilité, le mineur pour une fonctionnalité compatible, ou le patch pour un correctif. Quand plusieurs catégories s’appliquent, retenir le plus grand incrément. Ne pas demander à l’utilisateur de choisir.

Mettre à jour `mobile/package.json` et les deux champs de version racine de `mobile/package-lock.json`. Incrémenter aussi `corxp.androidVersionCode`. Ajouter en tête de `mobile/changelog.json` une entrée de la même version avec tous les changements visibles ou qui affectent la compilation et la distribution. Conserver les entrées précédentes. Si une PR concurrente a déjà pris ce numéro, resynchroniser avant fusion.
