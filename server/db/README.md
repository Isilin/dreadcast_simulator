# Base de donnees

Postgres simple, partout: `forge-pg` en prod (PostgreSQL 18, conteneur
Coolify sur forge), une branche Neon par preview Vercel, PGlite (Postgres en
WASM) dans les tests. Le serveur y accede avec Drizzle et `pg`.

## Structure

```text
server/db/
  schema.ts       Schema Drizzle (tables, enums, policies), source des migrations
  relations.ts    Relations Drizzle pour les requetes imbriquees
  client.ts       withAnon / withUser: transaction sous le role anon ou authenticated
  migrate.ts      Applique les migrations en attente (une transaction, verrou)
  migrations/     Migrations drizzle-kit, appliquees dans l'ordre du journal
  seeds/          Catalogue du jeu (drogues, races, implants, items, kits, plans)
  preview.ts      Preparation d'une base de preview (migrations, seeds, admin)
  reset.ts        Efface les schemas d'une base Neon (refuse tout autre hote)
  dev-data/       Comptes de test et donnees de demo (previews, API locale, dev)
  testing/        makeTestDb(): base PGlite migree et remplie pour les tests
```

`migrations/0000_baseline.sql` reprend le schema de l'epoque Supabase
(`supabase/schemas/001` a `040`, inchanges), precede d'un shim d'auth. Les
fichiers d'origine et leurs scripts d'annulation restent lisibles dans
l'historique Git, par exemple
`git show v1.3.2:supabase/schemas/025_table_user_profile.sql`.
`0007_player` a retire ce shim : les joueurs (`player`) sont identifies par
l'id de leur personnage Dreadcast, leur login dc-auth.

## Roles et regles d'acces

Les regles d'acces sont en base: row level security sur chaque table,
fonctions `SECURITY DEFINER` du schema `private` et RPC `community_*`.

- Le role de l'app (`dc_app` sur forge-pg) n'est **pas superuser**: un
  superuser ignore la RLS.
- Chaque requete passe par `withAnon(db, tx => ...)` ou
  `withUser(db, user, tx => ...)`: une transaction avec
  `SET LOCAL ROLE anon|authenticated` et l'appelant dans `app.user_id` (id
  Dreadcast) et `app.role`.
- Les policies lisent l'appelant avec `private.user_id()` et
  `private.is_admin()`. Les admins accordent et revoquent les abonnements,
  creent un joueur jamais connecte et modifient les liens d'achat.
- La connexion (sessions `private.session`, creation des joueurs) passe par
  le role du serveur, proprietaire des tables : la RLS ne s'y applique pas.
