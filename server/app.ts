import { OpenAPIHono } from '@hono/zod-openapi';
import { HTTPException } from 'hono/http-exception';

import { registerDocs } from './api.docs.js';
import type { Deps } from './deps.js';
import { authRoutes } from './feature/auth/auth.routes.js';
import { buildRoutes } from './feature/build/build.routes.js';
import { catalogAdminRoutes } from './feature/catalog-admin/catalog-admin.routes.js';
import { catalogRoutes } from './feature/catalog/catalog.routes.js';
import { communityRoutes } from './feature/community/community.routes.js';
import { subscriptionRoutes } from './feature/subscription/subscription.routes.js';
import { isDbError } from './platform/db-error.js';
import { healthRoutes } from './platform/health.js';
import { isHttpError } from './platform/http-errors.js';
import { unreadableBodyError } from './platform/request-validation.js';
import { testAccountRoutes } from './platform/test-accounts.js';

/**
 * HTTP API under /api, over the given services (real ones in production,
 * fakes in tests). Same contract as the former Effect HttpApi: URLs, JSON
 * bodies, statuses and `{ error, code? }` errors.
 */
export const createApp = (deps: Deps) => {
  const { auth } = deps;

  const api = new OpenAPIHono()
    .route('/', catalogRoutes(deps.catalog))
    .route('/', authRoutes(auth))
    .route('/', buildRoutes(deps, auth))
    .route('/', subscriptionRoutes(deps, auth))
    .route('/', catalogAdminRoutes(deps, auth))
    .route('/', communityRoutes(deps, auth))
    .route('/', healthRoutes(deps.checkDatabase));

  // The account switcher's routes go first: they take over the sign-out of
  // a test session (platform/test-accounts.ts).
  const base = new OpenAPIHono();
  if (deps.testAccounts) {
    base.route('/', testAccountRoutes(deps.testAccounts));
  }
  // dc-auth's routes carry their full path (/api/auth/login...).
  const app = base.route('/', auth.routes).route('/api', api);
  registerDocs(app);

  app.onError((error, c) => {
    if (isHttpError(error)) {
      return c.json(error.body, error.status);
    }
    // Unexpected database failure: 500 with the raw message, as before.
    if (isDbError(error)) {
      return c.json({ error: error.message }, 500);
    }
    // Malformed JSON or unsupported media type, rejected before validation.
    if (error instanceof HTTPException && error.status < 500) {
      const invalid = unreadableBodyError(c);
      return c.json(invalid.body, invalid.status);
    }
    // oxlint-disable-next-line no-console -- server log of unexpected errors
    console.error(error);
    return c.json({ error: 'Erreur interne.' }, 500);
  });

  return app;
};

/** Type of the API, for the typed client of the front (hono/client). */
export type AppType = ReturnType<typeof createApp>;
