import { serve } from '@hono/node-server';
import bcrypt from 'bcryptjs';
import { sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { randomUUID } from 'node:crypto';

import { createApp } from './app.js';
import { withAnon } from './db/client.js';
import {
  createPlan,
  createUser,
  makeTestDb,
  subscribe,
} from './db/testing/test-db.js';
import type { Deps } from './deps.js';
import { makeAuthRepo } from './feature/auth/auth.repo.postgres.js';
import { makeAuthService } from './feature/auth/auth.service.live.js';
import { makeBuildRepo } from './feature/build/build.repo.postgres.js';
import { makeCatalogRepo } from './feature/catalog/catalog.repo.postgres.js';
import {
  makeCommunityPublicRepo,
  makeCommunityRepo,
  makeReviewRepo,
} from './feature/community/community.repo.postgres.js';
import { makeProfileRepo } from './feature/profile/profile.repo.postgres.js';
import {
  makeSubscriptionPlansRepo,
  makeSubscriptionRepo,
} from './feature/subscription/subscription.repo.postgres.js';

/**
 * API on an in-memory Postgres (PGlite), migrated and seeded at startup: no
 * database to install, everything is lost when it stops. For local checks
 * (`pnpm dev:api:local`) and the end-to-end tests, never for real data.
 *
 * - Account: LOCAL_USER_EMAIL / LOCAL_USER_PASSWORD (local test values below).
 * - `POST /__local/accounts` creates a fresh account (`?subscriber=1` for a
 *   running subscription), for tests that must not share builds. This route
 *   only exists on this server, never in the deployed API.
 */
const PORT = Number(process.env.PORT ?? 3001);
const EMAIL = process.env.LOCAL_USER_EMAIL ?? 'joueur@dreadcast.test';
const PASSWORD = process.env.LOCAL_USER_PASSWORD ?? 'local-test-password';

const testDb = await makeTestDb();
const { db } = testDb;
await createPlan(testDb);
await createUser(testDb, EMAIL, {}, await bcrypt.hash(PASSWORD, 4));

const deps: Deps = {
  auth: makeAuthService(makeAuthRepo(db)),
  catalog: makeCatalogRepo(db),
  communityPublic: makeCommunityPublicRepo(db),
  community: makeCommunityRepo(db),
  reviews: makeReviewRepo(db),
  builds: makeBuildRepo(db),
  subscriptions: makeSubscriptionRepo(db),
  subscriptionPlans: makeSubscriptionPlansRepo(db),
  profiles: makeProfileRepo(db),
  checkDatabase: async () => {
    await withAnon(db, (tx) =>
      tx.execute(sql`select 1 from public.game_version limit 1`),
    );
  },
};

const app = new Hono();

app.post('/__local/accounts', async (c) => {
  const email = `joueur-${randomUUID()}@dreadcast.test`;
  const password = randomUUID();
  const userId = await createUser(
    testDb,
    email,
    {},
    await bcrypt.hash(password, 4),
  );
  if (c.req.query('subscriber') === '1') {
    await subscribe(testDb, userId);
  }
  return c.json({ email, password }, 201);
});

app.route('/', createApp(deps));

serve({ fetch: app.fetch, port: PORT }, ({ port }) => {
  // oxlint-disable-next-line no-console -- local server log
  console.log(`Local API (PGlite) listening on port ${port}`);
});
