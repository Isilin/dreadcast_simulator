import type { Hono, MiddlewareHandler } from 'hono';
import { createMiddleware } from 'hono/factory';

import { forbidden } from './http-errors.js';

export type Role = 'admin' | 'user';

/**
 * Signed-in player: a Dreadcast character, signed in through dc-auth. Its
 * queries run under its identity (row level security, see
 * server/db/client.ts).
 */
export interface User {
  /** Id of the character (5 digits): dc-auth's login, the player's key. */
  readonly dreadcastId: string;
  /** Name of the character, as dc-auth gave it at the last sign-in. */
  readonly name: string;
  /** Role in the simulator ('admin' grants subscriptions). */
  readonly role: Role;
}

export interface UserVariables {
  user: User;
}

export interface MaybeUserVariables {
  /** null for guests (no session cookie, or a dead one). */
  maybeUser: User | null;
}

/**
 * Sign-in through dc-auth (platform/dc-auth.ts in production): its routes
 * (/api/auth/login, /callback, /logout, /backchannel-logout), mounted at
 * the root of the app, and the session guards.
 *
 * Cookies are SameSite=Lax and every write takes a JSON body or a DELETE:
 * a cross-site form cannot send the cookie, and a cross-site fetch needs a
 * CORS preflight this API never grants. No CSRF token needed.
 */
export interface Auth {
  readonly routes: Hono;
  /** Requires a live session (401 otherwise). */
  readonly requireUser: MiddlewareHandler<{ Variables: UserVariables }>;
  /** Guests allowed: `maybeUser` is null without a live session. */
  readonly optionalUser: MiddlewareHandler<{ Variables: MaybeUserVariables }>;
}

/** After requireUser: admins only (403 otherwise). */
export const requireAdmin = createMiddleware<{ Variables: UserVariables }>(
  async (c, next) => {
    if (c.var.user.role !== 'admin') {
      throw forbidden('Réservé aux administrateurs.');
    }
    await next();
  },
);
