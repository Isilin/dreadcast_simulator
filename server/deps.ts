import type { CatalogRepo } from './feature/catalog/catalog.repo.js';
import type { CommunityDeps } from './feature/community/community.routes.js';
import type { SubscriptionDeps } from './feature/subscription/subscription.routes.js';
import type { Auth } from './platform/auth.js';

/**
 * Services behind the routes: real ones in production (live.ts), fakes in
 * tests. User-scoped repositories are built per request from the caller.
 */
export interface Deps extends CommunityDeps, SubscriptionDeps {
  /** Sign-in through dc-auth: its routes and the session guards. */
  readonly auth: Auth;
  readonly catalog: CatalogRepo;
  /** Throws when the database is unreachable. */
  readonly checkDatabase: () => Promise<void>;
}
