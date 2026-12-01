import { describe, expect, it } from 'vite-plus/test';

import {
  buildSubscriptionDateRange,
  defaultSubscriptionStart,
  INFINITE_SUBSCRIPTION_END_ISO,
} from './subscription.rules.js';

describe('buildSubscriptionDateRange', () => {
  const start = new Date('2026-01-31T10:00:00.000Z');

  it('adds one real month per in-game year', () => {
    expect(buildSubscriptionDateRange(2, start)).toEqual({
      startsAt: '2026-01-31T10:00:00.000Z',
      endsAt: '2026-03-31T10:00:00.000Z',
    });
  });

  it('never ends without duration', () => {
    expect(buildSubscriptionDateRange(null, start).endsAt).toBe(
      INFINITE_SUBSCRIPTION_END_ISO,
    );
  });
});

describe('defaultSubscriptionStart', () => {
  const now = new Date('2026-06-01T00:00:00.000Z');

  it('starts now without a running subscription', () => {
    expect(defaultSubscriptionStart([], now)).toEqual(now);
    expect(defaultSubscriptionStart(['2026-01-01T00:00:00.000Z'], now)).toEqual(
      now,
    );
  });

  it('follows the subscription that ends last', () => {
    expect(
      defaultSubscriptionStart(
        ['2026-07-01T00:00:00.000Z', '2026-09-01T00:00:00.000Z'],
        now,
      ),
    ).toEqual(new Date('2026-09-01T00:00:00.000Z'));
  });

  it('has nothing to add after a subscription that never ends', () => {
    expect(
      defaultSubscriptionStart([INFINITE_SUBSCRIPTION_END_ISO], now),
    ).toBeNull();
  });
});
