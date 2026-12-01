import { createRoute } from '@hono/zod-openapi';

import type { Auth } from '../../platform/auth.js';
import { noStore } from '../../platform/cache.js';
import { errorResponses } from '../../platform/http-errors.js';
import {
  featureRouter,
  jsonContent,
  middlewares,
} from '../../platform/router.js';
import { SessionResponse } from './auth.schema.js';

/**
 * The player of the session cookie. Signing in and out goes through
 * dc-auth's routes (/api/auth/login, /callback, /logout), see
 * platform/dc-auth.ts.
 */
export const authRoutes = ({ requireUser }: Auth) => {
  const meRoute = createRoute({
    method: 'get',
    path: '/auth/me',
    tags: ['auth'],
    description: 'Player of the session cookie.',
    middleware: middlewares(noStore, requireUser),
    responses: {
      200: jsonContent(SessionResponse, 'Signed-in player'),
      ...errorResponses(401, 500),
    },
  });

  return featureRouter().openapi(meRoute, (c) => {
    const { dreadcastId, name, role } = c.var.user;
    return c.json({ user: { dreadcast_id: dreadcastId, name, role } }, 200);
  });
};
