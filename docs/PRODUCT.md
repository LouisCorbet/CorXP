# CorXP — périmètre fonctionnel actuel

Les spécifications fonctionnelles V1 détaillées et les décisions de gameplay validées figurent dans [PRODUCT_V1.md](PRODUCT_V1.md).

## Règles de référence

- V1 locale Android, domaine Musculation, 15 compétences musculaires et Cardio.
- **Saisie** = opération de journalisation ; **séance** = agrégation de plusieurs saisies réalisées le même jour local.
- Progression de tous les domaines et compétences : XP(n→n+1) = 100 × n^(1,01 + 2,627 / ln(n+1)), niveaux illimités.
- Référence obligatoire par exercice (charge + convention, ou durée). Les charges sont normalisées par cette référence et par la part du muscle principal ; les 15 références musculaires équilibrent les muscles secondaires. Voir [la grille complète](EXERCISE_REFERENCES.md). Les paramètres sont versionnés et recalculables rétroactivement à partir de l'historique brut.
- Cardio à 50/100/150 XP par minute suivant intensité, réparti entre cardio majoritaire et muscles minoritaires.
- Exercices au poids du corps : pourcentage spécifique du poids de l'utilisateur (traction 100 %, pompes 60 %).
- **Les succès attribuent de l'XP au domaine uniquement**, une seule fois, lors du déblocage.
- Exercice illustré, rangé sous son muscle dominant. Domaines et succès illustrés également.
- Deux thèmes : Dark RPG et Light organique.

Les illustrations, les récompenses et les fractions de poids du corps sont ajustables ; ne pas présenter les parts d'effort ou les 10RM conventionnels comme des mesures anatomiques exactes.

