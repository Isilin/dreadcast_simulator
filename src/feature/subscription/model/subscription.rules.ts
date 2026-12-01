import type { SubscriptionRecord } from './subscription.types';

type SubscriptionState = Pick<SubscriptionRecord, 'startsAt' | 'endsAt'>;

const timestamp = (value: string) => new Date(value).getTime();

/**
 * Same rule as the API and private.has_active_subscription(): started and
 * not over.
 */
export const isSubscriptionActive = (
  subscription: SubscriptionState,
  now = Date.now(),
): boolean => {
  const start = timestamp(subscription.startsAt);
  const end = timestamp(subscription.endsAt);
  return (
    Number.isFinite(start) && Number.isFinite(end) && start <= now && end >= now
  );
};

export const getActiveSubscription = <T extends SubscriptionState>(
  subscriptions: ReadonlyArray<T>,
  now = Date.now(),
): T | undefined =>
  subscriptions.find((subscription) => isSubscriptionActive(subscription, now));

/** Subscriptions that start later (a renewal), soonest first. */
export const getUpcomingSubscriptions = <T extends SubscriptionState>(
  subscriptions: ReadonlyArray<T>,
  now = Date.now(),
): T[] =>
  subscriptions
    .filter(({ startsAt }) => timestamp(startsAt) > now)
    // filter() already made a copy: sorting it leaves the input untouched.
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
