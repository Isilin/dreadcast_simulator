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
    ]);
    expect(report.seeds.length).toBeGreaterThan(0);
    expect(await counts()).toMatchObject({ items: 414, kits: 222 });
    const { rows } = await client.query(
      'SELECT dreadcast_id, role FROM public.player',
    );
    expect(rows).toEqual([{ dreadcast_id: '76113', role: 'admin' }]);
  }, 60_000);

  it('replays on the next build without duplicates', async () => {
    await setup();
    const before = await counts();
    const report = await setup();

    expect(report.applied).toEqual([]);
    expect(await counts()).toEqual(before);
  }, 60_000);
});
