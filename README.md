# js-webserver

Application web de gestion de personnages de la mythologie grecque avec rendu côté serveur, développée avec Express et EJS. Contrairement à `js-apiserver`, elle produit des pages HTML et reçoit les interactions utilisateur essentiellement par formulaires.

## Fonctionnalités

- Liste, fiche, création, modification et suppression des personnages.
- Gestion de plusieurs relations par type et téléversement des images.
- Graphe interactif des relations avec D3.
- Vérification des règles d'équipe et arène de combat entre deux API.
- Réutilisation des services de `js-npmpackage` et des mêmes formats de persistance.
- Formulaires URL-encodés, `method-override` pour PUT/PATCH/DELETE et formulaire multipart pour l'image.
- CSS et JavaScript client regroupés par Vite. Les opérations métier passent par les formulaires et le rendu EJS, pas par un client JSON.

## Installation

Prérequis : Git, Node.js, npm et, de préférence, nvm pour sélectionner la version de Node.js.

```bash
git clone git@git.ig-edu.univ-paris13.fr:e12110037/js-webserver.git
cd js-webserver
nvm install
nvm use
```

Le projet consomme le paquet privé `@e12110037/js-npmpackage`, hébergé dans la Package Registry du GitLab universitaire (projet 604). Le fichier `.npmrc` versionné configure le scope et lit le jeton depuis l'environnement.

Pour une installation locale, créer un fichier `.env` à la racine (ou définir directement la variable d'environnement avec un jeton de lecture autorisé) :

```dotenv
REGISTRY_CONSUMER_NPM_TOKEN="REMPLACER_PAR_LE_JETON_DE_LECTURE"
```

Puis, dans le terminal utilisé pour installer le projet :

```bash
set -a
. ./.env
set +a
npm ci
```

Ne pas versionner le fichier `.env` ni un jeton. En CI GitLab, la variable protégée et masquée `REGISTRY_CONSUMER_NPM_TOKEN` doit être disponible sur la branche exécutée.

## Démarrage

Générer d'abord les ressources client :

```bash
npm run build
```

Si `js-apiserver` et `js-webserver` sont clonés côte à côte, le webserver peut utiliser le jeu de données de démonstration de l'API :

```bash
export JS_DATA_DIR_PATH="$(cd ../js-apiserver/data && pwd)"
PORT=8082 npm start
```

Ouvrir <http://localhost:8082/>. Le port par défaut est 3000 ; 8082 permet de laisser l'API sur le port 8080.

Attention : un même `JS_DATA_DIR_PATH` désigne les mêmes personnages et images. Les modifications faites sur un serveur affectent donc l'autre. Pour tester indépendamment :

```bash
export JS_DATA_DIR_PATH="$(mktemp -d)"
PORT=8082 npm run start:seeds
```

Le seeding remplit un stockage neuf ; les images peuvent ensuite être ajoutées via l'interface.

Pour redémarrer automatiquement lors de modifications serveur :

```bash
PORT=8082 npm run start:watch
```

Relancer `npm run build` après une modification de `client/`.

## Pages et actions

| Route | Utilisation |
| --- | --- |
| GET `/` | Liste des personnages |
| GET `/info` | Version et équipe |
| GET `/characters/new` | Formulaire de création |
| GET `/characters/:id` | Fiche du personnage |
| GET `/characters/:id/edit` | Formulaire de modification |
| POST `/characters` | Création |
| PUT/PATCH/DELETE `/characters/:id` | Remplacement, modification partielle, suppression |
| POST `/characters/:id/picture` | Téléversement d'une image |
| GET `/pictures/:picture_id` | Image binaire |
| GET `/graph` | Graphe des relations |
| POST `/check_rules` | Résultat de la vérification d'équipe |
| GET/POST `/fight` | Formulaire et résultat de combat |

Les méthodes PUT, PATCH et DELETE sont accessibles via un formulaire POST comprenant le champ caché `_method`. L'arène accepte les URL de deux **API JSON**, et non les URL des serveurs HTML. Pour une démonstration, utiliser deux instances de `js-apiserver` lancées sur des ports différents.

## Tests et build

```bash
npm run test:ci
npm run build
```

`npm test` lance également la suite Node.js. Les tests portent sur les pages, les opérations de gestion, les images, les services mutualisés, les règles d'équipe, le combat et la politique de cache. Le pipeline GitLab exécute l'installation et les tests ; le build peut être exécuté localement pour vérifier la génération des ressources statiques.

## Structure

- `src/main.js` et `src/app.js` : démarrage et configuration Express/EJS.
- `src/routes/` : pages et traitements des formulaires.
- `src/utils/` : normalisation des valeurs de formulaire.
- `views/` : templates EJS.
- `client/` : JavaScript et CSS client.
- `public/dist/` : bundles générés par Vite, non versionnés.
- `tests/` et `test-utils/` : tests.
- `js-npmpackage` : modèles, traitements métier, repositories et bibliothèque de graphe.

Le serveur HTML utilise directement les services du paquet privé. Il ne dépend pas de `js-apiserver` pour ses opérations de gestion courantes.

## Auteur

Lyes DJEMAA — Master 2 P2S, Université Sorbonne Paris Nord.

TP de développement JavaScript avancé ubiquitaire — équipe **Les uniques LYuuss**.
