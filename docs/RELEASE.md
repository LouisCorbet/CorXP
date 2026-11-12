# Tester et publier CorXP sous Windows

## Deux actions, une commande

Depuis la racine du dépôt local :

```powershell
.\scripts\corxp.ps1
```

Le menu comporte **exactement deux options**.

1. **Compiler et tester** : lance `scripts/build.ps1`, compile un build de développement et l'installe sur ton Android via ADB (USB ou Wi-Fi). **N'envoie rien sur le serveur.** Un serveur Metro peut être requis pour charger le code JavaScript.
2. **Compiler et publier** : lance `scripts/publish.ps1`, calcule la prochaine version et le changelog, compile une **nouvelle release signée** puis l'envoie sur ton serveur. **Ne réutilise pas le build de test.**

Le build de test et la publication sont volontairement indépendants.

## Installation initiale sur le PC

Prérequis : Git, Node.js, Java JDK, SDK Android, ADB, OpenSSH (SSH et SCP). Voir [DEVELOPMENT.md](DEVELOPMENT.md).

Créer et sauvegarder une fois la **clé de signature** Android :

```powershell
keytool -genkeypair -v -storetype PKCS12 -keystore "$HOME\corxp-release.p12" -alias corxp -keyalg RSA -keysize 3072 -validity 10000
```

Conserver cette clé et ses mots de passe hors de Git, avec une copie de secours. Avant publication, définir ces variables dans la session PowerShell :

```powershell
$env:CORXP_KEYSTORE_FILE = "$HOME\corxp-release.p12"
$env:CORXP_KEYSTORE_PASSWORD = "<mot de passe>"
$env:CORXP_KEY_ALIAS = "corxp"
$env:CORXP_KEY_PASSWORD = "<mot de passe>"
```

La perte de cette clé empêche de mettre à jour sans désinstallation les APK déjà diffusés.

Lors de la première publication, le menu demande l'utilisateur/serveur SSH et le **chemin réel** du dossier `server` sur la machine distante, sans supposer `/opt/corxp`. Ces deux paramètres (non secrets) sont conservés dans `.corxp.local.json`, ignoré par Git.

## Versionnement automatique

Le fichier distant `server/updates/latest.json` donne la version réellement publiée et le SHA Git de ses sources (`sourceCommit`).

- **Première publication** : `0.1.0`, Android `versionCode=1`.
- Commits `feat:` depuis la dernière publication : augmentation **mineure** (`0.1.0 → 0.2.0`).
- Commits `fix:`, `docs:`, `chore:` ou autre : augmentation **corrective** (`0.1.0 → 0.1.1`).
- Commit Conventional Commits de type `feat!:` ou `fix!:` : augmentation **majeure** (`0.1.0 → 1.0.0`).
- Le `versionCode` Android augmente toujours de **1**, indépendamment du numéro lisible.
- Les sujets des commits depuis le dernier `sourceCommit` alimentent automatiquement le changelog, regroupé en fonctionnalités, correctifs et autres changements.
- Pour les anciens manifestes sans `sourceCommit`, l'historique exact est inconnu : la première publication avec ce mécanisme reprend les **30 derniers commits non fusionnés** au maximum.

**Convention recommandée** pour les commits : `feat: ajout du suivi des séances`, `fix: correction du chrono`, `docs: mise à jour du guide`.

La publication refuse un dépôt contenant des modifications non commitées, une branche différente de `main`, un commit identique à la dernière publication ou un historique divergent.

## Sécurité et vérification

Le script de publication :
1. Lit la version existante via SSH.
2. Détermine version, code Android et changelog.
3. Compile et signe un APK neuf, sans reprendre celui des tests.
4. Calcule son SHA-256.
5. Téléverse un APK sous nom temporaire, puis le rend disponible.
6. Publie le manifeste **en dernier** afin de ne jamais annoncer un fichier incomplet.

Il ne remplace pas volontairement un APK versionné existant.

**À valider sur un appareil réel :** build release autonome (sans Metro), widgets, signature, mise à jour par-dessus la version précédente et conservation de SQLite. L'installation des mises à jour *dans l'application* reste une fonctionnalité future.

Aucune compilation cloud Expo ou GitHub Actions n'est utilisée.
