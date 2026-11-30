import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';

import {
  createPlan,
  createUser,
  makeTestDb,
  subscribe,
  userClaims,
  type TestDb,
} from '../../db/testing/test-db.js';
import {
  makeSubscriptionPlansRepo,
  makeSubscriptionRepo,
} from './subscription.repo.postgres.js';

let testDb: TestDb;
let alice: string;
let bob: string;

beforeAll(async () => {
  testDb = await makeTestDb({ seed: false });
  await createPlan(testDb);
  alice = await createUser(testDb, 'alice@example.com');
  bob = await createUser(testDb, 'bob@example.com');
}, 60_000);

afterAll(() => testDb.close());

const subscriptionsOf = (userId: string) =>
  makeSubscriptionRepo(testDb.db)(userClaims(userId));

describe('subscription repository (Postgres)', () => {
  it('lists the active plans', async () => {
    const plan = {
      code: 'month',
      label: 'Un mois',
      duration_ingame_years: 1,
      price_cents: 1000,
      sort_order: 1,
    };
    expect(await subscriptionsOf(alice).activePlans()).toEqual([plan]);
    expect(await subscriptionsOf(alice).activePlan('month')).toEqual(plan);
    await expect(
      subscriptionsOf(alice).activePlan('unknown'),
    ).rejects.toMatchObject({ code: 'NO_ROWS' });
  });

  it('creates a pending subscription, not active yet', async () => {
    const repo = subscriptionsOf(alice);
    const [plan] = await repo.activePlans();
    if (!plan) {
      throw new Error('No plan');
    }

    const created = await repo.create(plan, {
      startsAt: '2026-11-27T00:00:00Z',
      endsAt: '2026-12-27T00:00:00Z',
    });

    expect(created).toMatchObject({
      user_id: alice,
      plan_code: 'month',
      status: 'pending',
      validated_at: null,
    });
    expect(created.created_at).toMatch(/T.*\+00:00$/);
    expect(await repo.listMine()).toEqual([created]);
    expect(await repo.hasActive()).toBe(false);
  });

  it('shows the active plans to a guest', async () => {
    expect(await makeSubscriptionPlansRepo(testDb.db).activePlans()).toEqual([
      {
        code: 'month',
        label: 'Un mois',
        duration_ingame_years: 1,
        price_cents: 1000,
        sort_order: 1,
      },
    ]);
  });

  it('withdraws its own pending request only', async () => {
    const repo = subscriptionsOf(alice);
    const [plan] = await repo.activePlans();
    if (!plan) {
      throw new Error('No plan');
    }
    const request = await repo.create(plan, {
      startsAt: '2026-11-28T00:00:00Z',
      endsAt: '2026-12-28T00:00:00Z',
    });

    expect(await subscriptionsOf(bob).cancelPending(request.id)).toBe(false);
    expect(await repo.cancelPending(request.id)).toBe(true);
    expect(await repo.cancelPending(request.id)).toBe(false);
    expect((await repo.listMine()).some(({ id }) => id === request.id)).toBe(
      false,
    );
  });

  it('keeps a validated subscription', async () => {
    const carol = await createUser(testDb, 'carol@example.com');
    await subscribe(testDb, carol);
    const [validated] = await subscriptionsOf(carol).listMine();
    if (!validated) {
      throw new Error('No subscription');
    }

    expect(await subscriptionsOf(carol).cancelPending(validated.id)).toBe(
      false,
    );
    expect(await subscriptionsOf(carol).listMine()).toHaveLength(1);
  });

  it('sees a validated subscription as active, for its owner only', async () => {
    await subscribe(testDb, bob);
    expect(await subscriptionsOf(bob).hasActive()).toBe(true);
    expect(await subscriptionsOf(bob).listMine()).toHaveLength(1);
    expect(
      (await subscriptionsOf(alice).listMine()).every(
        (row) => row.user_id === alice,
      ),
    ).toBe(true);
  });
});
