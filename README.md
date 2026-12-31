# Premiers Pas

MVP du service d'accueil des nouveaux arrivants de l'AMSP (Agence Métropolitaine des Services Publics, établissement fictif).
La fonction centrale est un **assistant qui ne répond qu'à partir des documents autorisés pour le poste de l'agent**.
Le contrôle d'accès est appliqué deux fois : dans le code, puis dans la base de données (Row-Level Security).

Le MVP fonctionne sur les données fictives du kit : 5 services, 9 comptes de test et 20 documents (D01 à D20).

## Prérequis

- Node.js 22 (version LTS)
- Docker Desktop
- Git

## Installation

1. Cloner le dépôt. Dans VS Code : « Clone Repository », puis l'adresse du dépôt.
2. Copier le fichier de configuration, puis remplacer les valeurs « changemoi » :

   ```bash
   cp .env.example .env
   ```

3. Démarrer la base de données :

   ```bash
   docker compose up -d postgres
   ```

4. Installer les dépendances :

   ```bash
   npm install
   ```

5. Créer les tables et charger le jeu de données du kit (comptes, documents, indexation) :

   ```bash
   npm run base:charger -w api
   ```

6. Lancer l'API en mode développement, sur http://localhost:3000 :

   ```bash
   npm run dev -w api
   ```

   Vérification : http://localhost:3000/api/sante répond `{"statut":"ok"}`.

7. Dans un second terminal, lancer l'interface :

   ```bash
   npm run dev -w web
   ```

   Puis ouvrir http://localhost:5173. Vite transmet les appels `/api` à l'API : les deux terminaux doivent rester ouverts.

