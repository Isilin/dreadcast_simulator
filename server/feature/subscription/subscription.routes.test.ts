import { describe, expect, it } from 'vite-plus/test';

import { DbError, NO_ROWS } from '../../platform/db-error.js';
import {
  makeTestApi,
  TEST_USER_ID,
  VALID_TOKEN,
} from '../../testing/test-api.js';
import type { Subscription, SubscriptionPlan } from './subscription.schema.js';

const plan: SubscriptionPlan = {
  code: 'year',
  label: 'Un an',
  duration_ingame_years: 12,
  price_cents: 500,
  sort_order: 1,
};

const created: Array<{ plan: SubscriptionPlan; endsAt: string }> = [];

const PENDING_ID = '3f0c6a52-6d1e-4b8a-9f62-2a1d0c7e5b11';
const cancelled: string[] = [];

const request = makeTestApi({
  subscriptions: {
    activePlans: async () => [plan],
    activePlan: async (code) => {
      if (code !== plan.code) {
        throw new DbError({ code: NO_ROWS, message: '0 rows' });
      }
      return plan;
    },
    listMine: async () => [],
    create: async (selected, range): Promise<Subscription> => {
      created.push({ plan: selected, endsAt: range.endsAt });
      return {
        id: 'sub-1',
        user_id: TEST_USER_ID,
        plan_code: selected.code,
        plan_name: selected.label,
        price_cents: selected.price_cents,
        starts_at: range.startsAt,
        ends_at: range.endsAt,
        status: 'pending',
        validated_at: null,
        validated_by: null,
        created_at: range.startsAt,
      };
    },
    cancelPending: async (id) => {
      cancelled.push(id);
      return id === PENDING_ID;
    },
  },
});

const auth = { token: VALID_TOKEN };

describe('subscriptions', () => {
  it('lists the active plans to everyone, guests included', async () => {
    const guest = await request('/api/subscription-plans');
    expect(guest.status).toBe(200);
    expect(await guest.json()).toEqual([plan]);

    const member = await request('/api/subscription-plans', auth);
    expect(member.status).toBe(200);
    expect(await member.json()).toEqual([plan]);
  });

  it('creates a pending subscription with 201', async () => {
    const response = await request('/api/subscriptions', {
      ...auth,
      method: 'POST',
      body: { planCode: 'year' },
    });

    expect(response.status).toBe(201);
    expect(response.headers.get('cache-control')).toBe(
      'no-store, no-cache, must-revalidate',
    );
    expect(await response.json()).toMatchObject({
      plan_code: 'year',
      status: 'pending',
    });
    expect(created).toHaveLength(1);
  });

  it('answers 400 for an unknown plan', async () => {
    const response = await request('/api/subscriptions', {
      ...auth,
      method: 'POST',
      body: { planCode: 'lifetime' },
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: 'Plan abonnement introuvable.',
    });
  });

  it('answers 400 with the legacy message on an invalid payload', async () => {
    const response = await request('/api/subscriptions', {
      ...auth,
      method: 'POST',
      body: { planCode: '' },
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: 'Payload abonnement invalide.',
    });
  });

  it('withdraws a pending request', async () => {
    expect(
      (
        await request(`/api/subscriptions/${PENDING_ID}`, {
          method: 'DELETE',
        })
      ).status,
    ).toBe(401);

    const response = await request(`/api/subscriptions/${PENDING_ID}`, {
      ...auth,
      method: 'DELETE',
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: PENDING_ID });
    expect(cancelled).toEqual([PENDING_ID]);
  });

  it('answers 404 when no pending request has this id', async () => {
    const response = await request(
      '/api/subscriptions/9b2d4c1e-0f3a-4e5b-8c6d-7e8f9a0b1c2d',
      { ...auth, method: 'DELETE' },
    );

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: 'Aucune demande en attente à annuler.',
    });
  });

  it('answers 400 for an id that is not a uuid', async () => {
    const response = await request('/api/subscriptions/abc', {
      ...auth,
      method: 'DELETE',
    });

    expect(response.status).toBe(400);
  });
});
