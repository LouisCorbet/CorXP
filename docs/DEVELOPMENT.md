# Développement Android sur Windows

## Prérequis (une fois par PC)

1. Installer **Git**, **Node.js >= 22.13 (LTS)** et **Android Studio**.
2. Dans Android Studio / SDK Manager, installer Android SDK Platform, Platform-Tools, Build-Tools et SDK Command-line Tools. Expo SDK 58 utilise compileSdk 37 : installer la plateforme correspondante.
3. Utiliser un **JDK 17** compatible et définir `JAVA_HOME`. Configurer `ANDROID_HOME` vers le SDK, typiquement `%LOCALAPPDATA%\Android\Sdk`. Ajouter `%ANDROID_HOME%\platform-tools` au `PATH`.
4. Dans PowerShell, vérifier : `node -v`, `java -version`, `adb version`.
5. Activer les options développeur puis le débogage sans fil (Android 11+) ou USB. PC et téléphone doivent être sur le même réseau pour ADB Wi-Fi.

## Cloner et installer

```powershell
git clone https://github.com/LouisCorbet/CorXP.git
cd CorXP/mobile
npm install
npx expo install --check
```

Le premier `npm install` doit générer un `package-lock.json` ; **le committer ensuite** pour des installations reproductibles avec `npm ci`. Nous ne l'avons pas généré ici faute d'accès au registre npm depuis l'environnement de cette session.

## Associer Android sans câble

Sur le téléphone : **Options développeur > Débogage sans fil > Associer avec un code**.

```powershell
adb pair IP_DU_TELEPHONE:PORT_ASSOCIATION
# saisir le code affiché
adb connect IP_DU_TELEPHONE:PORT_DEBOGAGE
adb devices
```

Le port d'association et le port de connexion sont différents. Lors d'un changement de Wi-Fi ou de redémarrage, un nouveau `adb connect` peut être requis.

## Compiler et installer automatiquement (développement)

Depuis la racine du dépôt :

```powershell
.\scripts\build.ps1
```

Cela exécute `npx expo run:android --device` dans le dossier mobile. Une version de développement s'appuie généralement sur le serveur Metro sur le PC. L'appareil et le PC doivent pouvoir communiquer pour charger JavaScript.

Si tu préfères exécuter à la main :

```powershell
cd mobile
npx expo run:android --device
```

**Widgets :** Expo Go ne suffit pas ; tester sur le build natif puis appui long sur l'écran d'accueil > Widgets > CorXP.

## Après une modification GitHub

```powershell
git pull origin main
cd mobile
npm install
npx expo run:android --device
```

Pour une modification JS simple, le redémarrage du serveur Metro suffit souvent. Pour un changement de configuration native/widgets, `prebuild` et une nouvelle compilation sont nécessaires.

## Tests

```powershell
cd mobile
npm run typecheck
npm test
```

Ces tests ne remplacent pas la validation sur un vrai téléphone. Ajouter un test pour chaque règle XP et chaque migration SQLite.

## Attention aux dossiers générés

Le dossier `mobile/android/` est généré par Expo, et ignoré par Git. Les personnalisations natives durables doivent être des plugins Expo placés dans `mobile/plugins/`. Ne pas modifier à la main un build Gradle généré en supposant que la modification survivra à `expo prebuild --clean`.

Références : https://docs.expo.dev/get-started/set-up-your-environment/ ; https://docs.expo.dev/versions/latest/sdk/widgets/
