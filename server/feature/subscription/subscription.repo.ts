import type { SubscriptionDateRange } from './subscription.rules.js';
import type {
  AdminPlan,
  AdminSubscription,
  Player,
  Subscription,
  SubscriptionPlan,
} from './subscription.schema.js';

/** Plans anyone can read, signed in or not: the prices are public. */
export interface SubscriptionPlansRepo {
  readonly activePlans: () => Promise<ReadonlyArray<SubscriptionPlan>>;
}

/** Subscriptions of one player (granted by admins, read only). */
export interface SubscriptionRepo {
  /** Most recent first. */
  readonly listMine: () => Promise<ReadonlyArray<Subscription>>;
  /** Same rule as private.has_active_subscription(): started, not over. */
  readonly hasActive: () => Promise<boolean>;
}

/** What an admin manages: the subscriptions of players and the shop links. */
export interface SubscriptionAdminRepo {
  /** By name. */
  readonly players: () => Promise<ReadonlyArray<Player>>;
  /** Every subscription, most recent start first. */
  readonly subscriptions: () => Promise<ReadonlyArray<AdminSubscription>>;
  /** Every plan, inactive ones included. */
  readonly plans: () => Promise<ReadonlyArray<AdminPlan>>;
  /** null when no player has this id. */
  readonly player: (dreadcastId: string) => Promise<Player | null>;
  /** A player who never signed in (their name follows dc-auth later). */
  readonly createPlayer: (dreadcastId: string, name: string) => Promise<Player>;
  /** End dates of the subscriptions of a player. */
  readonly endsOf: (dreadcastId: string) => Promise<ReadonlyArray<string>>;
  readonly grant: (
    dreadcastId: string,
    plan: AdminPlan,
    range: SubscriptionDateRange,
  ) => Promise<AdminSubscription>;
  /** false when no subscription has this id. */
  readonly revoke: (id: string) => Promise<boolean>;
  /** null when no plan has this code. */
  readonly setPurchaseUrl: (
    code: string,
    purchaseUrl: string,
  ) => Promise<AdminPlan | null>;
}
