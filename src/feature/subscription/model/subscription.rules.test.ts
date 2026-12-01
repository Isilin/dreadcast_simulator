import { describe, expect, it } from 'vite-plus/test';

import {
  findBestYearlyPlan,
  getActiveSubscription,
  getUpcomingSubscriptions,
  isSubscriptionActive,
  pricePerYear,
} from './subscription.rules';

describe('subscription rules', () => {
  const now = Date.parse('2026-01-01T00:00:00.000Z');
  const started = '2025-01-01T00:00:00.000Z';

  it('accepts only subscriptions that started and have not ended', () => {
    expect(
      isSubscriptionActive(
        { startsAt: started, endsAt: '2026-01-01T00:00:00.000Z' },
        now,
      ),
    ).toBe(true);
    expect(
      isSubscriptionActive(
        {
          startsAt: '2026-02-01T00:00:00.000Z',
          endsAt: '2026-12-31T00:00:00.000Z',
        },
        now,
      ),
    ).toBe(false);
    expect(
      isSubscriptionActive(
        { startsAt: started, endsAt: '2025-12-31T23:59:59.000Z' },
        now,
      ),
    ).toBe(false);
    expect(
      isSubscriptionActive({ startsAt: started, endsAt: 'not-a-date' }, now),
    ).toBe(false);
  });

  it('returns the first active subscription', () => {
    const expired = {
      id: 'expired',
      startsAt: started,
      endsAt: '2025-06-01T00:00:00.000Z',
    };
    const active = {
      id: 'active',
      startsAt: '2025-06-01T00:00:00.000Z',
      endsAt: '9999-12-31T23:59:59.999Z',
    };

    expect(getActiveSubscription([expired, active], now)?.id).toBe('active');
    expect(getActiveSubscription([expired], now)).toBeUndefined();
  });

  it('keeps the subscriptions that start later, soonest first', () => {
    const upcoming = getUpcomingSubscriptions(
      [
        { startsAt: started, endsAt: '2026-06-01T00:00:00.000Z' },
        {
          startsAt: '2026-09-01T00:00:00.000Z',
          endsAt: '2026-10-01T00:00:00.000Z',
        },
        {
          startsAt: '2026-06-01T00:00:00.000Z',
          endsAt: '2026-09-01T00:00:00.000Z',
        },
      ],
      now,
    );

    expect(upcoming.map(({ startsAt }) => startsAt)).toEqual([
      '2026-06-01T00:00:00.000Z',
      '2026-09-01T00:00:00.000Z',
    ]);
  });
});

describe('pricePerYear and findBestYearlyPlan', () => {
  const plans = [
    { code: 'annual_1', priceCents: 50000, durationIngameYears: 1 },
    { code: 'annual_6', priceCents: 250000, durationIngameYears: 6 },
    { code: 'annual_12', priceCents: 450000, durationIngameYears: 12 },
    { code: 'lifetime', priceCents: 800000, durationIngameYears: null },
  ];

  it('prices a year in game, none for the lifetime plan', () => {
    expect(pricePerYear(plans[1])).toBe(41667);
    expect(pricePerYear(plans[3])).toBeNull();
  });

  it('finds the plan whose year costs least', () => {
    expect(findBestYearlyPlan(plans)).toBe('annual_12');
    expect(findBestYearlyPlan(plans.slice(0, 1))).toBeNull();
  });
});
