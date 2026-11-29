import { createRoute, z } from '@hono/zod-openapi';

import type { AuthMiddlewares, User } from '../../platform/auth.js';
import { noStore } from '../../platform/cache.js';
import {
  badRequest,
  errorResponses,
  forbidden,
  notFound,
} from '../../platform/http-errors.js';
import type { Json } from '../../platform/json.js';
import { invalidRequestAs } from '../../platform/request-validation.js';
import {
  featureRouter,
  jsonBody,
  jsonContent,
  middlewares,
} from '../../platform/router.js';
import type { SubscriptionRepo } from '../subscription/subscription.repo.js';
import type { BuildRepo } from './build.repo.js';
import {
  FREE_BUILD_LIMIT,
  findBySlot,
  resolveSlotTarget,
  toBuildDto,
} from './build.rules.js';
import { Build, SlotQuery, UpsertBuildPayload } from './build.schema.js';

export interface BuildDeps {
  readonly builds: (user: User) => BuildRepo;
  readonly subscriptions: (user: User) => SubscriptionRepo;
}

/** Saved builds of the signed-in user, addressed by 1-based slot. */
export const buildRoutes = (
  { builds, subscriptions }: BuildDeps,
  { requireUser }: AuthMiddlewares,
) => {
  const listRoute = createRoute({
    method: 'get',
    path: '/builds',
    tags: ['builds'],
    middleware: middlewares(noStore, requireUser),
    responses: {
      200: jsonContent(z.array(Build), 'Builds in slot order'),
      ...errorResponses(401, 500),
    },
  });

  const upsertRoute = createRoute({
    method: 'put',
    path: '/builds',
    tags: ['builds'],
    middleware: middlewares(
      noStore,
      requireUser,
      invalidRequestAs(() => badRequest('Payload build invalide.')),
    ),
    description:
      'Updates the build of the slot, or creates one in the next free slot. ' +
      'Free accounts keep at most 5 builds.',
    request: { body: jsonBody(UpsertBuildPayload) },
    responses: {
      200: jsonContent(Build, 'Saved build'),
      ...errorResponses(400, 401, 403, 500),
    },
  });

  const removeRoute = createRoute({
    method: 'delete',
    path: '/builds',
    tags: ['builds'],
    description: 'The next slots move up.',
    middleware: middlewares(
      noStore,
      requireUser,
      invalidRequestAs(() => badRequest('Slot de build invalide.')),
    ),
    request: { query: SlotQuery },
    responses: {
      204: { description: 'Deleted' },
      ...errorResponses(400, 401, 403, 404, 500),
    },
  });

  return featureRouter()
    .openapi(listRoute, async (c) => {
      const rows = await builds(c.var.user).listOrdered();
      return c.json(
        rows.map((row, index) => toBuildDto(row, index + 1)),
        200,
      );
    })
    .openapi(upsertRoute, async (c) => {
      const { user } = c.var;
      const payload = c.req.valid('json');
      const savedAt = new Date().toISOString();
      const snapshot = payload.snapshot as Json;

      const row = await builds(user).locked(async (repo) => {
        const rows = await repo.listOrdered();
        const target = resolveSlotTarget(rows, payload.slot);

        if (target.kind === 'update') {
          return repo.update(target.row.id, snapshot, savedAt);
        }
        if (target.kind === 'gap') {
          throw badRequest('Slot de build invalide.');
        }
        if (
          rows.length >= FREE_BUILD_LIMIT &&
          !(await subscriptions(user).hasActive())
        ) {
          throw forbidden(
            'Limite de builds atteinte : abonnez-vous pour en créer davantage.',
          );
        }
        return repo.insert(snapshot, savedAt);
      });

      return c.json(toBuildDto(row, payload.slot), 200);
    })
    .openapi(removeRoute, async (c) => {
      const { slot } = c.req.valid('query');

      await builds(c.var.user).locked(async (repo) => {
        const target = findBySlot(await repo.listOrdered(), slot);
        if (!target) {
          throw notFound('Build introuvable.');
        }

        // Row level security skips the row silently when deletion is refused.
        if ((await repo.remove(target.id)).length === 0) {
          throw forbidden('Suppression du build refusée.');
        }
      });
      return c.body(null, 204);
    });
};
