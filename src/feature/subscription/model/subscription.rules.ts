import type {
  SubscriptionPlan,
  SubscriptionRecord,
} from './subscription.types';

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

/** What a year in game costs on a plan; null for the lifetime plan. */
export const pricePerYear = (
  plan: Pick<SubscriptionPlan, 'priceCents' | 'durationIngameYears'>,
): number | null =>
  plan.durationIngameYears && plan.durationIngameYears > 0
    ? Math.round(plan.priceCents / plan.durationIngameYears)
    : null;

/**
 * The plan whose year costs least, among those with a duration: a fact the
 * cards can state, rather than a pick. null under two such plans.
 */
export const findBestYearlyPlan = (
  plans: readonly Pick<
    SubscriptionPlan,
    'code' | 'priceCents' | 'durationIngameYears'
  >[],
): string | null => {
  const priced = plans
    .map((plan) => ({ code: plan.code, perYear: pricePerYear(plan) }))
    .filter(
      (entry): entry is { code: string; perYear: number } =>
        entry.perYear !== null,
    );
  if (priced.length < 2) return null;
  return priced.reduce((best, entry) =>
    entry.perYear < best.perYear ? entry : best,
  ).code;
};
