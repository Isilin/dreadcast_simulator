import { beforeEach, describe, expect, it } from 'vite-plus/test';

import { DbError } from '../../platform/db-error.js';
import {
  ADMIN_TOKEN,
  makeTestApi,
  TEST_ADMIN,
  TEST_USER,
  VALID_TOKEN,
} from '../../testing/test-api.js';
import type { SubscriptionAdminRepo } from './subscription.repo.js';
import { INFINITE_SUBSCRIPTION_END_ISO } from './subscription.rules.js';
import type {
  AdminPlan,
  AdminSubscription,
  Player,
  Subscription,
  SubscriptionPlan,
} from './subscription.schema.js';

const SHOP = 'https://shop.example/plans';

const plan: SubscriptionPlan = {
  code: 'year',
  label: 'Un an',
  duration_ingame_years: 12,
  price_cents: 500,
  sort_order: 1,
  purchase_url: SHOP,
};
const adminPlans: Array<AdminPlan> = [
  { ...plan, is_active: true },
  { ...plan, code: 'old', is_active: false },
];

const mine: Subscription = {
  id: '3f0c6a52-6d1e-4b8a-9f62-2a1d0c7e5b11',
  user_id: TEST_USER.dreadcastId,
  plan_code: 'year',
  plan_name: 'Un an',
  price_cents: 500,
  starts_at: '2026-01-01T00:00:00+00:00',
  ends_at: '2027-01-01T00:00:00+00:00',
  granted_at: '2026-01-01T00:00:00+00:00',
  granted_by: TEST_ADMIN.dreadcastId,
};

const knownPlayer: Player = {
  dreadcast_id: '11111',
  name: 'Connu',
  role: 'user',
  created_at: '2026-01-01T00:00:00+00:00',
  last_seen_at: null,
};

let created: Array<{ id: string; name: string }>;
let granted: Array<{ id: string; startsAt: string; endsAt: string }>;
let ends: Array<string>;

const admin: Partial<SubscriptionAdminRepo> = {
  players: async () => [knownPlayer],
  subscriptions: async () => [],
  plans: async () => adminPlans,
  player: async (id) => (id === knownPlayer.dreadcast_id ? knownPlayer : null),
  createPlayer: async (id, name) => {
    created.push({ id, name });
    return { ...knownPlayer, dreadcast_id: id, name };
  },
  endsOf: async () => ends,
  grant: async (id, selected, range): Promise<AdminSubscription> => {
    granted.push({ id, ...range });
    return {
      ...mine,
      user_id: id,
      plan_code: selected.code,
      starts_at: range.startsAt,
      ends_at: range.endsAt,
      player_name: 'Connu',
    };
  },
  revoke: async (id) => id === mine.id,
  setPurchaseUrl: async (code, url) =>
    code === 'year' ? { ...adminPlans[0]!, purchase_url: url } : null,
};

const request = makeTestApi({
  subscriptionPlans: async () => [plan],
  subscriptions: { listMine: async () => [mine] },
  subscriptionAdmin: admin,
});

const asPlayer = { token: VALID_TOKEN };
const asAdmin = { token: ADMIN_TOKEN };

beforeEach(() => {
  created = [];
  granted = [];
  ends = [];
});

const grant = (body: unknown) =>
  request('/api/admin/subscriptions', { ...asAdmin, method: 'POST', body });

describe('subscriptions', () => {
  it('lists the active plans with their shop link to everyone', async () => {
    const guest = await request('/api/subscription-plans');
    expect(guest.status).toBe(200);
    expect(await guest.json()).toEqual([plan]);
  });

  it('lists the subscriptions of the player', async () => {
    expect((await request('/api/subscriptions')).status).toBe(401);

    const response = await request('/api/subscriptions', asPlayer);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([mine]);
  });
});

