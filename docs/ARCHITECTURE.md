# Architecture technique et décisions

## Deux systèmes indépendants

```text
Android (application locale)
  UI React Native
     -> modules de domaines (Musculation, Commerce, ...)
     -> saisies horodatées (SQLite)
     -> règles TypeScript (XP/niveaux/succès)
     -> widgets Android (instantanés de progression)

Windows (développement et livraison)
  GitHub -> npm / Expo prebuild -> Gradle -> APK signé
  scripts/publish.ps1 -> SSH/SCP -> serveur

Serveur (Docker Compose)
  Caddy HTTPS -> landing page / APK / latest.json
```

**Pas de serveur de calcul d'XP, pas de base PostgreSQL, pas de connexion obligatoire.**

## Pourquoi ces technologies ?

- **Expo SDK 58 / React Native / TypeScript** : cohérent avec les compétences React/TS existantes, Android natif et modules personnalisés ; l'utilisation d'EAS est facultative.
- **expo-sqlite** : saisies sauvegardées immédiatement sur l'appareil, exploitables sans réseau.
- **expo-widgets et @expo/ui/jetpack-compose** : widgets Android réellement intégrés au système, non supportés par Expo Go ; ils reçoivent des instantanés de données depuis l'application.
- **CNG / expo prebuild** : le dossier `android/` est généré à partir de la configuration Expo ; les changements natifs durables vont dans des config plugins.
- **Caddy** : HTTPS automatique, service de fichiers statiques, image Docker officielle. Pas de serveur Node pour distribuer des APK.
- **GitHub** : historique, revues et branches de travail ; aucune compilation GitHub Actions requise.

## Modèle conceptuel (à détailler avec les modules)

- `profile` : identifiant local UUID, compatible avec une association à un compte plus tard.
- `domain` et `skill` : catalogue des domaines et compétences.
- `entry` : ID UUID, domaine, date de l'activité, dates de création/modification/suppression, référence des données spécifiques au domaine.
- `xp_allocation` : quantité d'XP attribuée à chaque compétence pour une saisie, en conservant la version des règles.
- `achievement` et `achievement_unlock` : succès calculés à partir des performances ; chaque succès débloqué donne une récompense d’XP **au domaine seulement**, une seule fois.
- `module-specific tables` : par exemple séries de musculation (exercice, poids, répétitions) et séances reconstituées.

Le schéma produit n'est **pas figé ni migré** dans ce premier commit. Seule la table technique de métadonnées locales est initialisée. Il faudra préserver les historiques par migrations versionnées.

## Calcul XP

- Seule la pratique génère de l'XP.
- Pour une série de musculation : domaine = 100 × volume / volume de référence de l’exercice, puis répartition proportionnelle exacte au centième. Le total du domaine ne dépend pas des allocations musculaires. Voir PRODUCT_V1.md et EXERCISE_REFERENCES.md.
- Répartition en pourcentages entre compétences/muscles ; somme exacte des allocations = XP bruts, avec convention explicite d'arrondi.
- Règles déterministes et versionnées, indépendantes du stockage/UI.
- Les succès attestent une performance et sont déclenchés par les données ; leur récompense n’est appliquée qu’au domaine.

Tractions : 100 % du poids corporel ; pompes : 60 %. Le reste des conventions et les détails d’arrondi restent à valider.

## Widgets

- Le widget s'affiche sur l'écran d'accueil Android ; son composant tourne dans un environnement isolé.
- Il ne peut pas interroger directement le contexte React ni la base SQLite de l'application.
- Lorsqu'une saisie modifie la progression, l'app calcule un snapshot et le transmet au widget via `updateSnapshot`.
- Les widgets sont déclarés dans la configuration Expo ; un changement de widget natif nécessite de reconstruire l'APK.
- Un widget initial de démonstration est fourni ; le lien avec les XP réelles sera implémenté avec les données métier.

## Préparer une synchronisation future, sans la développer

Prévoir UUID, dates de mutation et suppression logique, version de schéma, repositories séparés de l'UI, et compatibilité avec un profil local. Ne pas ajouter une API ni une file de synchronisation prématurément.

## Sécurité et distribution

- HTTPS obligatoire sur le domaine public.
- Manifest `latest.json` avec `version`, `versionCode`, `url`, `sha256`, `changelog`.
- L'application doit vérifier l'empreinte de l'APK avant de proposer l'installation ; Android contrôle également la signature et demande généralement une confirmation.
- Conserver le même package Android, le même certificat et un `versionCode` strictement croissant.
- Ne jamais exposer le keystore ; les secrets sont locaux au poste de publication.
- La distribution hors Play Store peut entraîner des avertissements/limitations selon les appareils.

Sources : https://docs.expo.dev/versions/v58.0.0/ ; https://docs.expo.dev/versions/latest/sdk/widgets/ ; https://docs.expo.dev/versions/latest/sdk/sqlite/

