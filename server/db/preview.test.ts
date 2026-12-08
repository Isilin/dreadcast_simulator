import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';

import { setupPreviewDatabase } from './preview.js';

const MIGRATIONS_DIR = fileURLToPath(new URL('./migrations', import.meta.url));
const SEEDS_DIR = fileURLToPath(new URL('./seeds', import.meta.url));

let client: PGlite;

beforeEach(async () => {
  client = await PGlite.create({ extensions: { pg_trgm } });
});

afterEach(() => client.close());

const connection = () => ({
  query: (text: string, params?: ReadonlyArray<unknown>) =>
    client.query<Record<string, unknown>>(text, params as Array<unknown>),
  exec: (text: string) => client.exec(text),
});

const setup = () =>
  setupPreviewDatabase(connection(), {
    migrationsDir: MIGRATIONS_DIR,
    seedsDir: SEEDS_DIR,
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
const fingerprints = async () => {
  const entries = await Promise.all(
    CATALOGUE_TABLES.map(async (table) => {
      const { rows } = await client.query<{ hash: string | null }>(
        `SELECT md5(string_agg(r, '|' ORDER BY r)) AS hash
           FROM (SELECT (to_jsonb(t) - 'created_at' - 'updated_at')::text AS r
                   FROM public.${table} t) rows`,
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
    ]);
    expect(report.seeds.length).toBeGreaterThan(0);
    expect(await counts()).toMatchObject({ items: 414, kits: 222 });
    const { rows } = await client.query(
      "SELECT dreadcast_id, role FROM public.player WHERE role = 'admin' ORDER BY dreadcast_id",
    );
    expect(rows).toEqual([
      { dreadcast_id: '00001', role: 'admin' },
      { dreadcast_id: '76113', role: 'admin' },
    ]);
    expect(report.testAccounts).toBe(6);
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
    expect(rows).toEqual([{ n: 12 }]);
  }, 60_000);

  // Every build of a branch replays the seeds on the same Neon database: a
  // relative update (health = health + 380) piled up on each build.
  it('leaves the catalogue values unchanged on replay', async () => {
    await setup();
    const before = await fingerprints();
    await setup();

    expect(await fingerprints()).toEqual(before);
  }, 60_000);

  it('gives the races their current health', async () => {
    await setup();
    await setup();
    const { rows } = await client.query(
      'SELECT type, health FROM public.race ORDER BY type',
    );

    expect(rows).toContainEqual({ type: 'Humain', health: 480 });
    expect(rows).toContainEqual({ type: 'Nain', health: 495 });
  }, 60_000);
});
