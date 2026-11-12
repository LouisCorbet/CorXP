# CorXP

CorXP transforme la pratique d'activités réelles en progression : domaines, compétences, XP, niveaux et succès.

**État : socle technique initial.** Android d'abord ; données locales, aucune authentification, aucune API métier. Le site `app.louiscorbet.fr` permet de télécharger les APK et sert un manifeste de mises à jour. Les fonctionnalités métier ne sont pas encore implémentées.

## Choix structurants

| Partie | Technologie | Pourquoi |
| --- | --- | --- |
| Application | React Native + Expo SDK 58 | Un code TypeScript, génération native Android, évolution iOS possible |
| Stockage | SQLite via expo-sqlite | Local-first, utilisable hors ligne, sans serveur |
| Widgets | expo-widgets + @expo/ui/jetpack-compose | Widgets Android natifs, sans Expo Go |
| XP | Moteur TypeScript pur | Calculs testables indépendamment de l'interface |
| Build Android | Android SDK + Gradle local | Gratuit, sans EAS Build ni GitHub Actions |
| Serveur de distribution | Caddy sous Docker Compose | HTTPS et fichiers statiques ; zéro backend métier |
| Livraisons | APK signé, SSH/SCP, latest.json | Installation par lien et mises à jour proposées dans l'application |

## Documentation

- [Architecture et arbitrages](docs/ARCHITECTURE.md)
- [Développement sur Windows](docs/DEVELOPMENT.md)
- [Compiler, tester, signer et publier](docs/RELEASE.md)
- [Installer ou migrer le serveur](docs/SERVER.md)
- [Périmètre produit et conventions](docs/PRODUCT.md)

## Compiler et livrer (Windows)

Lance `powershell .\scripts\corxp.ps1` depuis la racine du dépôt. Deux choix :
1. **Compiler et tester** : build de développement sur Android via ADB Wi-Fi/USB ; aucun changement serveur.
2. **Compiler et publier** : nouveau build release signé, version et changelog automatiquement déduits de Git et du manifeste de la dernière publication.

Les deux compilations sont **indépendantes**. Voir [le guide des releases](docs/RELEASE.md).

## Démarrage rapide

### Serveur autonome (nouvelle machine avec Docker + Compose)

```bash
git clone https://github.com/LouisCorbet/CorXP.git
cd CorXP/server
docker compose up -d
```

Il faut pointer le DNS de `app.louiscorbet.fr` vers le serveur et ouvrir TCP 80/443 ; Caddy obtiendra le certificat HTTPS automatiquement. **Ne lancez pas ce compose tel quel si un autre Caddy utilise déjà les ports 80/443** : voir [mode Caddy existant](docs/SERVER.md).

Aucun chemin `/opt/...` n'est imposé. Le script de publication sur le serveur demande explicitement l'emplacement du clone distant (argument `-RemoteDir` ou variable `CORXP_SERVER_DIR`). Voir [guide serveur](docs/SERVER.md).

Le site fonctionne avant la publication du premier APK : le téléchargement s'affiche alors comme indisponible. La publication des APK nécessite la clé de signature Android et un accès SSH au serveur.

### Application Android (Windows)

```powershell
cd mobile
npm install
npx expo run:android --device
```

Pré-requis : Node.js 22.13+, Android Studio/SDK, JDK 17, ADB et débogage USB ou sans fil (voir guide). Cette commande installe un build **de développement**, qui dépend normalement de Metro ; un APK autonome se construit avec le script release et sa signature.

## Règles d'exploitation

- Le téléphone reste la source de vérité : aucune saisie ni XP ne dépend du serveur.
- Le serveur public n'héberge que le site, les APK et le manifeste.
- Les fichiers `server/releases/*.apk` et `server/updates/latest.json` sont des artefacts publiés, **pas** des fichiers source Git.
- La clé de signature Android et ses mots de passe ne vont **jamais** dans Git.
- L'identifiant Android `fr.louiscorbet.corxp` et la clé de signature doivent rester identiques entre les versions.
- Les sauvegardes des APK publiés et du certificat sont souhaitables ; la sauvegarde des données des téléphones requiert une fonctionnalité d'export, à développer.

## État de validation

Le dépôt est amorcé avec les fichiers d'infrastructure et de l'application. **Aucun build Android ni démarrage Docker sur le serveur de production n'a été exécuté depuis cette session**. Les procédures doivent être validées sur ta machine et ton serveur avant une première distribution publique.
