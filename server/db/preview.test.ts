import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import bcrypt from 'bcryptjs';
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

const setup = (password?: string) =>
  setupPreviewDatabase(connection(), {
    migrationsDir: MIGRATIONS_DIR,
    seedsDir: SEEDS_DIR,
    account: password ? { email: 'Preview@Example.com', password } : undefined,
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

const storedHash = async () => {
  const { rows } = await client.query<{ encrypted_password: string }>(
    `SELECT encrypted_password FROM auth.users WHERE email = 'preview@example.com'`,
  );
  expect(rows).toHaveLength(1);
  return rows[0]?.encrypted_password ?? '';
};

describe('setupPreviewDatabase', () => {
  it('migrates, seeds the catalogue and creates the preview account', async () => {
    const report = await setup('first-password');

    expect(report.applied).toEqual([
      '0000_baseline',
      '0001_sessions',
      '0002_role_set_option',
      '0003_subscription_cancel',
      '0004_subscription_plans_public',
      '0005_kit_damage_bonus_game_versions',
      '0006_subscription_plan_label',
    ]);
    expect(report.seeds.length).toBeGreaterThan(0);
    expect(report.account).toBe('preview@example.com');
    expect(await counts()).toMatchObject({ items: 414, kits: 222 });
    expect(await bcrypt.compare('first-password', await storedHash())).toBe(
      true,
    );
  }, 60_000);

  it('replays on the next build without duplicates, updating the password', async () => {
    await setup('first-password');
    const before = await counts();
    const report = await setup('second-password');

    expect(report.applied).toEqual([]);
    expect(await counts()).toEqual(before);
    expect(await bcrypt.compare('second-password', await storedHash())).toBe(
      true,
    );
  }, 60_000);

  it('creates no account without one configured', async () => {
    const report = await setup();

    expect(report.account).toBeNull();
    const { rows } = await client.query('SELECT 1 FROM auth.users');
    expect(rows).toHaveLength(0);
  }, 60_000);
});
