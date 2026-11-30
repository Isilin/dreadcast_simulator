import type { AuthService } from './feature/auth/auth.service.js';
import type { CatalogRepo } from './feature/catalog/catalog.repo.js';
import type { CommunityDeps } from './feature/community/community.routes.js';
import type { SubscriptionPlansRepo } from './feature/subscription/subscription.repo.js';

/**
 * Services behind the routes: real ones in production (live.ts), fakes in
 * tests. User-scoped repositories are built per request from the caller.
 */
export interface Deps extends CommunityDeps {
  readonly auth: AuthService;
  readonly catalog: CatalogRepo;
  /** Read as a guest: the plans and their prices are public. */
  readonly subscriptionPlans: SubscriptionPlansRepo;
  /** Throws when the database is unreachable. */
  readonly checkDatabase: () => Promise<void>;
}
