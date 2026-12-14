import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';

import { setupPreviewDatabase } from './preview.js';
import { wipeSchemas } from './reset.js';

const MIGRATIONS_DIR = fileURLToPath(new URL('./migrations', import.meta.url));
const SEEDS_DIR = fileURLToPath(new URL('./seeds', import.meta.url));

let client: PGlite;

// Starting PGlite can take over 10 s while the whole suite runs in parallel.
beforeEach(async () => {
  client = await PGlite.create({ extensions: { pg_trgm } });
}, 60_000);

afterEach(() => client.close());

const connection = () => ({
  query: (text: string, params?: ReadonlyArray<unknown>) =>
    client.query<Record<string, unknown>>(text, params as Array<unknown>),
  exec: (text: string) => client.exec(text),
});

/** Setup on the database as it is. */
const setup = () =>
  setupPreviewDatabase(connection(), {
    migrationsDir: MIGRATIONS_DIR,
    seedsDir: SEEDS_DIR,
  });

/** Setup after a reset, as every preview build does. */
const rebuild = () =>
  setupPreviewDatabase(connection(), {
    migrationsDir: MIGRATIONS_DIR,
    seedsDir: SEEDS_DIR,
    reset: wipeSchemas,
  });

const counts = async () => {
  const { rows } = await client.query(
    `SELECT (SELECT count(*)::int FROM public.item) AS items,
            (SELECT count(*)::int FROM public.kit) AS kits,
            (SELECT count(*)::int FROM public.item_effect) AS item_effects,
            (SELECT count(*)::int FROM public.kit_effect) AS kit_effects,
            (SELECT count(*)::int FROM public.implant_value) AS implant_values,
            (SELECT count(*)::int FROM public.stat_modifier) AS stat_modifiers`,
  );
  return rows[0];
};

/** Catalogue tables the seeds write, compared value by value on replay. */
const CATALOGUE_TABLES = [
  'race',
  'implant',
  'implant_attribute',
  'implant_value',
  'item',
  'item_effect',
  'kit',
  'kit_effect',
  'stat_modifier',
];

/** One fingerprint per table: every row, in a stable order. The upserts
 *  refresh created_at / updated_at, which are not catalogue values. */
const fingerprints = async ({
  withoutIds = false,
}: { withoutIds?: boolean } = {}) => {
  const entries = await Promise.all(
    CATALOGUE_TABLES.map(async (table) => {
      const { rows } = await client.query<{ hash: string | null }>(
        `SELECT md5(string_agg(r, '|' ORDER BY r)) AS hash
           FROM (SELECT (to_jsonb(t) - 'created_at' - 'updated_at'
                             - $1::text)::text AS r
                   FROM public.${table} t) rows`,
        [withoutIds ? 'id' : ''],
      );
      return [table, rows[0]?.hash] as const;
    }),
  );
  return Object.fromEntries(entries);
};

describe('setupPreviewDatabase', () => {
  it('migrates and seeds the catalogue', async () => {
    const report = await setup();

    expect(report.applied).toEqual([
      '0000_baseline',
      '0001_sessions',
      '0002_role_set_option',
      '0003_subscription_cancel',
      '0004_subscription_plans_public',
      '0005_kit_damage_bonus_game_versions',
      '0006_subscription_plan_label',
      '0007_player',
      '0008_drop_review_body',
      '0009_community_showcase',
      '0010_initiative_stat',
      '0011_december_patch',
      '0012_community_health_fix',
      '0013_catalog_admin',
    ]);
    expect(report.seeds.length).toBeGreaterThan(0);
    // The catalogue follows production (seed 900): no count by heart.
    const { items, kits } = (await counts()) as { items: number; kits: number };
    expect(items).toBeGreaterThan(0);
    expect(kits).toBeGreaterThan(0);
    const { rows } = await client.query(
      "SELECT dreadcast_id, role FROM public.player WHERE role = 'admin' ORDER BY dreadcast_id",
    );
    expect(rows).toEqual([
      { dreadcast_id: '00001', role: 'admin' },
      { dreadcast_id: '76113', role: 'admin' },
    ]);
    expect(report.devData).toMatchObject({ testAccounts: 6, players: 16 });
  }, 60_000);

  it('replays on the next build without duplicates', async () => {
    await setup();
    const before = await counts();
    const report = await setup();

    expect(report.applied).toEqual([]);
    expect(await counts()).toEqual(before);
    const { rows } = await client.query(
      'SELECT count(*)::int AS n FROM public.build',
    );
    expect(rows).toEqual([{ n: 12 + report.devData.builds }]);
  }, 60_000);

  // Every build of a branch replays the seeds on the same Neon database: a
  // relative update (health = health + 380) piled up on each build.
  it('leaves the catalogue values unchanged on replay', async () => {
    await setup();
    const before = await fingerprints();
    await setup();

    expect(await fingerprints()).toEqual(before);
  }, 60_000);

  // The health of a race holds the base bonus (+380, seed 018) once: the
  // values themselves follow production (seed 900), edited by the admins.
  it('gives the races their health, base bonus included once', async () => {
    await setup();
    await setup();
    const { rows } = await client.query<{ health: number }>(
      'SELECT health FROM public.race',
    );

    expect(rows).toHaveLength(11);
    for (const { health } of rows) {
      expect(health).toBeGreaterThanOrEqual(380);
      expect(health).toBeLessThan(760);
    }
  }, 60_000);
});

/**
 * What a build leaves in the database, without the generated ids and the
 * dates: the same on every rebuild.
 */
const state = async () => {
  const read = async (text: string) => (await client.query(text)).rows;
  return {
    // Generated uuids (effects, implant values) differ from one build to the
    // next.
    catalogue: await fingerprints({ withoutIds: true }),
    players: await read(
      'SELECT dreadcast_id, name, role FROM public.player ORDER BY dreadcast_id',
    ),
    builds: await read(
      'SELECT user_id, snapshot FROM public.build ORDER BY user_id, created_at',
    ),
    subscriptions: await read(
      'SELECT user_id, plan_code, granted_by FROM public.subscription ORDER BY user_id, starts_at',
    ),
    publications: await read(
      `SELECT author_id, title, specialization, race::text, rating_count, rating_sum
         FROM public.community_build ORDER BY author_id, title`,
    ),
    reviews: await read(
      `SELECT cb.title, r.reviewer_id, r.stars
         FROM public.community_review r
         JOIN public.community_build cb ON cb.id = r.publication_id
        ORDER BY cb.title, r.reviewer_id`,
    ),
    favorites: await read(
      `SELECT cb.title, f.user_id
         FROM public.community_favorite f
         JOIN public.community_build cb ON cb.id = f.publication_id
        ORDER BY cb.title, f.user_id`,
    ),
  };
};

describe('setupPreviewDatabase with a reset (every preview build)', () => {
  it('builds the same database from scratch, whatever was broken', async () => {
    await rebuild();
    const fresh = await state();

    await client.exec(`
      DROP TABLE public.community_favorite CASCADE;
      UPDATE public.item SET tech = tech + 100;
      DELETE FROM public.kit WHERE id IN (SELECT id FROM public.kit LIMIT 5);
      INSERT INTO public.player (dreadcast_id, name, role) VALUES ('99999', 'Réel', 'user');
      UPDATE public.subscription SET ends_at = now() + interval '50 years' WHERE user_id = '00005';
    `);
    const report = await rebuild();

    expect(report.reset).toBe(true);
    expect(report.applied).toHaveLength(14);
    expect(await state()).toEqual(fresh);
  }, 120_000);
});
