# CorXP — spécification V1 (13 novembre 2026)

## Navigation

1. **Accueil** : cartes illustrées des domaines, niveau, progression et XP vers le niveau suivant. Domaine V1 : Musculation.
2. **Profil** : nom, poids en kg, avatar, thème persistant (Dark RPG violet/bleu ou Light organique beige/terracotta/vert, texture discrète).
3. **Domaine Musculation** : illustration, niveau global et XP, bouton d’information « i » expliquant pratique/calcul/récompenses, accès aux succès, à la bibliothèque d’exercices et au dashboard, liste des compétences avec niveau/XP, commutateur liste/camembert, bouton « + / Saisie » fixe.
4. **Saisie Musculation** : minuterie compacte 1/2/3 min + démarrer/pause/reset ; exercices répétés dans la même saisie ; sélection par Haut/Tronc/Bas/Cardio → muscle principal → exercice ; favoris/récents ; lignes de séries avec +/- reps et charge, saisie directe par pavé numérique dédié (pas de clavier complet), ajout de série/exercice ; durée pour gainage, durée/intensité pour cardio ; « Valider la saisie ».
5. **Dashboard Musculation** : onglet « Mes séances » regroupant toutes les **saisies du même jour local** en une séance consultable en modale (les saisies ne sont pas les séances) ; onglet « Mes perfs » (meilleure charge par exercice et nombre exact de répétitions, date, filtres hiérarchiques d’exercice et répétitions).
6. **Exercices** : catalogue illustré, un seul classement par muscle ayant la contribution majoritaire ; modale de détail avec description, type de saisie et camembert de contribution (muscles et cardio compris).
7. **Succès** : succès obtenus et verrouillés, illustrations de médailles/métaux/pierres, critères explicites, date de déblocage, récompense **en XP du domaine uniquement**. Niveaux supplémentaires Bronze, Argent, Or, Platine, Émeraude, Saphir, Rubis, Diamant ; critères de performance, diversité, régularité et volume, y compris objectifs élevés.

## Règles métier

### Vocabulaire
- **Domaine** = activité générale, ici Musculation.
- **Compétence** = muscle ou Cardio (16 compétences).
- **Saisie** = opération enregistrée, contenant des exercices et séries ; plusieurs saisies du même jour local forment une **séance** d’historique.
- **Exercice** = identifiant stable, illustration, description, catégorie unique d’après compétence dominante, type de mesure, répartition de contributions sommant à 100 %.
- **Succès** = règle vérifiée sur les données historiques, attribuant une seule fois une récompense XP domaine.

### Progression
- XP nécessaires du niveau n vers n+1 : `100 * n ** (1.01 + 2.627 / ln(n + 1))`, n >= 1. Niveaux non plafonnés ; cumuls XP conservés.
- Force de référence de 15 groupes musculaires en kg : pectoraux 75 ; épaules 40 ; dorsaux 70 ; trapèzes 65 ; lombaires 60 ; biceps 30 ; triceps 35 ; avant-bras 25 ; abdominaux 35 ; obliques 25 ; fessiers 110 ; quadriceps 100 ; ischio-jambiers 55 ; adducteurs 50 ; mollets 75. Total = 850 ; valeurs **conventionnelles de gameplay**, non masses anatomiques.
- Règles XP v2 : chaque exercice de force a une charge de référence et une convention de saisie obligatoires. Base = `(charge_effective / reference_exercice) * reps * 8.5`. XP du muscle m = `base * (part_m / part_principal) * (reference_musculaire_principal / reference_musculaire_m)`. À même charge relative et même nombre de répétitions, le muscle principal reçoit le même crédit. Chaque muscle est arrondi au centième, puis le domaine additionne les résultats. Voir [EXERCISE_REFERENCES.md](EXERCISE_REFERENCES.md) pour les 82 références et les exemples. Les données brutes de l’historique sont conservées et les XP recalculées.
- Pour les exercices au poids de corps : charge effective = `poids utilisateur * fraction_de_poids_de_corps + lest - assistance`, bornée à zéro ; tractions 100 %, pompes 60 % (ajustables/versionnés).
- Cardio : `100 XP / min * intensite`, intensité basse 0,5, moyenne 1, haute 1,5. Chaque activité cardio répartit son XP de base entre Cardio (majoritaire) et des groupes musculaires (minoritaires). **Les coefficients exacts des contributions cardio aux XP musculaires restent à calibrer** ; jamais d’application aveugle des multiplicateurs 850/référence à une minute d’effort.
- Gainage : saisie temporelle. **Taux XP/minute à calibrer**, distinct du cardio.
- Chaque compétence suit la même courbe de niveau ; les succès ajoutent de l’XP au domaine, pas aux compétences.
- Les poids de référence, camemberts, XP et récompenses sont **versionnés** : conserver les données brutes pour pouvoir recalculer toutes les progressions après mise à jour. L’historique de déblocage des succès doit rester déterministe et sans récompense doublée.

### Exercices et performance
- Cas de variante explicite : DC barre et DC haltères, DM barre/halteres/machine, élévations latérales haltères/poulie, élévations frontales haltères, tractions pronation/supination. Retirés : développé Arnold, curl incliné, barre au front, entrée générique « développé épaules ».
- Cardio : vélo, course, tapis, elliptique, rameur, natation, marche, corde à sauter, etc. Chaque activité possède un camembert Cardio + muscles et une intensité sélectionnée **à chaque saisie**.
- Performances : conserver `exercise_id`, charge, nombre exact de répétitions, date et ID de saisie ; meilleur poids pour chaque (exercice, reps). Pour une machine, les kg correspondent à l’indication de la machine ; pas de comparaison directe entre machines.
- Les exercices chronométrés n’utilisent pas le filtre « nombre de répétitions » ; leurs records sont basés sur la durée.

## Principes UI
- Design local-first (React Native/Expo/SQLite), accessible hors ligne.
- Visuels pour chaque domaine/exercice/succès : SVG ou illustrations réutilisables ; version de repli si une image n’est pas prête.
- Le chrono ne doit pas bloquer une saisie ni être détruit au changement de champ.
- Chaque série réutilise autant que possible la dernière charge et les dernières reps de l’exercice ; favoris/récents accessibles avant la recherche guidée.
- Le bouton de validation doit enregistrer atomiquement la saisie et ses séries ; empêcher une double validation.
- Historique en jours **locaux** (date calendrier locale enregistrée), indépendant de l’horodatage UTC.

## Plan de livraison
- Lot 1 : modèle métier, progression, catalogue et tests.
- Lot 2 : navigation, accueil, profil, thèmes et domaine.
- Lot 3 : saisie persistante, minuterie, pavé numérique, XP et succès.
- Lot 4 : historique, records, illustrations et camemberts.
- Livraison sur branches de fonctionnalité, revue avant fusion dans `main`.

