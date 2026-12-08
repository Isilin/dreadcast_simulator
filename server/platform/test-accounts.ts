import type { SessionStore } from '@isilin/dc-auth-client';
import { Hono, type Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { createHash, randomBytes } from 'node:crypto';

import {
  isTestAccountId,
  TEST_ACCOUNTS,
} from '../db/dev-data/test-accounts.js';
import type { PlayerRepo } from '../feature/player/player.repo.js';

type Env = Readonly<Record<string, string | undefined>>;

/**
 * Test accounts sign in on the Vercel previews only: production (forge) has
 * no VERCEL_ENV and sets APP_ORIGIN, Vercel's production has
 * VERCEL_ENV=production. The local API (local-pglite.ts) turns them on by
 * itself.
 */
export const testAccountsEnabled = (env: Env): boolean =>
  env.VERCEL_ENV === 'preview' && !env.APP_ORIGIN;

export interface TestAccountsDeps {
  /** The store of dc-auth's sessions: a test session is an ordinary one. */
  readonly sessions: SessionStore;
  readonly players: PlayerRepo;
}

/** Same cookie as dc-auth's client opens (@isilin/dc-auth-client). */
const SESSION_COOKIE = 'dc_session';
const COOKIE_OPTIONS = {
  path: '/api',
  httpOnly: true,
  secure: true,
  sameSite: 'Lax',
} as const;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
/** `subject` of a session opened without dc-auth. */
const TEST_SUBJECT_PREFIX = 'test-';

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

/**
 * A session as dc-auth's client stores one, without dc-auth: returns its
 * token (the cookie's value); the store keeps its sha256.
 */
export const createTestSession = async (
  sessions: SessionStore,
  dreadcastId: string,
): Promise<string> => {
  const token = randomBytes(32).toString('base64url');
  await sessions.create(hashToken(token), {
    userId: dreadcastId,
    subject: `${TEST_SUBJECT_PREFIX}${dreadcastId}`,
    idToken: null,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });
  return token;
};

/** Signs the browser in: a new test session, in dc-auth's cookie. */
export const openTestSession = async (
  c: Context,
  sessions: SessionStore,
  dreadcastId: string,
): Promise<void> => {
  setCookie(c, SESSION_COOKIE, await createTestSession(sessions, dreadcastId), {
    ...COOKIE_OPTIONS,
    maxAge: SESSION_TTL_MS / 1000,
  });
};

/**
 * Routes of the account switcher, mounted before dc-auth's:
 * - `GET /api/auth/test-accounts`: the accounts;
 * - `POST /api/auth/test-accounts/{id}/session`: signs in as one of them;
 * - `POST /api/auth/logout` of a test session closes it here: dc-auth never
 *   opened it, and would end its own session for nothing. Any other session
 *   goes on to dc-auth's sign-out.
 */
export const testAccountRoutes = ({ sessions, players }: TestAccountsDeps) =>
  new Hono()
    .get('/api/auth/test-accounts', (c) => {
      c.header('Cache-Control', 'no-store');
      return c.json(
        {
          accounts: TEST_ACCOUNTS.map(
            ({ dreadcastId, name, role, description }) => ({
              dreadcastId,
              name,
              role,
              description,
            }),
          ),
        },
        200,
      );
    })
    .post('/api/auth/test-accounts/:dreadcastId/session', async (c) => {
      const dreadcastId = c.req.param('dreadcastId');
      if (!isTestAccountId(dreadcastId)) {
        return c.json({ error: 'Compte de test inconnu.' }, 404);
      }
      if (!(await players.find(dreadcastId))) {
        return c.json(
          { error: 'Compte de test absent de la base : relancez le build.' },
          404,
        );
      }
      await openTestSession(c, sessions, dreadcastId);
      return c.body(null, 204);
    })
    .post('/api/auth/logout', async (c, next) => {
      const token = getCookie(c, SESSION_COOKIE);
      const tokenHash = token ? hashToken(token) : null;
      const session = tokenHash ? await sessions.find(tokenHash) : null;
      if (!tokenHash || !session?.subject.startsWith(TEST_SUBJECT_PREFIX)) {
        await next();
        return;
      }
      await sessions.delete(tokenHash);
      deleteCookie(c, SESSION_COOKIE, COOKIE_OPTIONS);
      c.header('Cache-Control', 'no-store');
      return c.json({ endSessionUrl: '/' }, 200);
    });
