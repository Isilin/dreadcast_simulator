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
  preview.ts      Preparation d'une base de preview (migrations, seeds, compte)
  testing/        makeTestDb(): base PGlite migree et remplie pour les tests
```

`migrations/0000_baseline.sql` reprend le schema de l'epoque Supabase
(`supabase/schemas/001` a `040`, inchanges), precede d'un shim d'auth. Les
fichiers d'origine et leurs scripts d'annulation restent lisibles dans
l'historique Git, par exemple
`git show v1.3.2:supabase/schemas/025_table_user_profile.sql`.

## Roles et regles d'acces

Les regles d'acces sont en base: row level security sur chaque table,
fonctions `SECURITY DEFINER` du schema `private` et RPC `community_*`.

- Le role de l'app (`dc_app` sur forge-pg) n'est **pas superuser**: un
  superuser ignore la RLS.
- Chaque requete passe par `withAnon(db, tx => ...)` ou
  `withUser(db, user, tx => ...)`: une transaction avec
  `SET LOCAL ROLE anon|authenticated` et les claims de l'appelant dans
  `request.jwt.claims`, comme le faisait PostgREST.
- Le shim de `0000_baseline` fournit les roles `anon` / `authenticated`,
  `auth.users`, `auth.uid()`, `auth.jwt()` et `auth.role()`, qui lisent ces
  claims: les policies ecrites pour Supabase tournent telles quelles.
- Le role de l'app doit pouvoir basculer sur `anon` et `authenticated`
  (option SET de l'appartenance, migration `0002`).

## Migrations

1. Modifier `schema.ts`.
2. `yarn db:generate --name <changement>` ecrit la migration suivante dans
   `migrations/` (sans base). Les policies et fonctions SQL s'ecrivent a la
   main dans le fichier genere.
3. Ne jamais modifier une migration deja appliquee: en ecrire une nouvelle.

Elles s'appliquent:

- en prod, au demarrage du conteneur (`DB_MIGRATE=1`, par defaut dans
  l'image);
- sur chaque preview Vercel, pendant le build (`yarn db:preview-setup`);
- dans les tests, a chaque `makeTestDb()`.

Le migrateur refuse une base qui a des tables sans historique de migrations
(`drizzle.__drizzle_migrations`): une base remplie a la main ne recoit jamais
la baseline.

## Seeds

`seeds/` contient le catalogue du jeu. Les fichiers sont rejoues dans l'ordre
a chaque build de preview et dans les tests: ils doivent rester rejouables
(`ON CONFLICT`). La prod ne les rejoue pas: son catalogue vient des donnees
migrees depuis Supabase.

Une mise a jour d'equilibrage du jeu s'ecrit dans un nouveau seed
(`021_seed_v4_17_2.sql` par exemple): `UPDATE`, effets en
`ON CONFLICT ... DO UPDATE`, `DELETE` des effets qui tombent a 0. Une fois la
version deployee (le seed peut lire une colonne ajoutee par une migration),
l'executer une fois en prod, dans une transaction, apres une sauvegarde:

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
-- Supprimer un avis
DELETE FROM community_review WHERE id = '<review_id>';

-- Depublier une publication
DELETE FROM community_build WHERE id = '<publication_id>';

-- Corriger un pseudo (definitif cote utilisateur)
UPDATE user_profile SET pseudo = '<nouveau>' WHERE user_id = '<user_id>';

-- Passer a une nouvelle version du jeu
UPDATE game_version SET is_current = false WHERE is_current;
INSERT INTO game_version (code, label, released_at, is_current)
VALUES ('v4.18', 'Version 4.18', CURRENT_DATE, true);
```

Les comptes et les abonnements se gerent avec la CLI de l'image (voir
[FRONTEND_README.md](../../FRONTEND_README.md)).
