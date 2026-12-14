import { pgSessionStore } from '@isilin/dc-auth-client/pg';
import { sql } from 'drizzle-orm';

import { withAnon } from './db/client.js';
import { makeNodeDb } from './db/pool.js';
import type { Deps } from './deps.js';
import { makeBuildRepo } from './feature/build/build.repo.postgres.js';
import { makeCatalogAdminRepo } from './feature/catalog-admin/catalog-admin.repo.postgres.js';
import { makeCatalogRepo } from './feature/catalog/catalog.repo.postgres.js';
import {
  makeCommunityPublicRepo,
  makeCommunityRepo,
  makeReviewRepo,
} from './feature/community/community.repo.postgres.js';
import { makePlayerRepo } from './feature/player/player.repo.postgres.js';
import {
  makeSubscriptionAdminRepo,
  makeSubscriptionPlansRepo,
  makeSubscriptionRepo,
} from './feature/subscription/subscription.repo.postgres.js';
import { readDatabaseConfig, readDcAuthConfig } from './platform/config.js';
import { makeDcAuth } from './platform/dc-auth.js';
import { testAccountsEnabled } from './platform/test-accounts.js';

/** Production services, configured from the environment. */
export const makeLiveDeps = (
  env: Readonly<Record<string, string | undefined>> = process.env,
): Deps => {
  const { url, poolMax } = readDatabaseConfig(env);
  const { db, pool } = makeNodeDb(url, poolMax);
  // Sessions are read by the server's own role (private.session).
  const sessions = pgSessionStore(pool, { table: 'private.session' });
  const players = makePlayerRepo(db);

  return {
    auth: makeDcAuth({ config: readDcAuthConfig(env), sessions, players }),
    ...(testAccountsEnabled(env) && { testAccounts: { sessions, players } }),
    catalog: makeCatalogRepo(db),
    catalogAdmin: makeCatalogAdminRepo(db),
    communityPublic: makeCommunityPublicRepo(db),
    community: makeCommunityRepo(db),
    reviews: makeReviewRepo(db),
    builds: makeBuildRepo(db),
    subscriptions: makeSubscriptionRepo(db),
    subscriptionPlans: makeSubscriptionPlansRepo(db),
    subscriptionAdmin: makeSubscriptionAdminRepo(db),
    checkDatabase: async () => {
      await withAnon(db, (tx) =>
        tx.execute(sql`select 1 from public.game_version limit 1`),
      );
    },
  };
};
