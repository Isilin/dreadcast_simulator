import { serve } from '@hono/node-server';
import { pgSessionStore } from '@isilin/dc-auth-client/pg';
import { sql } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import { deleteCookie, setCookie } from 'hono/cookie';
import { createHash, randomBytes, randomInt } from 'node:crypto';

import { createApp } from './app.js';
import { withAnon } from './db/client.js';
import {
  createPlan,
  createPlayer,
  makeTestDb,
  subscribe,
} from './db/testing/test-db.js';
import type { Deps } from './deps.js';
import { makeBuildRepo } from './feature/build/build.repo.postgres.js';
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

/**
 * API on an in-memory Postgres (PGlite), migrated and seeded at startup: no
 * database to install, everything is lost when it stops. For local checks
 * (`pnpm dev:api:local`) and the end-to-end tests, never for real data.
 *
 * dc-auth is never reached: signing in (`/api/auth/login`) opens a session
 * for the local admin player at once, signing out closes it. Routes of this
 * server only, never in the deployed API:
 * - `POST /__local/accounts` creates a fresh player with a session
 *   (`?subscriber=1` for a running subscription), for tests that must not
 *   share builds.
 */
const PORT = Number(process.env.PORT ?? 3001);
const LOCAL_PLAYER = { dreadcastId: '00001', name: 'Joueur local' };
const SESSION_COOKIE = 'dc_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const testDb = await makeTestDb();
const { db, admin } = testDb;
await createPlan(testDb);
await createPlayer(testDb, LOCAL_PLAYER.dreadcastId, {
  name: LOCAL_PLAYER.name,
  role: 'admin',
});

const sessions = pgSessionStore(admin, { table: 'private.session' });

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
    players: makePlayerRepo(db),
  }),
  catalog: makeCatalogRepo(db),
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

/** A session as dc-auth's client opens one; returns its cookie token. */
const openSession = async (dreadcastId: string) => {
  const token = randomBytes(32).toString('base64url');
  await sessions.create(createHash('sha256').update(token).digest('hex'), {
    userId: dreadcastId,
    subject: `local-${dreadcastId}`,
    idToken: null,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });
  return token;
};

/** A path of the app, never another origin. */
const localPath = (value: string | undefined) =>
  value?.startsWith('/') && !value.startsWith('//') ? value : '/';

const app = new Hono();

app.get('/api/auth/login', async (c: Context) => {
  setCookie(
    c,
    SESSION_COOKIE,
    await openSession(LOCAL_PLAYER.dreadcastId),
    cookieOptions,
  );
  return c.redirect(localPath(c.req.query('return')), 303);
});

app.post('/api/auth/logout', (c) => {
  deleteCookie(c, SESSION_COOKIE, cookieOptions);
  return c.json({ endSessionUrl: '/' }, 200);
});

const takenIds = new Set([LOCAL_PLAYER.dreadcastId]);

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
  return c.json(
    { dreadcastId, name, token: await openSession(dreadcastId) },
    201,
  );
});

app.route('/', createApp(deps));

serve({ fetch: app.fetch, port: PORT }, ({ port }) => {
  // oxlint-disable-next-line no-console -- local server log
  console.log(`Local API (PGlite) listening on port ${port}`);
});
