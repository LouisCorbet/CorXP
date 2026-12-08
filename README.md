# CorXP

Application Android locale de progression (compétences, XP, succès), avec widgets et distribution d'APK sur app.louiscorbet.fr.

**État : socle technique non encore validé par une compilation réelle.** Le serveur Docker ne compile pas l'application : la compilation se fait sur le PC Windows.

## Installation complète sur Windows — premier démarrage

### 1. Installer les prérequis (une seule fois)

| Logiciel | Utilité | Téléchargement |
|---|---|---|
| Git | Cloner et mettre à jour le projet | https://git-scm.com/downloads/win |
| Node.js LTS (>= 22.13) | npm et Expo | https://nodejs.org/ |
| Android Studio | Gestion des SDK et outils Android | https://developer.android.com/studio |
| JDK 17 (complet, pas uniquement JRE) | Compilation Gradle | https://adoptium.net/temurin/releases/?version=17 |
| PowerShell | Exécuter le menu de compilation | Déjà présent sur Windows |

Installer Node avec npm. Android Studio sert à installer les outils, pas à écrire du code ni à utiliser obligatoirement un émulateur.

### 2. Configurer le SDK Android

Dans Android Studio : **More Actions → SDK Manager** (ou **Settings → Languages & Frameworks → Android SDK**).

- **SDK Platforms** : installer la plateforme correspondant à la configuration Expo du dépôt (initialement **Android API 37**).
- **SDK Tools** : cocher **Android SDK Platform-Tools**, **Android SDK Build-Tools** et **Android SDK Command-line Tools (latest)**.
- Repérer l'emplacement affiché dans **Android SDK Location**, généralement `C:\Users\TON_NOM\AppData\Local\Android\Sdk`.

Pas besoin d'installer tous les SDK ni un émulateur si tu utilises ton téléphone.

### 3. Variables d'environnement Windows

Chercher **« Modifier les variables d'environnement pour votre compte »**.

Ajouter dans les variables utilisateur :

- `ANDROID_HOME` : chemin réel du SDK noté dans Android Studio (ex. `C:\Users\TON_NOM\AppData\Local\Android\Sdk`).
- `JAVA_HOME` : chemin réel du **JDK 17**, sans `\bin` (ex. `C:\Program Files\Eclipse Adoptium\jdk-17...`).
- Dans `Path`, ajouter `%ANDROID_HOME%\platform-tools` et `%JAVA_HOME%\bin` si absents.

**Fermer et rouvrir PowerShell**, puis vérifier :

```powershell
git --version
node --version
npm --version
java -version
adb version
echo $env:ANDROID_HOME
echo $env:JAVA_HOME
```

Toutes les commandes doivent réussir ; Java doit afficher la version **17**. Le SDK et le JDK sont deux dossiers différents.

### 4. Cloner le dépôt sur le PC

Dans PowerShell, depuis l'emplacement de ton choix :

```powershell
git clone https://github.com/LouisCorbet/CorXP.git
cd CorXP
cd mobile
npm install
cd ..
```

Le dépôt GitHub est **privé** : Git peut te demander de t'authentifier.

Si le projet est déjà cloné sur ton PC, **ne pas le cloner une seconde fois**. Depuis le dossier du clone :

```powershell
git pull origin main
```

La commande de compilation s'exécute depuis la **racine de CorXP** (le dossier contenant `scripts` et `mobile`).

### 5. Connecter ton Android en Wi-Fi, sans câble

Sur Android **11 ou plus récent** :

1. Activer les **Options développeur** en appuyant 7 fois sur le **numéro de build** dans les informations du téléphone (chemin variable selon le fabricant).
2. Activer le **Débogage sans fil** dans les options développeur.
3. Connecter PC et téléphone au **même Wi-Fi**.
4. Dans Débogage sans fil, choisir **Associer l'appareil avec un code d'association**.

Sur Windows, utiliser l'IP et le **port d'association** affichés :

```powershell
adb pair IP_DU_TELEPHONE:PORT_ASSOCIATION
```

Entrer le code demandé. Ensuite, depuis l'écran principal du débogage sans fil, récupérer le **port de connexion**, généralement différent :

```powershell
adb connect IP_DU_TELEPHONE:PORT_CONNEXION
adb devices
```

Le téléphone doit apparaître avec le statut `device`. Vérifier les autorisations sur le téléphone si `unauthorized` s'affiche. Certains Wi-Fi invités isolent les appareils et empêchent cette connexion.

### 6. Compiler et tester l'application

Depuis la racine du projet :

```powershell
.\scripts\corxp.ps1
```

Choisir **1 — Compiler et tester sur mon téléphone**.

Le script installe les dépendances, compile le build Android de développement et l'installe via ADB. La première compilation peut prendre du temps (téléchargements Android/Gradle).

**Important :** cette version utilise normalement le serveur JavaScript **Metro** sur le PC. Garder Metro disponible pendant les tests. L'option 1 **n'envoie rien sur le serveur** et **ne demande pas de clé de signature release**.

Une fois l'application installée, ouvrir **CorXP** sur le téléphone. Pour vérifier le widget, appuyer longuement sur l'écran d'accueil → **Widgets** → **CorXP**, si le build natif le prend en charge.

### 7. Prochains tests après une modification GitHub

```powershell
git pull origin main
.\scripts\corxp.ps1
```

Choisir à nouveau **1**.

### Dépannage