describe('admin of the subscriptions', () => {
  it('is for admins only', async () => {
    for (const [method, path] of [
      ['GET', '/api/admin/players'],
      ['GET', '/api/admin/subscriptions'],
      ['GET', '/api/admin/subscription-plans'],
      ['POST', '/api/admin/subscriptions'],
      ['DELETE', `/api/admin/subscriptions/${mine.id}`],
      ['PUT', '/api/admin/subscription-plans/year/purchase-url'],
    ] as const) {
      expect((await request(path, { method })).status).toBe(401);
      const player = await request(path, {
        ...asPlayer,
        method,
        ...(method === 'GET' ? {} : { body: {} }),
      });
      expect(player.status).toBe(403);
      expect(await player.json()).toEqual({
        error: 'Réservé aux administrateurs.',
      });
    }
  });

  it('lists the players and every plan', async () => {
    expect(await (await request('/api/admin/players', asAdmin)).json()).toEqual(
      [knownPlayer],
    );
    expect(
      await (await request('/api/admin/subscription-plans', asAdmin)).json(),
    ).toEqual(adminPlans);
  });

  it('grants a subscription that starts now without a running one', async () => {
    const before = Date.now();
    const response = await grant({ dreadcastId: '11111', planCode: 'year' });

    expect(response.status).toBe(201);
    expect(created).toEqual([]);
    const [entry] = granted;
    expect(entry?.id).toBe('11111');
    expect(Date.parse(entry!.startsAt)).toBeGreaterThanOrEqual(before);
  });

  it('follows the running subscription by default, or starts when told', async () => {
    ends = ['2099-01-01T00:00:00.000Z'];
    await grant({ dreadcastId: '11111', planCode: 'year' });
    await grant({
      dreadcastId: '11111',
      planCode: 'year',
      startsAt: '2030-05-01T00:00:00+00:00',
    });

    expect(granted.map((entry) => entry.startsAt)).toEqual([
      '2099-01-01T00:00:00.000Z',
      '2030-05-01T00:00:00.000Z',
    ]);
    expect(granted[0]?.endsAt).toBe('2100-01-01T00:00:00.000Z');
  });

  it('refuses to add after a subscription that never ends', async () => {
    ends = [INFINITE_SUBSCRIPTION_END_ISO];
    const response = await grant({ dreadcastId: '11111', planCode: 'year' });

    expect(response.status).toBe(409);
    expect(granted).toEqual([]);
  });

  it('creates a player who never signed in, given their name', async () => {
    const nameless = await grant({ dreadcastId: '22222', planCode: 'year' });
    expect(nameless.status).toBe(400);
    expect(created).toEqual([]);

    const response = await grant({
      dreadcastId: '22222',
      name: ' Nouvelle ',
      planCode: 'year',
    });
    expect(response.status).toBe(201);
    expect(created).toEqual([{ id: '22222', name: 'Nouvelle' }]);
  });

  it('refuses an inactive or unknown plan and a malformed id', async () => {
    for (const body of [
      { dreadcastId: '11111', planCode: 'old' },
      { dreadcastId: '11111', planCode: 'unknown' },
      { dreadcastId: '1111', planCode: 'year' },
    ]) {
      expect((await grant(body)).status).toBe(400);
    }
    expect(granted).toEqual([]);
  });

  it('keeps going when the player signs in meanwhile', async () => {
    const racing = makeTestApi({
      subscriptionAdmin: {
        ...admin,
        player: async () => null,
        createPlayer: async () => {
          throw new DbError({ code: '23505', message: 'duplicate' });
        },
      },
    });
    const response = await racing('/api/admin/subscriptions', {
      ...asAdmin,
      method: 'POST',
      body: { dreadcastId: '33333', name: 'Rapide', planCode: 'year' },
    });

    expect(response.status).toBe(201);
  });

  it('revokes a subscription', async () => {
    const ok = await request(`/api/admin/subscriptions/${mine.id}`, {
      ...asAdmin,
      method: 'DELETE',
    });
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ id: mine.id });

    const missing = await request(
      '/api/admin/subscriptions/9b2d4c1e-0f3a-4e5b-8c6d-7e8f9a0b1c2d',
      { ...asAdmin, method: 'DELETE' },
    );
    expect(missing.status).toBe(404);
  });

  it('edits the shop link of a plan, https only', async () => {
    const path = '/api/admin/subscription-plans/year/purchase-url';
    const ok = await request(path, {
      ...asAdmin,
      method: 'PUT',
      body: { purchaseUrl: 'https://shop.example/new' },
    });
    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({
      purchase_url: 'https://shop.example/new',
    });

    const insecure = await request(path, {
      ...asAdmin,
      method: 'PUT',
      body: { purchaseUrl: 'http://shop.example' },
    });
    expect(insecure.status).toBe(400);

    const unknown = await request(
      '/api/admin/subscription-plans/nope/purchase-url',
      { ...asAdmin, method: 'PUT', body: { purchaseUrl: SHOP } },
    );
    expect(unknown.status).toBe(404);
  });
});
