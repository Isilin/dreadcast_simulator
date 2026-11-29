import type { SubscriptionRecord } from './subscription.types';

type SubscriptionState = Pick<SubscriptionRecord, 'status' | 'endsAt'>;

/**
 * Same rule as the API and private.has_active_subscription(): validated and
 * not expired.
 */
export const isSubscriptionActive = (
  subscription: SubscriptionState,
  now = Date.now(),
): boolean => {
  if (subscription.status !== 'validated') return false;
  const endTimestamp = new Date(subscription.endsAt).getTime();
  return Number.isFinite(endTimestamp) && endTimestamp >= now;
};

export const getActiveSubscription = <T extends SubscriptionState>(
  subscriptions: ReadonlyArray<T>,
  now = Date.now(),
): T | undefined =>
  subscriptions.find((subscription) => isSubscriptionActive(subscription, now));

/** Requests still waiting for an admin, oldest first. */
export const getPendingSubscriptions = <
  T extends Pick<SubscriptionRecord, 'status' | 'createdAt' | 'startsAt'>,
>(
  subscriptions: ReadonlyArray<T>,
): T[] =>
  subscriptions
    .filter(({ status }) => status === 'pending')
    // filter() already made a copy: sorting it leaves the input untouched.
    .sort((a, b) =>
      (a.createdAt || a.startsAt).localeCompare(b.createdAt || b.startsAt),
    );
