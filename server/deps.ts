import type { CatalogAdminDeps } from './feature/catalog-admin/catalog-admin.routes.js';
import type { CatalogRepo } from './feature/catalog/catalog.repo.js';
import type { CommunityDeps } from './feature/community/community.routes.js';
import type { SubscriptionDeps } from './feature/subscription/subscription.routes.js';
import type { Auth } from './platform/auth.js';
import type { TestAccountsDeps } from './platform/test-accounts.js';

/**
 * Services behind the routes: real ones in production (live.ts), fakes in
 * tests. User-scoped repositories are built per request from the caller.
 */
export interface Deps
  extends CatalogAdminDeps, CommunityDeps, SubscriptionDeps {
  /** Sign-in through dc-auth: its routes and the session guards. */
  readonly auth: Auth;
  readonly catalog: CatalogRepo;
  /** Throws when the database is unreachable. */
  readonly checkDatabase: () => Promise<void>;
  /** Sign-in as the test accounts: previews and the local API only. */
  readonly testAccounts?: TestAccountsDeps;
}
