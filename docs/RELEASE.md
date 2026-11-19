# Tester et publier CorXP sous Windows

## Trois actions, une commande

Depuis la racine du dépôt local :

```powershell
.\scripts\corxp.ps1
```

Le menu comporte **trois options**.

1. **Compiler et tester** : lance `scripts/build.ps1`, compile un build de développement et l'installe sur ton Android via ADB (USB ou Wi-Fi). **N'envoie rien sur le serveur.** Un serveur Metro peut être requis pour charger le code JavaScript.
2. **Compiler et publier** : lance `scripts/publish.ps1`, lit la version du dépôt et calcule le changelog, compile une **nouvelle release signée** puis l'envoie sur ton serveur. **Ne réutilise pas le build de test.**

3. **Compiler uniquement** : produit `dist/CorXP-0.1.31.apk` sans publication pour cette livraison.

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

## Version de la livraison

La version visible est définie dans `mobile/package.json` : **0.1.31** pour cette livraison. Elle est utilisée par Expo, le menu de compilation (option 3) et la publication (option 2). Il n’y a pas de numéro à saisir dans le menu.

Le code Android est indépendant du numéro visible : son minimum est `corxp.androidVersionCode` dans le même fichier (237 pour cette livraison). Les scripts prennent le maximum entre ce minimum et le nombre de commits Git ; la publication tient aussi compte du dernier code distant + 1. Une version affichée **0.1.31** peut ainsi remplacer **0.1.229** sans désinstaller l’application ni supprimer les données, à condition de garder la même signature.

Pour préparer une livraison ultérieure, modifier la version dans `mobile/package.json` et synchroniser `mobile/package-lock.json`. Le changelog reste construit depuis les commits postérieurs au dernier `sourceCommit` publié.

La publication refuse un dépôt contenant des modifications non commitées, une branche différente de `main`, un commit identique à la dernière publication ou un historique divergent. Un APK versionné existant n’est jamais écrasé.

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

Les compilations et les vérifications sont exécutées localement avec les scripts du dépôt. Aucun workflow GitHub Actions ne lance automatiquement de tests ou de compilation.

