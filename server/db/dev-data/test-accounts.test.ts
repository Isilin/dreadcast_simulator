import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';

import { makeTestDb, type TestDb } from '../testing/test-db.js';
import { seedTestAccounts, TEST_ACCOUNTS } from './test-accounts.js';

let testDb: TestDb;

const connection = () => ({
  query: (text: string, params?: ReadonlyArray<unknown>) =>
    testDb.admin.query<Record<string, unknown>>(text, params as Array<unknown>),
  exec: (text: string) => testDb.admin.exec(text),
});

const rows = async (text: string) =>
  (await testDb.admin.query<Record<string, unknown>>(text)).rows;

/** Whether private.has_active_subscription() holds for the player. */
const isSubscriber = async (dreadcastId: string) => {
  await testDb.admin.query('BEGIN');
  try {
    await testDb.admin.query("SELECT set_config('app.user_id', $1, true)", [
      dreadcastId,
    ]);
    const result = await testDb.admin.query<{ active: boolean }>(
      'SELECT private.has_active_subscription() AS active',
    );
    return result.rows[0]?.active;
  } finally {
    await testDb.admin.query('ROLLBACK');
  }
};

beforeAll(async () => {
  testDb = await makeTestDb();
  await seedTestAccounts(connection());
}, 60_000);

afterAll(() => testDb.close());

describe('seedTestAccounts', () => {
  it('creates one player per test account', async () => {
    expect(
      await rows(
        "SELECT dreadcast_id, name, role FROM public.player WHERE dreadcast_id LIKE '0000%' ORDER BY dreadcast_id",
      ),
    ).toEqual(
      TEST_ACCOUNTS.map(({ dreadcastId, name, role }) => ({
        dreadcast_id: dreadcastId,
        name,
        role,
      })),
    );
  });

  it('gives each profile its subscription', async () => {
    expect(await isSubscriber('00001')).toBe(false);
    expect(await isSubscriber('00002')).toBe(false);
    expect(await isSubscriber('00003')).toBe(true);
    expect(await isSubscriber('00004')).toBe(true);
    expect(await isSubscriber('00005')).toBe(false);
    expect(await isSubscriber('00006')).toBe(true);

    expect(
      await rows(
        `SELECT user_id, plan_code, granted_by,
                ends_at > now() + interval '1 day' AND ends_at < now() + interval '3 days' AS ends_soon,
                ends_at = '9999-12-31T23:59:59.999Z'::timestamptz AS lifetime
           FROM public.subscription ORDER BY user_id`,
      ),
    ).toEqual([
      expect.objectContaining({ user_id: '00003', plan_code: 'annual_1' }),
      expect.objectContaining({
        user_id: '00004',
        plan_code: 'lifetime',
        lifetime: true,
      }),
      expect.objectContaining({ user_id: '00005', plan_code: 'annual_1' }),
      {
        user_id: '00006',
        plan_code: 'annual_1',
        granted_by: '00001',
        ends_soon: true,
        lifetime: false,
      },
    ]);
  });

  it('fills the free account up to its limit of builds', async () => {
    expect(
      await rows(
        'SELECT user_id, count(*)::int AS builds FROM public.build GROUP BY user_id ORDER BY user_id',
      ),
    ).toEqual([
      { user_id: '00001', builds: 1 },
      { user_id: '00002', builds: 5 },
      { user_id: '00003', builds: 2 },
      { user_id: '00004', builds: 2 },
      { user_id: '00005', builds: 1 },
      { user_id: '00006', builds: 1 },
    ]);
  });

  it('builds hold the snapshot the workbench saves', async () => {
    const [build] = await rows(
      "SELECT snapshot FROM public.build WHERE user_id = '00003' ORDER BY created_at LIMIT 1",
    );
    const snapshot = build?.snapshot as Record<string, Record<string, unknown>>;

    expect(snapshot.profile).toEqual({ race: 'Elfe', gender: 'female' });
    expect(Object.keys(snapshot.items ?? {})).toHaveLength(7);
    expect(snapshot.items?.rightArm).toEqual({ id: expect.any(String) });
    const kits = Object.values(snapshot.kits ?? {}) as Array<
      Array<{ id: string; number: number }>
    >;
    expect(kits).toHaveLength(7);
    expect(kits.flat().length).toBeGreaterThan(0);
    const kitIds = kits.flat().map((kit) => kit.id);
    expect(
      await rows(
        `SELECT count(*)::int AS n FROM public.kit WHERE id = ANY('{${kitIds.join(',')}}'::text[])`,
      ),
    ).toEqual([{ n: new Set(kitIds).size }]);
  });

  it('publishes builds, reviewed and liked by the yearly subscriber', async () => {
    expect(
      await rows(
        `SELECT cb.author_id, cb.specialization, cb.rating_count,
                (SELECT count(*)::int FROM public.community_favorite f WHERE f.publication_id = cb.id) AS favorites
           FROM public.community_build cb ORDER BY cb.author_id`,
      ),
    ).toEqual([
      {
        author_id: '00003',
        specialization: 'tireur',
        rating_count: 0,
        favorites: 0,
      },
      {
        author_id: '00004',
        specialization: 'combattant_cac',
        rating_count: 1,
        favorites: 1,
      },
      {
        author_id: '00005',
        specialization: 'tank',
        rating_count: 0,
        favorites: 0,
      },
    ]);
  });

  it('puts the accounts back as they were on the next run', async () => {
    await testDb.admin.query(
      "INSERT INTO public.build (user_id, snapshot) VALUES ('00002', '{}'::jsonb)",
    );
    await seedTestAccounts(connection());

    expect(
      await rows(
        "SELECT count(*)::int AS builds FROM public.build WHERE user_id = '00002'",
      ),
    ).toEqual([{ builds: 5 }]);
    expect(
      await rows('SELECT count(*)::int AS n FROM public.community_build'),
    ).toEqual([{ n: 3 }]);
    expect(
      await rows('SELECT count(*)::int AS n FROM public.subscription'),
    ).toEqual([{ n: 4 }]);
  });
});