| Message | Que vérifier ? |
|---|---|
| `adb n'est pas reconnu` | SDK Platform-Tools installé et ajouté au `Path`, puis relancer PowerShell |
| `java n'est pas reconnu` / mauvaise version | `JAVA_HOME` pointe vers JDK 17 ; `Path` contient `%JAVA_HOME%\bin` |
| `SDK location not found` | `ANDROID_HOME` pointe vers le dossier **Sdk**, pas Android Studio |
| Téléphone absent dans `adb devices` | Wi-Fi, débogage sans fil, ports et autorisations Android |
| Scripts `.ps1` bloqués par PowerShell | Après vérification du script, lancer ponctuellement `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\corxp.ps1` |
| Erreur Expo/Gradle/widget | Conserver **l'erreur complète** : le premier build réel peut révéler des problèmes de configuration |

## Menu de livraison : trois actions

```powershell
.\scripts\corxp.ps1
```

| Action | Résultat |
|---|---|
| **1. Compiler et tester** | Build de développement installé sur ton téléphone ; **aucune publication** |
| **2. Compiler et publier** | Nouveau build release autonome signé, numéro de version et changelog automatiques, APK envoyé sur le serveur par SSH |
| **3. Compiler uniquement** | APK release autonome signé dans `dist/CorXP-<version>.apk`, sans ADB ni publication SSH ; version et versionCode demandés (valeurs par défaut 0.1.0 et 1) |

Les compilations sont **indépendantes**. L'option 2 exige en plus une **clé de signature Android** sauvegardée sur le PC et l'accès SSH au serveur. Voir [guide de publication](docs/RELEASE.md).

## Serveur de téléchargement (indépendant du PC)

Le serveur ne stocke pas les données des utilisateurs et ne compile rien. Il fournit seulement la landing page, les APK et un manifeste de mise à jour.

Pour un serveur **neuf** (Docker + Compose déjà installés) :

```bash
cd CorXP/server
docker compose up -d
```

Si un Caddy utilise déjà les ports 80/443, utiliser plutôt :

```bash
cd CorXP/server
docker compose -f compose.existing-caddy.yaml up -d
```

Configurer le reverse proxy existant selon [docs/SERVER.md](docs/SERVER.md). Les chemins Compose sont **relatifs au dépôt** : aucun emplacement `/opt/...` imposé.

## Choix techniques

| Composant | Technologie | Raison |
|---|---|---|
| Application | Expo, React Native, TypeScript | Application Android native, évolution iOS possible |
| Stockage | SQLite | Local-first et hors ligne |
| Widgets | Expo Widgets + modules natifs Android | Widgets d'écran d'accueil ; Expo Go ne suffit pas |
| XP | TypeScript indépendant | Calcul déterministe et testable |
| Compilation | Android SDK + Gradle sur Windows | Sans EAS Build ni GitHub Actions |
| Site de téléchargement | Docker Compose, Caddy / Nginx | Serveur léger, reproductible |

## Documentation détaillée

- [Architecture](docs/ARCHITECTURE.md)
- [Développement Windows](docs/DEVELOPMENT.md)
- [Compilation release et publication](docs/RELEASE.md)
- [Installation / migration serveur](docs/SERVER.md)
- [Décisions produit](docs/PRODUCT.md)

**État de validation :** les scripts de build Android et de publication n'ont pas encore été exécutés de bout en bout dans un environnement Windows réel.

## Application Musculation V1

La branche d'intégration `feat/corxp-v1-integration` contient une première application fonctionnelle en local :

- Accueil direct sur la Musculation, 16 compétences (15 muscles + cardio), courbe de niveaux illimités (`k=2.627`).
- Profil avec poids, nom, avatar et thèmes Dark RPG / Light organique, sauvegardés en SQLite.
- Catalogue de plus de 75 exercices, fiches illustrées en SVG, consignes et répartitions musculaires ; choix par zone, muscle dominant, recherche, favoris et récents.
- Saisie multi-exercices avec séries répétées, boutons +/- et pavé numérique dédié, récupération 1/2/3 min, poids du corps, durées et intensité cardio. Bouton « Valider la saisie ».
- Historique regroupant **toutes les saisies du même jour local** en séance, détail en modale, records par nombre exact de répétitions et durée.
- Succès progressifs (métaux et pierres), déblocage automatique et bonus d'XP **au niveau Musculation uniquement** ; moteur de XP déterministe, réévalué à partir des données brutes.
- SQLite exclusivement locale. La somme des XP musculaires égale les XP de pratique Musculation. Les récompenses de succès s’ajoutent uniquement au niveau Musculation.

### Tester sur le poste de développement

Depuis la racine du dépôt, après avoir installé Node.js/Android Studio comme indiqué plus haut :

```powershell
cd mobile
npm install
npm run typecheck
npm test
cd ..
.\scripts\corxp.ps1
```

Les exercices au poids du corps utilisent une fraction de masse corporelle (tractions 100 %, pompes 60 %). Cardio : basse 50 / moyenne 100 / haute 150 XP/min ; gainage : hypothèse V1 de 100 XP/min pour la saisie temporelle, à calibrer. Chaque exercice possède une référence obligatoire de charge ou de durée. Les étalons de force sont estimés pour un profil à 10 × 100 kg au DC. XP Musculation = 100 × (reps × charge effective) / (reps_ref × charge_ref), puis répartition proportionnelle entre muscles. Les anciennes pondérations par muscle sont supprimées. Voir [la grille complète et les conventions](docs/EXERCISE_REFERENCES.md). Les paramètres sont ajustables et l’historique brut est recalculé.

### Recalcul rétroactif

Chaque saisie conserve sa date locale, son poids de corps au moment de la saisie, les exercices, les séries, poids/reps, durées et intensités. Les niveaux, les records et les succès sont dérivés de l'historique : changer les règles dans une version future recalculera automatiquement le résultat sans supprimer les entrées. Pour un recalcul après modification majeure, conserver les ID d'exercices et de succès stables.

Voir aussi [les spécifications V1](docs/PRODUCT_V1.md).


