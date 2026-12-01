import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';

import {
  createPlan,
  createPlayer,
  makeTestDb,
  playerUser,
  SHOP_URL,
  subscribe,
  type TestDb,
} from '../../db/testing/test-db.js';
import { isDbError } from '../../platform/db-error.js';
import {
  makeSubscriptionAdminRepo,
  makeSubscriptionPlansRepo,
  makeSubscriptionRepo,
} from './subscription.repo.postgres.js';

let testDb: TestDb;
const ADMIN = '90000';
const ALICE = '10001';
const BOB = '10002';

beforeAll(async () => {
  testDb = await makeTestDb({ seed: false });
  await createPlan(testDb);
  await createPlayer(testDb, ADMIN, { name: 'Admine', role: 'admin' });
  await createPlayer(testDb, ALICE, { name: 'Alice' });
  await createPlayer(testDb, BOB, { name: 'Bob' });
}, 60_000);

afterAll(() => testDb.close());

const subscriptionsOf = (dreadcastId: string) =>
  makeSubscriptionRepo(testDb.db)(playerUser(dreadcastId));
const adminRepo = () =>
  makeSubscriptionAdminRepo(testDb.db)(playerUser(ADMIN, 'admin'));
const notAdmin = () =>
  makeSubscriptionAdminRepo(testDb.db)(playerUser(ALICE, 'user'));

const MONTH_PLAN = {
  code: 'month',
  label: 'Un mois',
  duration_ingame_years: 1,
  price_cents: 1000,
  sort_order: 1,
  purchase_url: SHOP_URL,
};

const errorCode = (error: unknown) => (isDbError(error) ? error.code : error);

describe('subscription repositories (Postgres)', () => {
  it('shows the active plans and their shop link to a guest', async () => {
    expect(await makeSubscriptionPlansRepo(testDb.db).activePlans()).toEqual([
      MONTH_PLAN,
    ]);
  });

  it('lets an admin grant a subscription, active for its owner only', async () => {
    const [plan] = await adminRepo().plans();
    if (!plan) {
      throw new Error('No plan');
    }
    const now = Date.now();
    const granted = await adminRepo().grant(ALICE, plan, {
      startsAt: new Date(now - 60_000).toISOString(),
      endsAt: new Date(now + 86_400_000).toISOString(),
    });

    expect(granted).toMatchObject({
      user_id: ALICE,
      plan_code: 'month',
      granted_by: ADMIN,
      player_name: 'Alice',
    });
    expect(granted.granted_at).toMatch(/T.*\+00:00$/);
    expect(await subscriptionsOf(ALICE).hasActive()).toBe(true);
    expect(await subscriptionsOf(ALICE).listMine()).toHaveLength(1);
    expect(await subscriptionsOf(BOB).hasActive()).toBe(false);
    expect(await subscriptionsOf(BOB).listMine()).toEqual([]);
  });

  it('counts a subscription that starts later as not active yet', async () => {
    const carol = await createPlayer(testDb, '10003');
    const [plan] = await adminRepo().plans();
    if (!plan) {
      throw new Error('No plan');
    }
    await adminRepo().grant(carol, plan, {
      startsAt: new Date(Date.now() + 86_400_000).toISOString(),
      endsAt: new Date(Date.now() + 2 * 86_400_000).toISOString(),
    });

    expect(await subscriptionsOf(carol).hasActive()).toBe(false);
    expect(await adminRepo().endsOf(carol)).toHaveLength(1);
  });

  it('refuses every admin write to a player', async () => {
    const [plan] = await adminRepo().plans();
    if (!plan) {
      throw new Error('No plan');
    }
    const range = {
      startsAt: new Date().toISOString(),
      endsAt: new Date(Date.now() + 1000).toISOString(),
    };

    expect(
      errorCode(
        await notAdmin()
          .grant(BOB, plan, range)
          .catch((e) => e),
      ),
    ).toBe('42501');
    expect(
      errorCode(
        await notAdmin()
          .createPlayer('10009', 'X')
          .catch((e) => e),
      ),
    ).toBe('42501');
    expect(await notAdmin().setPurchaseUrl('month', SHOP_URL)).toBeNull();
    // A player only reads their own subscriptions.
    expect(
      (await notAdmin().subscriptions()).every((row) => row.user_id === ALICE),
    ).toBe(true);
  });

  it('lets an admin revoke a subscription', async () => {
    await subscribe(testDb, BOB);
    const [subscription] = await subscriptionsOf(BOB).listMine();
    if (!subscription) {
      throw new Error('No subscription');
    }

    expect(await adminRepo().revoke(subscription.id)).toBe(true);
    expect(await adminRepo().revoke(subscription.id)).toBe(false);
    expect(await subscriptionsOf(BOB).listMine()).toEqual([]);
  });

  it('lets an admin create a player who never signed in', async () => {
    const created = await adminRepo().createPlayer('10010', 'Nouveau');

    expect(created).toMatchObject({
      dreadcast_id: '10010',
      name: 'Nouveau',
      role: 'user',
      last_seen_at: null,
    });
    expect(await adminRepo().player('10010')).toEqual(created);
    expect(await adminRepo().player('99999')).toBeNull();
    expect((await adminRepo().players()).map((p) => p.name)).toContain(
      'Nouveau',
    );
  });

  it('lets an admin edit the shop link of a plan', async () => {
    const url = 'https://shop.example/autre';

    expect(await adminRepo().setPurchaseUrl('month', url)).toMatchObject({
      code: 'month',
      purchase_url: url,
    });
    expect(await adminRepo().setPurchaseUrl('unknown', url)).toBeNull();
    expect(
      errorCode(
        await adminRepo()
          .setPurchaseUrl('month', 'http://insecure.example')
          .catch((e) => e),
      ),
    ).toBe('23514');
  });
});
