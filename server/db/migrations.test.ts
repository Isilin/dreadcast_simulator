import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';

import { migrate } from './migrate.js';
import { MIGRATIONS_DIR } from './testing/test-db.js';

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

/** The migrations up to `lastTag`, in a directory of their own. */
const migrationsUpTo = async (lastTag: string) => {
  const dir = await mkdtemp(join(tmpdir(), 'migrations-'));
  await cp(MIGRATIONS_DIR, dir, { recursive: true });
  const journalPath = join(dir, 'meta', '_journal.json');
  const journal = JSON.parse(await readFile(journalPath, 'utf8')) as {
    entries: Array<{ tag: string }>;
  };
  const last = journal.entries.findIndex(({ tag }) => tag === lastTag);
  journal.entries = journal.entries.slice(0, last + 1);
  await writeFile(journalPath, JSON.stringify(journal));
  return dir;
};

describe('migrations', () => {
  it('let a non-superuser owner that creates the roles switch to them (Neon)', async () => {
    // Neon: the database belongs to a CREATEROLE role that is not superuser,
    // and the migrations create anon / authenticated themselves.
    await client.exec(`
      CREATE ROLE app_owner LOGIN CREATEROLE NOSUPERUSER;
      ALTER DATABASE postgres OWNER TO app_owner;
      SET ROLE app_owner;
    `);

    await migrate(connection(), MIGRATIONS_DIR);

    const { rows } = await client.query<{ anon: boolean; auth: boolean }>(
      `SELECT pg_has_role('anon', 'SET') AS anon,
              pg_has_role('authenticated', 'SET') AS auth`,
    );
    expect(rows[0]).toEqual({ anon: true, auth: true });
    await client.exec(`
      BEGIN;
      SET LOCAL ROLE anon;
      SELECT count(*) FROM public.item;
      SET LOCAL ROLE authenticated;
      SELECT count(*) FROM public.build;
      ROLLBACK;
    `);
  }, 60_000);

  describe('0007_player (sign-in through dc-auth)', () => {
    const oldAccount = async (email: string) => {
      const { rows } = await client.query<{ id: string }>(
        'INSERT INTO auth.users (email) VALUES ($1) RETURNING id',
        [email],
      );
      return rows[0]!.id;
    };

    let before: string;

    beforeEach(async () => {
      before = await migrationsUpTo('0006_subscription_plan_label');
      await migrate(connection(), before);
      await client.exec(`
        INSERT INTO public.subscription_plan
          (code, label, duration_ingame_years, price_cents, sort_order)
        VALUES ('annual_1', '1 an', 1, 50000, 1);
      `);
    }, 60_000);

    afterEach(() => rm(before, { recursive: true, force: true }));

    it('moves the accounts and their data to the Dreadcast ids', async () => {
      const pelagia = await oldAccount('pelagia.nomura@imperium.dc');
      const omen = await oldAccount('Omen.Saeji@imperium.dc');
      const judson = await oldAccount('judson@imperium.dc');
      const preview = await oldAccount('preview@example.com');
      for (const user of [pelagia, omen, judson, preview]) {
        await client.query(
          `INSERT INTO public.build (user_id, snapshot) VALUES ($1, '{}')`,
          [user],
        );
      }
      await client.query(
        `INSERT INTO public.subscription
           (user_id, plan_code, plan_name, price_cents, starts_at, ends_at, status, validated_at, validated_by)
         VALUES ($1, 'annual_1', '1 an', 50000, now(), now() + interval '1 month', 'validated', now(), $2),
                ($1, 'annual_1', '1 an', 50000, now(), now() + interval '1 month', 'pending', NULL, NULL),
                ($2, 'annual_1', '1 an', 50000, now(), now() + interval '1 month', 'validated', now(), $3)`,
        [omen, pelagia, preview],
      );

      await migrate(connection(), MIGRATIONS_DIR);

      const players = await client.query(
        'SELECT dreadcast_id, name, role FROM public.player ORDER BY dreadcast_id',
      );
      expect(players.rows).toEqual([
        { dreadcast_id: '01609', name: 'Omen', role: 'user' },
        { dreadcast_id: '76113', name: 'Pelagia', role: 'admin' },
      ]);
      const builds = await client.query(
        'SELECT user_id FROM public.build ORDER BY user_id',
      );
      expect(builds.rows).toEqual([{ user_id: '01609' }, { user_id: '76113' }]);
      const subscriptions = await client.query(
        'SELECT user_id, granted_by FROM public.subscription ORDER BY user_id',
      );
      expect(subscriptions.rows).toEqual([
        { user_id: '01609', granted_by: '76113' },
        { user_id: '76113', granted_by: null },
      ]);
      const auth = await client.query(
        "SELECT to_regnamespace('auth') IS NULL AS gone",
      );
      expect(auth.rows[0]).toEqual({ gone: true });
    }, 60_000);

    it('stops when a production account has no Dreadcast id', async () => {
      await oldAccount('inconnu@imperium.dc');

      await expect(migrate(connection(), MIGRATIONS_DIR)).rejects.toThrow(
        /inconnu@imperium\.dc/,
      );
    }, 60_000);
  });

  describe('0012_community_health_fix', () => {
    const STAT_KEYS = [
      'strength',
      'agility',
      'robustness',
      'perception',
      'stealth',
      'computing',
      'medicine',
      'engineering',
      'health',
      'stamina',
      'integrity',
      'speed',
      'initiative',
      'raceDamage',
      'hitRating',
      'teamHeal',
      'cacDamage',
      'criticalCacChance',
      'criticalCacDamage',
      'hitDamages',
      'criticalHitDamage',
    ];

    let before: string;

    beforeEach(async () => {
      before = await migrationsUpTo('0011_december_patch');
      await migrate(connection(), before);
    }, 60_000);

    afterEach(() => rm(before, { recursive: true, force: true }));

    it('takes the base 116 back from the published health', async () => {
      // Kobold (480) published with the base +116 the app used to add, and
      // 2 kits x 20 health.
      const stats = {
        ...Object.fromEntries(STAT_KEYS.map((key) => [key, 0])),
        robustness: 180,
        health: 636,
        stamina: 216,
      };
      await client.exec(`
        INSERT INTO public.player (dreadcast_id, name) VALUES ('10001', 'Alice');
        INSERT INTO public.game_version (code, label) VALUES ('test', 'Test');
      `);
      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO public.community_build
           (author_id, title, specialization, detected_specialization,
            game_version, race, gender, key_stats)
         VALUES ('10001', 'Kobold tank', 'tank', 'tank', 'test', 'Kobold',
                 'female', private.community_key_stats('tank', $1::jsonb))
         RETURNING id`,
        [JSON.stringify(stats)],
      );
      const id = rows[0]!.id;
      await client.query(
        `INSERT INTO public.community_build_content
           (publication_id, author_id, snapshot, stats, stat_vec)
         VALUES ($1, '10001', '{}', $2::jsonb,
                 private.community_stats_to_vec($2::jsonb))`,
        [id, JSON.stringify(stats)],
      );

      await migrate(connection(), MIGRATIONS_DIR);

      const content = await client.query<{
        stats: Record<string, number>;
        stat_vec: number[];
      }>(
        'SELECT stats, stat_vec FROM public.community_build_content WHERE publication_id = $1',
        [id],
      );
      const { stats: fixed, stat_vec: vec } = content.rows[0]!;
      expect(Number(fixed.health)).toBe(520);
      expect(Number(fixed.stamina)).toBe(216);
      expect(vec[STAT_KEYS.indexOf('health')]).toBe(520);
      expect(vec[STAT_KEYS.indexOf('stamina')]).toBe(216);

      const build = await client.query<{
        key_stats: Array<{ stat: string; value: number }>;
      }>('SELECT key_stats FROM public.community_build WHERE id = $1', [id]);
      expect(
        build.rows[0]!.key_stats.map(({ stat, value }) => [
          stat,
          Number(value),
        ]),
      ).toEqual([
        ['robustness', 180],
        ['health', 520],
        ['integrity', 0],
        ['stamina', 216],
      ]);
    }, 60_000);
  });
});
