import { serve } from '@hono/node-server';
import { pgSessionStore } from '@isilin/dc-auth-client/pg';
import { sql } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import { deleteCookie } from 'hono/cookie';
import { randomBytes, randomInt } from 'node:crypto';

import { createApp } from './app.js';
import { withAnon } from './db/client.js';
import { seedDevData } from './db/dev-data/index.js';
import { TEST_ADMIN_ID } from './db/dev-data/test-accounts.js';
import {
  createPlan,
  createPlayer,
  makeTestDb,
  subscribe,
} from './db/testing/test-db.js';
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
import { makeDcAuth } from './platform/dc-auth.js';
import {
  createTestSession,
  openTestSession,
} from './platform/test-accounts.js';

/**
 * API on an in-memory Postgres (PGlite), migrated and seeded at startup: no
 * database to install, everything is lost when it stops. For local checks
 * (`pnpm dev:api:local`) and the end-to-end tests, never for real data.
 *
 * dc-auth is never reached: signing in (`/api/auth/login`) opens a session
 * for the test admin (00001) at once, signing out closes it. The test
 * accounts and the demo data (db/dev-data/) are seeded, and the account
 * switcher signs in as any test account, as on the previews. Routes of
 * this server only, never in the deployed API:
 * - `POST /__local/accounts` creates a fresh player with a session
 *   (`?subscriber=1` for a running subscription), for tests that must not
 *   share builds.
 */
const PORT = Number(process.env.PORT ?? 3001);
const SESSION_COOKIE = 'dc_session';

const testDb = await makeTestDb();
const { db, admin } = testDb;
await createPlan(testDb);
await seedDevData({
  query: (text, params) => admin.query(text, params as Array<unknown>),
  exec: (text) => admin.exec(text),
});

const sessions = pgSessionStore(admin, { table: 'private.session' });
const players = makePlayerRepo(db);

const deps: Deps = {
  auth: makeDcAuth({
    config: {
      issuer: 'http://dc-auth.invalid/api/auth',
      clientId: 'local',
      clientSecret: 'local',
      secret: randomBytes(32).toString('hex'),
      origin: undefined,
    },
    sessions,
    players,
  }),
  testAccounts: { sessions, players },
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

const cookieOptions = {
  path: '/api',
  httpOnly: true,
  secure: true,
  sameSite: 'Lax',
} as const;

/** A path of the app, never another origin. */
const localPath = (value: string | undefined) =>
  value?.startsWith('/') && !value.startsWith('//') ? value : '/';

const app = new Hono();

app.get('/api/auth/login', async (c: Context) => {
  await openTestSession(c, sessions, TEST_ADMIN_ID);
  return c.redirect(localPath(c.req.query('return')), 303);
});

app.post('/api/auth/logout', (c) => {
  deleteCookie(c, SESSION_COOKIE, cookieOptions);
  return c.json({ endSessionUrl: '/' }, 200);
});

// Five digits from 10000: never one of the test accounts (0000x).
const takenIds = new Set<string>();

app.post('/__local/accounts', async (c) => {
  let dreadcastId: string;
  do {
    dreadcastId = String(randomInt(10_000, 100_000));
  } while (takenIds.has(dreadcastId));
  takenIds.add(dreadcastId);

  const name = `Joueur ${dreadcastId}`;
  await createPlayer(testDb, dreadcastId, { name });
  if (c.req.query('subscriber') === '1') {
    await subscribe(testDb, dreadcastId);
  }
  // The token only: the caller decides which browser signs in.
  const token = await createTestSession(sessions, dreadcastId);
  return c.json({ dreadcastId, name, token }, 201);
});

app.route('/', createApp(deps));

serve({ fetch: app.fetch, port: PORT }, ({ port }) => {
  // oxlint-disable-next-line no-console -- local server log
  console.log(`Local API (PGlite) listening on port ${port}`);
});
