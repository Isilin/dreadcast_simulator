export const INFINITE_SUBSCRIPTION_END_ISO = '9999-12-31T23:59:59.999Z';

export interface SubscriptionDateRange {
  startsAt: string;
  endsAt: string;
}

/**
 * One in-game year lasts one real month. A plan without duration never ends.
 */
export const buildSubscriptionDateRange = (
  durationIngameYears: number | null,
  start: Date,
): SubscriptionDateRange => {
  const startsAt = start.toISOString();

  if (durationIngameYears === null) {
    return {
      startsAt,
      endsAt: INFINITE_SUBSCRIPTION_END_ISO,
    };
  }

  const endsAtDate = new Date(start);
  endsAtDate.setUTCMonth(endsAtDate.getUTCMonth() + durationIngameYears);

  return {
    startsAt,
    endsAt: endsAtDate.toISOString(),
  };
};

/**
 * Start of a new subscription by default: when the player's last one ends
 * (a renewal), now when none runs. null when one never ends: nothing to add.
 */
export const defaultSubscriptionStart = (
  endsAt: ReadonlyArray<string>,
  now: Date,
): Date | null => {
  const last = Math.max(now.getTime(), ...endsAt.map((end) => Date.parse(end)));
  if (last >= Date.parse(INFINITE_SUBSCRIPTION_END_ISO)) {
    return null;
  }
  return new Date(last);
};
