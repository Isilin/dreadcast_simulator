# Guide technique

Le frontend est une application React 19 + TypeScript construite avec Vite,
TanStack Router, TanStack Query et Zustand. Les donnees passent par une API
Hono (`server/`: fonction Vercel `api/server.ts` en dev, conteneur Node sur
forge en prod) adossee a Postgres (`forge-pg` en prod, Neon pour les
previews). Le code suit une organisation feature-sliced: chaque fonctionnalite
garde ses regles, ses donnees et son UI dans une frontiere explicite.

Les conventions de code sont dans [CODING_STANDARDS.md](CODING_STANDARDS.md).

## Demarrage local

```bash
git clone https://github.com/Isilin/dreadcast_simulator.git
cd dreadcast_simulator
corepack enable
pnpm install
pnpm dev
```

Ouvrir [http://localhost:5173](http://localhost:5173).

L'outillage passe par [Vite+](https://viteplus.dev) (`vp`, dans les
devDependencies) : Vite pour le dev et le build, Vitest pour les tests,
Oxlint et Oxfmt pour le lint et le format, tsdown (`vp pack`) pour le bundle
du serveur. Toute la configuration est dans `vite.config.ts`. `pnpm install`
installe aussi le hook git pre-commit (`.vite-hooks/`) qui formate et lint
les fichiers indexes (`vp staged`).

`pnpm dev` proxifie les appels `/api/*` vers la production
(`https://dc-simulator.isilinbn.fr`, `vite.config.ts`): le catalogue, les kits, les implants, les drogues et les
races demandent donc une API deployee fonctionnelle. Pour executer l'API en
local:

```bash
pnpm dev:api                                    # API sur :3001 (.env.local)
API_PROXY_TARGET=http://localhost:3001 pnpm dev # front branche dessus
```