Pour tout lancer dans Docker, derrière Caddy en HTTPS (https://localhost:8443) :

```bash
docker compose up --build -d
docker compose run --rm api npm run base:charger
```

## Comptes de démonstration

Les données sont fictives. Les numéros de téléphone appartiennent à la plage réservée par l'ARCEP aux œuvres de fiction.

| Compte                                                    | Rôle               | Connexion                                                         |
| --------------------------------------------------------- | ------------------ | ----------------------------------------------------------------- |
| Karim Haddad (Propreté)                                   | Nouvel arrivant    | 06 39 98 00 01 + code                                             |
| Thomas Nguyen (Espaces verts)                             | Nouvel arrivant    | 06 39 98 00 02 + code                                             |
| Inès Barbier (Budget)                                     | Nouvel arrivant    | 06 39 98 00 03 + code                                             |
| Léa Morin (Commande publique)                             | Nouvel arrivant    | 06 39 98 00 04 + code                                             |
| Mehdi Benali, Julien Roche, Sophie Lambert, Claire Dufour | Manager            | `mehdi.benali`, `julien.roche`, `sophie.lambert`, `claire.dufour` |
| Nadia Koné                                                | Administratrice RH | `nadia.kone`                                                      |

Mot de passe des managers et de la RH : `PremiersPas-2027!` (modifiable avec la variable `SEED_MOT_DE_PASSE`).
L'envoi des SMS est simulé : en développement, le code apparaît dans le terminal de l'API.

## L'assistant et l'IA

- `IA_FOURNISSEUR=local` (par défaut) : aucun réseau, aucune clé. Les vecteurs sont calculés localement et la réponse reprend les phrases des documents les plus pertinentes. C'est le mode des tests automatiques.
- `IA_FOURNISSEUR=mistral` : les modèles de Mistral AI, entreprise française (`mistral-small-latest` pour les réponses, `mistral-embed` pour les vecteurs, 1 024 dimensions). La clé, créée sur console.mistral.ai, va dans `IA_CLE`. Le format d'API utilisé est standard : un autre hébergeur français se branche en changeant seulement `IA_URL` et les noms de modèles. Après un changement de fournisseur, relancer `npm run base:charger -w api` pour réindexer.

## Tests

```bash
npm test
```

Les tests créent et rechargent une base dédiée (`premierpas_test`), sans toucher à la base de développement. Ils comprennent :

- le **test de cloisonnement** : 9 comptes × 28 documents, en consultation directe, dans la liste, dans l'assistant et directement dans la base ;
- les 10 cas de test du kit ;
- l'authentification (code à usage unique, blocage, sessions, CSRF), l'assistant (sources, injection, orientation), l'administration RH et la sécurité (injection SQL, en-têtes, erreurs).

Qualité du code : `npm run lint`, `npm run format:verifier`, `npm run audit`.
GitHub Actions lance l'ensemble à chaque envoi sur le dépôt.

## Documentation de l'API

La spécification OpenAPI est dans [`api/openapi.yaml`](api/openapi.yaml). L'API la sert aussi sur `/api/openapi.yaml`.
Elle peut être lue avec https://editor.swagger.io ou une extension OpenAPI de VS Code.

## Organisation du code

```
web/                        Interface React (Vite), mobile d'abord
├── src/pages/              Les 15 écrans E01 à E15 de l'expression de besoin
├── src/composants/         Gabarit, champs, statuts, affichage des documents
└── src/outils/             Client de l'API, session, libellés
api/
├── openapi.yaml            Spécification de l'API
├── seed/                   Jeu de données du kit : comptes, documents D01 à D20
├── scripts/charger.js      Création des tables et chargement des données
├── src/
│   ├── app.js              Assemblage de l'application Express
│   ├── server.js           Démarrage : migrations puis écoute
│   ├── config.js           Configuration validée au démarrage
│   ├── db/                 Schéma Drizzle, migrations SQL, Row-Level Security
│   ├── middlewares/        Session, rôles, anti-CSRF, validation, erreurs, limitation
│   ├── ia/                 Fournisseurs d'IA (local pour les tests, Mistral)
│   ├── commun/             Erreurs, journal, SMS simulé, téléphone
│   └── modules/
│       ├── auth/           US-01 à US-03
│       ├── acces/          Matrice d'accès (première barrière du cloisonnement)
│       ├── documents/      US-05, découpage et indexation
│       ├── assistant/      US-04, US-06
│       ├── orientation/    US-07
│       ├── equipements/    US-08, US-09
│       └── admin/          US-10 à US-12
└── tests/                  Vitest et Supertest
```

## Correspondance avec l'expression de besoin

| User story                              | Code                                                                 | Tests                                        |
| --------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------- |
| US-01 à US-03 Authentification et rôles | `modules/auth`, `middlewares`                                        | `auth.test.js`                               |
| US-04 Réponse sourcée                   | `modules/assistant`                                                  | `assistant.test.js`                          |
| US-05 Documents autorisés               | `modules/documents`, `modules/acces`, migration `0001_cloisonnement` | `cloisonnement.test.js`, `regles.test.js`    |
| US-06 Résistance au détournement        | `modules/assistant`, `ia/mistral.js`                                 | `assistant.test.js`, `cloisonnement.test.js` |
| US-07 Orientation                       | `modules/orientation`                                                | `assistant.test.js`                          |
| US-08, US-09 Accès et équipements       | `modules/equipements`                                                | `equipements.test.js`                        |
| US-10 à US-12 Administration RH         | `modules/admin`                                                      | `admin.test.js`                              |

## Sécurité, en bref

- Mots de passe hachés avec Argon2id ; codes à usage unique hachés, valables 10 minutes, invalidés après 5 essais.
- Sessions côté serveur ; cookie httpOnly, Secure et SameSite=Strict ; jeton anti-CSRF sur chaque requête qui modifie.
- Requêtes toujours paramétrées (Drizzle) ; entrées validées par Zod ; erreurs sans détail technique.
- Cloisonnement en trois points : filtrage dans le code, Row-Level Security dans la base, contrôle des sources citées avant l'affichage.
- Aucune question posée à l'assistant n'est enregistrée ; le journal des accès ne contient aucun contenu.
- Secrets hors du code (fichier `.env`, jamais versionné) ; HTTPS par Caddy, y compris en local.
- Interface : aucun HTML injecté (`dangerouslySetInnerHTML` interdit par ESLint) ; le contenu des documents est affiché comme du texte ; politique de sécurité du contenu (CSP) stricte servie par Caddy.
