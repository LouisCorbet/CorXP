# Serveur de téléchargement — installation, exploitation et migration

## Périmètre

Ce serveur est **statique** : landing page, fichiers APK versionnés et `updates/latest.json`. Il ne reçoit ni les saisies, ni les comptes, ni les XP des utilisateurs.

## A. Serveur vierge avec Docker Compose (mode autonome par défaut)

Prérequis externes : **Linux + Docker Engine + Docker Compose plugin**, Git, DNS `app.louiscorbet.fr` pointant sur l'IP publique, TCP 80/443 autorisés. Un simple `docker compose up -d` installe ensuite tout le service web (image Caddy, HTTPS et montage des fichiers), sans installer Node, Nginx ni un runtime applicatif.

```bash
git clone https://github.com/LouisCorbet/CorXP.git
cd CorXP/server
docker compose up -d
docker compose logs -f
```

Accès : `https://app.louiscorbet.fr`. Le certificat HTTPS est obtenu par Caddy si le DNS et les ports sont corrects.

**Important :** Docker et Docker Compose doivent déjà être installés sur le système hôte. Le DNS, les règles pare-feu et l'accès SSH ne peuvent pas être créés par Compose.

## B. Serveur avec Caddy déjà en place (ton serveur actuel)

**Ne pas lancer le compose autonome** : il veut occuper 80/443, que ton Caddy utilise déjà.

Utiliser l'alternative fournie :

```bash
cd <emplacement-du-clone>/server
docker compose -f compose.existing-caddy.yaml up -d
```

Elle crée le conteneur statique `corxp-site`, sans exposer de port au public, et rejoint le réseau Docker externe `web` déjà partagé avec Caddy. Le réseau doit exister (`docker network create web` si nécessaire). Ajouter dans le Caddyfile de ton proxy existant :

```caddy
app.louiscorbet.fr {
    reverse_proxy corxp-site:80
}
```

Recharger ensuite le Caddy existant selon sa procédure habituelle. Vérifier que le conteneur Caddy rejoint bien le réseau `web`.

## Arborescence

```text
server/
├── compose.yaml                   # Caddy autonome (mode par défaut)
├── compose.existing-caddy.yaml    # Nginx derrière le Caddy existant
├── Caddyfile
├── site/index.html                # Landing page
├── releases/                      # APK signés (non versionnés dans Git)
└── updates/latest.json            # Manifeste publié (non versionné dans Git)
```

Les chemins des volumes sont relatifs au fichier Compose dans `server/` du clone, **pas** à un chemin absolu fixe. Dans les deux modes, les fichiers distribués restent sur le disque de l'hôte.

## Démarrer depuis n'importe quel dossier

Depuis le clone, exécuter `docker compose -f <chemin-du-clone>/server/compose.yaml up -d` ; les chemins des volumes restent correctement relatifs au fichier Compose. Alternativement, les scripts `scripts/server-up.sh` et `scripts/server-up.sh existing-caddy` déterminent eux-mêmes l'emplacement de leur dépôt :

```bash
/path/quelconque/CorXP/scripts/server-up.sh
/path/quelconque/CorXP/scripts/server-up.sh existing-caddy
```

## Vérifications

```bash
curl -I https://app.louiscorbet.fr/
curl -I https://app.louiscorbet.fr/updates/latest.json
```

Avant la première publication, `latest.json` renvoie **404 volontairement** ; le site doit afficher « Bientôt disponible ». Dès qu'un APK a été publié, le manifeste renvoie 200.

## Sauvegarde et migration

Sauvegarder :
- `server/releases/` (APK historiques) et `server/updates/` (manifeste) ;
- **en mode autonome**, volumes Docker `caddy_data` et `caddy_config` (certificats/config Caddy) si tu veux éviter de tout reprovisionner ;
- **sur le poste de développement**, le keystore de signature, séparément du serveur.

Pour migrer : cloner le dépôt sur le nouveau serveur, restaurer `releases/` et `updates/`, puis `docker compose up -d` (avec compose autonome ou alternatif adapté au proxy). Modifier le DNS ; les certificats seront obtenus à nouveau si nécessaire. **Aucune base de données à migrer.**

## Publication et sécurité

Utiliser `scripts/publish.ps1` sur Windows avec accès SSH/SCP au serveur. L'utilisateur SSH doit pouvoir écrire dans les sous-dossiers `releases/` et `updates/` du dossier `server/`, quel que soit son emplacement. Préciser le chemin réel avec `-RemoteDir` ou `CORXP_SERVER_DIR`. Le script met en place le manifeste en dernier.

```powershell
.\scripts\publish.ps1 -Version '0.1.0' -VersionCode 1 -SshTarget 'utilisateur@serveur' -RemoteDir '/home/utilisateur/projets/CorXP/server'
```

Le chemin ci-dessus est **un exemple** : remplacer par l'emplacement réel du clone sur le serveur. Le poste Windows n'a pas besoin de cloner le projet au même emplacement. Il est impossible pour le poste Windows de connaître automatiquement le chemin d'un clone sur une autre machine sans convention ou configuration.

- N'exposer **que** HTTPS et les fichiers publics nécessaires.
- Ne jamais mettre le keystore ou ses mots de passe sur le serveur public.
- Les mises à jour in-app nécessiteront ensuite une fonctionnalité côté application Android ; le serveur fournit déjà l'interface HTTP nécessaire.
- Sur un serveur existant, vérifier les politiques de redémarrage et les limites de ressources.