Sans base a disposition, `pnpm dev:api:local` lance l'API sur un Postgres en
memoire (PGlite, migre et seede au demarrage, perdu a l'arret), avec les
comptes de test (voir plus bas) ; « Connexion » ouvre la session de
l'admin de test.

`.env.local` (`vercel env pull`) vise la base Neon de developpement, jamais
la production. La reference de l'API est servie sur `/api/docs`.

Quand le panneau Catalogue affiche `Catalogue indisponible`, le client a recu
une erreur de service: verifier `/api/health` (503 quand la base ne repond
pas), puis les journaux du conteneur dans Coolify (prod) ou de la fonction
`api/server.ts` (preview Vercel). L'interface reste utilisable pour les builds
deja enregistres localement.

### Variables d'environnement

Le serveur (`pnpm dev:api`, fonction Vercel, conteneur) lit la base Postgres
dans `DATABASE_URL`, et nulle part ailleurs. `sslmode=require` y est lu comme
dans libpq (chiffre, certificat non verifie).

- **Prod** (conteneur sur forge) : `DATABASE_URL` dans Coolify vise
  `forge-pg`, migre au demarrage (`DB_MIGRATE=1`, par defaut dans l'image).
- **Previews Vercel** : l'integration Neon donne a chaque branche Git sa
  propre branche de base (`preview/<branche>`) et injecte `DATABASE_URL` /
  `DATABASE_URL_UNPOOLED`. Le build (`pnpm db:preview-setup`, avant
  `pnpm build`) **efface puis reconstruit** cette base a chaque deploiement :
  schemas supprimes, migrations depuis zero, seeds du catalogue tels que
  definis, Pelagia admin, comptes de test et donnees de demo (voir plus
  bas). Tout ce qui a ete fait a la main sur une preview disparait au build
  suivant (un joueur reel est recree a sa prochaine connexion). Le reset
  refuse tout hote qui n'est pas Neon (`server/db/reset.ts`). Hors preview,
  l'etape ne fait rien. L'integration ne supprime jamais ces
  branches : le workflow `neon-cleanup.yml` supprime celle d'une branche Git
  des sa suppression, plus un balayage le lundi (secret `NEON_API_KEY`,
  variable `NEON_PROJECT_ID`). Sinon, le projet Neon finit plein et chaque
  nouvelle preview echoue sur « Resource provisioning failed ». De meme,
  `preview-cleanup.yml` supprime les previews Vercel des branches disparues et
  ne garde que la derniere de chaque branche vivante (secret `VERCEL_TOKEN`,
  variables `VERCEL_PROJECT_ID` et `VERCEL_TEAM_ID`).
- **Local** : `.env.local` (`vercel env pull .env.local`, environnement
  Development) vise la branche principale de Neon. `pnpm db:reset --yes`
  l'efface et la reconstruit comme une preview (Neon seulement).

### Connexion (dc-auth)

La connexion passe par dc-auth (https://dc-auth.isilinbn.fr), le serveur de
connexion OpenID Connect des outils Dreadcast, via
`@isilin/dc-auth-client` (`server/platform/dc-auth.ts`). Un joueur se connecte
avec l'id de son personnage (5 chiffres) : c'est aussi son identifiant dans le
simulateur (table `player`), creee a sa premiere connexion, son nom suivant
celui de dc-auth. La session reste celle du simulateur : cookie HttpOnly
`dc_session` (30 jours, prolonges a l'usage), table `private.session`.

- **Comptes** : crees, reinitialises et desactives dans l'admin de dc-auth.
- **Role admin** : propre au simulateur (`player.role`), change en SQL pour
  l'instant (dc-auth ne le transmet pas).
- **Abonnements** : le joueur achete une formule sur la boutique (lien
  `purchase_url` de chaque formule), un admin l'accorde depuis
  `/admin/abonnements`, ou il modifie aussi les liens d'achat.
- **Catalogue** : les admins modifient, creent et suppriment equipements et
  kits (valeurs, effets, prerequis) et changent les valeurs des races depuis
  `/admin/catalogue`, en direct (le catalogue public est en cache 5 minutes).
  Voir [server/db/README.md](server/db/README.md#seeds) pour les seeds.

Variables du serveur : `DC_AUTH_CLIENT_ID` / `DC_AUTH_CLIENT_SECRET` (client
OIDC enregistre dans dc-auth : `dc-simulator` en prod, `dc-simulator-dev` pour
les previews et localhost), `DC_AUTH_SECRET` (32 caracteres au moins, chiffre
le cookie de connexion), `APP_ORIGIN` (prod :
`https://dc-simulator.isilinbn.fr` ; absent sur les previews, qui prennent
l'origine de chaque requete) et `DC_AUTH_ISSUER` (facultatif, dc-auth de prod
par defaut). L'API locale (`pnpm dev:api:local`) ne contacte pas dc-auth : la
connexion y ouvre directement une session pour l'admin de test.

### Comptes de test et donnees de demo (previews, API locale, dev)

Chaque build de preview, chaque demarrage de l'API locale et `pnpm db:reset`
posent les memes donnees (`server/db/dev-data/`, identiques d'une fois sur
l'autre, dates relatives au moment du build) :

- **Comptes de test** (`test-accounts.ts`), un par profil, dans le selecteur :

| Id    | Compte          | Profil                                              |
| ----- | --------------- | --------------------------------------------------- |
| 00001 | Admin test      | admin, sans abonnement, 1 build                     |
| 00002 | Inscrit gratuit | sans abonnement, 5 builds (limite atteinte)         |
| 00003 | Abonne 1 an     | `annual_1` en cours, 1 build publie, avis et favori |
| 00004 | Abonne illimite | `lifetime`, 1 build publie (note et en favori)      |
| 00005 | Abonne expire   | `annual_1` termine la veille du build, auteur gele  |
| 00006 | Expire bientot  | `annual_1` qui finit 2 jours apres le build         |

- **Donnees de demo** (`demo.ts`) : 16 auteurs (00010 a 00025, hors
  selecteur), une quarantaine de builds avec kits et drogues, une vingtaine
  de publications couvrant les 9 specialisations et etalees sur 8 semaines,
  des avis notes de 1 a 5 et des favoris, un historique d'abonnements
  (passes, en cours, un renouvellement a venir), tous accordes par
  Admin test.

Le bouton « Test » de l'en-tete (pointille orange) ouvre la liste : un clic
ouvre la session du compte sans passer par dc-auth, « Visiteur » deconnecte.
Les dates sont relatives au build : sur une preview ancienne, « Expire
bientot » a pu expirer, un nouveau build le remet. Les routes
(`GET /api/auth/test-accounts`, `POST /api/auth/test-accounts/{id}/session`,
`server/platform/test-accounts.ts`) n'existent que si `VERCEL_ENV=preview` et
sans `APP_ORIGIN` : la prod (forge) n'a ni les routes, ni les comptes, ni le
bouton. Pelagia (76113) reste admin des previews par la vraie connexion.

Le schema, les migrations, les seeds et les regles d'acces de la base sont
decrits dans [server/db/README.md](server/db/README.md).

### Scripts

```bash
pnpm dev          # Serveur de developpement (port 5173)
pnpm check        # Format, lint et types en une passe (CI) ; check:fix corrige
pnpm build        # Build de production du front
pnpm build:server # Bundle du serveur Node (dist-server/, image Docker)
pnpm analyze      # Build avec rapport de taille dans dist/stats.html
pnpm test         # Tests unitaires Vitest
pnpm e2e          # Tests de bout en bout Playwright (front build + API locale)
pnpm lint         # Oxlint seul ; lint:fix corrige
pnpm format       # Formatage Oxfmt ; format:check sans reecriture
pnpm preview      # Preview du build de production
```

Le dossier `.github/` contient la configuration GitHub Copilot (instructions,
prompts, agents) et les workflows GitHub Actions.

## Structure

```text
src/
  domain/          Types stables partages par plusieurs features
  feature/
    build/          Coordination de l'atelier et protocole drag-and-drop
    auth/           Session, connexion et deconnexion via dc-auth, menu du compte
    admin/          Administration : abonnements et catalogue (role admin)
    community/      Communaute: publication, recherche, notes, recommandations
    persistence/    Chargement, snapshots, autosave et builds distants
    profile/        Race, genre et silhouette
    item/           Equipements et slots
    kit/            Kits et racks
    implant/        Implants et baie d'implants
    drug/           Drogues et slot actif
    title/          Titres debloques
    prerequisite/   Prerequis des items et kits (stats, titres, implants, race)
    suit/           Calcul des statistiques finales
    stats/          Feuille de statistiques (base, bonus, total), resume compact
                    et mise en evidence des changements
    subscription/   Abonnements
    theme/          Theme clair/sombre
  ui/               Composants generiques reutilisables
  routes/           Composition des pages et configuration TanStack Router
  styles/           Variables, helpers et animations globales
```

Chaque feature suit autant que possible le decoupage suivant:

```text
feature/<nom>/
  model/        Types, stores, selectors, regles et hooks metier
  services/     Requetes, DTO, schemas et mapping
  ui/           Composants propres au domaine, avec CSS Module co-localise
  index.ts      Surface publique de la feature
```

Les imports entre features passent par leur `index.ts` public. Les imports
internes restent relatifs a leur feature. `src/ui` ne contient que des
composants sans regle metier, par exemple les panneaux generiques et les lignes
de modules installes.

`package.json` declare `"sideEffects": ["**/*.css"]`: seuls les CSS ont des
effets de bord. Sans cette declaration, Rolldown (Vite 8) garde tous les
modules re-exportes par un barrel, et chaque page atterrit dans le bundle
initial. Un `import()` dynamique garde lui aussi tout le namespace de sa cible:
un chargement lazy vise un module qui n'exporte que ce qu'il faut, jamais le
barrel d'une feature.

## Atelier de build

`feature/build` est la feature de workflow. `BuildWorkbench` compose les
panneaux et lit les stores de domaine, mais les composants d'equipement, de
kits, d'implants et de drogues restent dans leurs features respectives.

Le drag-and-drop est decoupe en trois niveaux:

- `drag-drop.types.ts` definit les unions de donnees transportees.
- `drag-drop.helpers.ts` valide les payloads inconnus et produit les annonces
  accessibles.
- `drop.handler.ts` applique les mutations metier sans dependance React.

`workbench-dnd.hook.ts` ne gere que les capteurs, l'etat du drag et le lien
entre `@dnd-kit` et le handler pur. Cette separation permet de tester les
branches de drop sans rendu DOM.

## Persistance et authentification

La persistance conserve le meme contrat public `useBuildPersistence`, mais ses
responsabilites sont separees:

- `persistence.loader.ts` charge le mode local ou distant et gere la migration
  du slot invite.
- `persistence.snapshot.ts` lit, cree et restaure les snapshots dans les
  stores de domaine.
- `autosave.hook.ts` observe les stores et debite les sauvegardes.
- `persistence.remote.ts` gere les builds distants.

L'autosave debite les sauvegardes de 250 ms et les envoie immediatement si
l'atelier est demonte (navigation vers la Communaute par exemple).
`fetchRemoteBuilds` attend les sauvegardes en cours avant de relire les builds.
Le slot actif est memorise pour l'onglet (`sessionStorage`) et `/?slot=N`
ouvre un slot precis, par exemple apres une copie depuis la Communaute.

L'authentification expose une facade dans `auth.service.ts`. `auth.api.ts`
appelle `/api/auth/login`, `/me` et `/logout` (la session voyage dans le cookie
HttpOnly, invisible au JS); `auth.session.ts` lit la session au demarrage et
oublie l'utilisateur sur un 401; `auth.navigation.ts` porte connexion et
deconnexion (pages de dc-auth).

## Communaute

`feature/community` ne depend jamais de `feature/build`; l'atelier charge ses
points d'entree (`PublishBuildButton`, `SimilarBuildsButton`) en lazy depuis
`entry-points.ts` pour garder la Communaute hors du chunk de l'atelier.

- `model/` porte les regles pures: detection de specialisation, filtres
  (URL, requete API), calcul des stats d'un snapshot sans store
  (`computeSnapshotStats` via `computeSuitStats`), payloads et comparaison.
- `services/` appelle l'API par le client type (`callApi`, `hc<AppType>`):
  chemins, parametres et reponses sont types depuis les routes du serveur; les
  snapshots publies (donnees non fiables) sont valides puis normalises en
  `BuildSnapshot` (`community.snapshot.ts`).
- Les fiches et comparaisons rendent un build a partir de props: les stores
  de l'atelier ne sont jamais ecrases par un build consulte.
- Les regles d'acces (abonne, auteur, admin) sont appliquees en base par RLS
  et RPC (voir `server/db/README.md`); l'UI ne fait que les refleter.

L'abonnement actif se lit uniquement via `useActiveSubscription()`
(`feature/subscription`), meme regle que l'API et la base.

## Etat et donnees

Les stores Zustand appartiennent aux features de domaine. TanStack Query gere
les donnees distantes et les etats de chargement. Les snapshots persistants
stockent uniquement les identifiants et valeurs necessaires, puis restaurent
les objets complets a partir du catalogue courant.

Les composants UI ne contiennent pas de logique de requete ou de serialisation.
Les regles qui traversent plusieurs domaines restent dans `feature/build` ou
`feature/persistence`, selon qu'elles concernent le workflow ou le stockage.

## Styles

Chaque composant possede son fichier `*.module.css`. Les variables communes
restent dans `src/styles/theme.css`; les helpers et animations globaux restent
dans `src/styles/`. Les feuilles de route ne contiennent que la composition de
page et les contraintes de placement propres a la route.

## Validation

Depuis la racine du projet:

```bash
pnpm check
pnpm test
pnpm e2e
pnpm build
pnpm analyze
```

Les tests de modele couvrent notamment la validation des payloads DnD, les
annonces d'accessibilite et les mutations de drop. Les parcours de l'atelier
(sauvegarde, onglets, emplacements) sont couverts par les tests Playwright de
`e2e/` (`pnpm exec playwright install chromium` la premiere fois) ; le mobile
reste a verifier a la main.
