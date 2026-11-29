import { describe, expect, it } from 'vite-plus/test';

import {
  getActiveSubscription,
  getPendingSubscriptions,
  isSubscriptionActive,
} from './subscription.rules';

describe('subscription rules', () => {
  const now = Date.parse('2026-01-01T00:00:00.000Z');

  it('accepts only validated subscriptions that have not ended', () => {
    expect(
      isSubscriptionActive(
        { status: 'validated', endsAt: '2026-01-01T00:00:00.000Z' },
        now,
      ),
    ).toBe(true);
    expect(
      isSubscriptionActive(
        { status: 'pending', endsAt: '2026-12-31T00:00:00.000Z' },
        now,
      ),
    ).toBe(false);
    expect(
      isSubscriptionActive(
        { status: 'validated', endsAt: '2025-12-31T23:59:59.000Z' },
        now,
      ),
    ).toBe(false);
    expect(
      isSubscriptionActive({ status: 'validated', endsAt: 'not-a-date' }, now),
    ).toBe(false);
  });

  it('returns the first active subscription', () => {
    const expired = {
      id: 'expired',
      status: 'validated' as const,
      endsAt: '2025-06-01T00:00:00.000Z',
    };
    const active = {
      id: 'active',
      status: 'validated' as const,
      endsAt: '9999-12-31T23:59:59.999Z',
    };

    expect(getActiveSubscription([expired, active], now)?.id).toBe('active');
    expect(getActiveSubscription([expired], now)).toBeUndefined();
  });
});

describe('getPendingSubscriptions', () => {
  it('keeps the requests waiting for an admin, oldest first', () => {
    const pending = getPendingSubscriptions([
      { status: 'validated', createdAt: '2026-01-01', startsAt: '2026-01-01' },
      { status: 'pending', createdAt: '2026-03-01', startsAt: '2026-03-01' },
      { status: 'pending', createdAt: '2026-02-01', startsAt: '2026-02-01' },
    ] as const);

    expect(pending.map(({ createdAt }) => createdAt)).toEqual([
      '2026-02-01',
      '2026-03-01',
    ]);
  });
});