- Le role de l'app doit pouvoir basculer sur `anon` et `authenticated`
  (option SET de l'appartenance, migration `0002`).

## Migrations

1. Modifier `schema.ts`.
2. `yarn db:generate --name <changement>` ecrit la migration suivante dans
   `migrations/` (sans base). Les policies et fonctions SQL s'ecrivent a la
   main dans le fichier genere.
3. Ne jamais modifier une migration deja appliquee: en ecrire une nouvelle.
4. Verifier le `when` de la nouvelle entree de `migrations/meta/_journal.json`:
   il doit depasser celui de l'entree precedente. Le migrateur n'applique en
   prod que les entrees plus recentes que la derniere appliquee; une entree
   datee avant passerait en test mais serait ignoree en prod, sans erreur.
   Certaines entrees sont datees en avance: relever alors `when` a la main.
   `journal.test.ts` echoue dans ce cas.

Elles s'appliquent:

- en prod, au demarrage du conteneur (`DB_MIGRATE=1`, par defaut dans
  l'image);
- sur chaque preview Vercel, pendant le build (`pnpm db:preview-setup`),
  depuis zero: la base de la preview est effacee juste avant (`reset.ts`);
- dans les tests, a chaque `makeTestDb()`.

Le migrateur refuse une base qui a des tables sans historique de migrations
(`drizzle.__drizzle_migrations`): une base remplie a la main ne recoit jamais
la baseline.

## Seeds

`seeds/` contient le catalogue du jeu. Les fichiers sont joues dans l'ordre
a chaque build de preview (sur une base videe) et dans les tests: ils doivent
rester rejouables (`ON CONFLICT`), car une base deja remplie peut les
recevoir de nouveau. La prod ne les rejoue pas.

**La prod est la source du catalogue.** Les equipements, les kits (valeurs,
effets, prerequis) et les valeurs des races se modifient sur
`/admin/catalogue`, directement en base (policies admin de la migration
`0013_catalog_admin`). Chaque nuit, le workflow `catalog-sync` lit l'API
publique de la prod (`pnpm catalog:snapshot [origine]`,
`scripts/catalog-snapshot.ts`) et reecrit `900_catalog_snapshot.sql`; s'il a
change, il ouvre une PR `chore/catalog-sync` vers `develop` et y lance la CI.
Joue apres les autres seeds, ce fichier genere impose le catalogue de la prod,
suppressions comprises. Ne pas le modifier a la main, et ne plus ecrire de
seed d'equilibrage pour les items, les kits ou les races.

Exception: un ajout en masse, trop long a saisir dans l'admin (les kits de rue
de `030_street_kits.sql`). Le seed est joue une fois en prod, comme ceux des
implants, et l'instantane est regenere avec lui dans la meme PR. Le jouer en
prod sans attendre apres la fusion: d'ici la, `catalog-sync` proposerait de
retirer ces lignes.

Les implants et les drogues ne sont pas dans l'admin: leurs changements
passent encore par un seed (`UPDATE`, `ON CONFLICT ... DO UPDATE`, `DELETE`
des lignes qui tombent a 0). Une fois la version deployee, l'executer une
fois en prod, dans une transaction, apres une sauvegarde:

```sh
psql -U postgres -d dc_simulateur -v ON_ERROR_STOP=1 -1 -f 021_seed_v4_17_2.sql
```

## Nouvelle base sur forge-pg

`forge-pg` heberge une base et un role par application. Supabase trie avec
ICU `en-US`, alors que la collation par defaut de l'image Alpine (musl) trie
octet par octet: creer chaque base avec ICU.

```sql
CREATE ROLE dc_app LOGIN PASSWORD '...';
CREATE ROLE anon NOLOGIN NOINHERIT;
CREATE ROLE authenticated NOLOGIN NOINHERIT;
GRANT anon, authenticated TO dc_app;
CREATE DATABASE dc_simulateur OWNER dc_app
  LOCALE_PROVIDER icu ICU_LOCALE 'en-US' LOCALE 'en_US.utf8'
  TEMPLATE template0;
REVOKE CONNECT ON DATABASE dc_simulateur FROM PUBLIC;
```

Coolify sauvegarde `dc_simulateur` chaque nuit vers Backblaze B2.

## Maintenance de la Communaute

Pas de moderation integree. Depuis le terminal Coolify de `forge-pg`
(`psql -U postgres -d dc_simulateur`):

```sql
-- Supprimer une note
DELETE FROM community_review WHERE id = '<review_id>';

-- Depublier une publication
DELETE FROM community_build WHERE id = '<publication_id>';

-- Donner ou retirer le role admin (dc-auth ne le transmet pas)
UPDATE player SET role = 'admin' WHERE dreadcast_id = '<id>';

-- Passer a une nouvelle version du jeu
UPDATE game_version SET is_current = false WHERE is_current;
INSERT INTO game_version (code, label, released_at, is_current)
VALUES ('v4.18', 'Version 4.18', CURRENT_DATE, true);
```

Les comptes se gerent dans dc-auth, les abonnements et le catalogue sur les
pages `/admin/abonnements` et `/admin/catalogue` du simulateur (voir
[FRONTEND_README.md](../../FRONTEND_README.md)).
