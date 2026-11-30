import type { SubscriptionDateRange } from './subscription.rules.js';
import type { Subscription, SubscriptionPlan } from './subscription.schema.js';

/** Plans anyone can read, signed in or not: the prices are public. */
export interface SubscriptionPlansRepo {
  readonly activePlans: () => Promise<ReadonlyArray<SubscriptionPlan>>;
}

/** Subscriptions of one user. */
export interface SubscriptionRepo {
  readonly activePlans: () => Promise<ReadonlyArray<SubscriptionPlan>>;
  /** Fails with NO_ROWS when no active plan has this code. */
  readonly activePlan: (code: string) => Promise<SubscriptionPlan>;
  /** Most recent first. */
  readonly listMine: () => Promise<ReadonlyArray<Subscription>>;
  /**
   * Same rule as private.has_active_subscription(): validated and not
   * expired.
   */
  readonly hasActive: () => Promise<boolean>;
  /** Creates a pending subscription, validated later by an admin. */
  readonly create: (
    plan: SubscriptionPlan,
    range: SubscriptionDateRange,
  ) => Promise<Subscription>;
  /**
   * Withdraws one of the user's pending requests; false when there is none
   * with this id (unknown, someone else's, or already validated).
   */
  readonly cancelPending: (id: string) => Promise<boolean>;
}
