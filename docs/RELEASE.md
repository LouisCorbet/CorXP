# Tester, signer et publier une nouvelle version Android

## Deux types de builds

**Développement** : `scripts/build.ps1`, installation ADB Wi-Fi ; Metro peut être nécessaire.

**Release** : `scripts/build-release.ps1`, APK autonome signé avec **ta clé personnelle**, installable sur d'autres téléphones, sans PC ni Metro.

## Clé de signature (à créer une seule fois)

Depuis Windows avec le `keytool` du JDK :

```powershell
keytool -genkeypair -v -storetype PKCS12 -keystore "$HOME\corxp-release.p12" -alias corxp -keyalg RSA -keysize 3072 -validity 10000
```

Conserver le fichier et ses mots de passe dans un coffre chiffré **et faire une sauvegarde hors ligne**. La perte du keystore empêche de publier des mises à jour compatibles avec une version déjà distribuée par APK.

Avant de compiler, définir dans la session PowerShell :

```powershell
$env:CORXP_KEYSTORE_FILE = "$HOME\corxp-release.p12"
$env:CORXP_KEYSTORE_PASSWORD = "..."
$env:CORXP_KEY_ALIAS = "corxp"
$env:CORXP_KEY_PASSWORD = "..."
```

Ne pas enregistrer ces secrets dans des scripts, un `.env` committé ou un log partagé.

## Compilation release

```powershell
.\scripts\build-release.ps1 -Version "0.1.0" -VersionCode 1
```

Le script vérifie la présence des variables, exécute Expo prebuild + Gradle, et copie l'APK dans `dist/CorXP-0.1.0.apk`. Ne pas distribuer un APK signé avec la clé de débogage. Le plugin `mobile/plugins/withCorxpReleaseSigning.js` injecte la configuration de signature à chaque génération native.

**Validation sur téléphone** : installer `dist/CorXP-0.1.0.apk` avec `adb install -r <chemin APK>` (connexion Wi-Fi ADB possible), puis tester le lancement sans Metro, les widgets, et la conservation SQLite lors d'une mise à jour.

## Publier sur le serveur

Depuis ton PC Windows, indique **le dossier réel `server` sur la machine distante**, quel que soit l'endroit où le dépôt y a été cloné :

```powershell
.\scripts\publish.ps1 -Version "0.1.0" -VersionCode 1 -SshTarget "utilisateur@serveur" -RemoteDir "/home/utilisateur/CorXP/server"
```

Le chemin est un **exemple à remplacer**, ou à renseigner une fois dans la variable d'environnement PowerShell `CORXP_SERVER_DIR`. Publication : création de l'APK signé, calcul SHA-256, upload SCP dans `<RemoteDir>/releases`, puis publication atomique du manifeste `<RemoteDir>/updates/latest.json`. Le manifeste est publié **en dernier** pour éviter de proposer un fichier absent.

Le site `https://app.louiscorbet.fr` affiche automatiquement le nouveau téléchargement.

## Contrôles avant toute diffusion

- `VersionCode` nouveau et **strictement supérieur** à tous les précédents ; `Version` lisible (ex. 0.1.1).
- Keystore, alias, package `fr.louiscorbet.corxp` et certificat **inchangés**.
- Vérifier `npm run typecheck` et `npm test`, puis tester la version autonome sur Android.
- Tester une mise à jour **par-dessus l'ancienne** sans perte des données locales.
- Vérifier URL, SHA-256, APK complet et contenu du manifeste.
- Sauvegarder et conserver d'anciennes versions. Ne pas écraser un APK ancien avec un contenu différent.
- La fonction **mise à jour in-app** (détection/téléchargement/installateur) n'est **pas encore développée** ; seul le manifeste et la page de téléchargement existent au départ.

## Retour arrière

Un ancien APK avec un `versionCode` inférieur ne se réinstalle généralement pas par-dessus une version plus récente. En cas de problème, publier un **nouvel APK** reprenant le code précédent mais avec un `versionCode` supérieur ; conserver les migrations SQLite compatibles.

Pas d'EAS Build, pas de GitHub Actions, pas d'obligation Play Store.
