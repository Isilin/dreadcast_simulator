import { createRoute, z } from '@hono/zod-openapi';

import { requireAdmin, type Auth, type User } from '../../platform/auth.js';
import { noStore } from '../../platform/cache.js';
import { isDbError } from '../../platform/db-error.js';
import {
  badRequest,
  conflict,
  errorResponses,
  notFound,
} from '../../platform/http-errors.js';
import { invalidRequestAs } from '../../platform/request-validation.js';
import {
  featureRouter,
  jsonBody,
  jsonContent,
  middlewares,
} from '../../platform/router.js';
import type {
  SubscriptionAdminRepo,
  SubscriptionPlansRepo,
  SubscriptionRepo,
} from './subscription.repo.js';
import {
  buildSubscriptionDateRange,
  defaultSubscriptionStart,
} from './subscription.rules.js';
import {
  AdminPlan,
  AdminSubscription,
  GrantSubscriptionPayload,
  PlanParams,
  Player,
  PurchaseUrlPayload,
  RevokedSubscription,
  Subscription,
  SubscriptionParams,
  SubscriptionPlan,
} from './subscription.schema.js';

export interface SubscriptionDeps {
  readonly subscriptions: (user: User) => SubscriptionRepo;
  readonly subscriptionPlans: SubscriptionPlansRepo;
  readonly subscriptionAdmin: (admin: User) => SubscriptionAdminRepo;
}

/**
 * Players buy a plan on the shop (purchase_url), then an admin grants the
 * subscription from the simulator.
 */
export const subscriptionRoutes = (
  { subscriptions, subscriptionPlans, subscriptionAdmin }: SubscriptionDeps,
  { requireUser }: Auth,
) => {
  const plansRoute = createRoute({
    method: 'get',
    path: '/subscription-plans',
    tags: ['subscriptions'],
    // Public: a visitor sees the prices before signing in.
    middleware: middlewares(noStore),
    responses: {
      200: jsonContent(z.array(SubscriptionPlan), 'Active plans'),
      ...errorResponses(500),
    },
  });

  const listMineRoute = createRoute({
    method: 'get',
    path: '/subscriptions',
    tags: ['subscriptions'],
    middleware: middlewares(noStore, requireUser),
    responses: {
      200: jsonContent(z.array(Subscription), 'Most recent first'),
      ...errorResponses(401, 500),
    },
  });

  const adminPlayersRoute = createRoute({
    method: 'get',
    path: '/admin/players',
    tags: ['admin'],
    middleware: middlewares(noStore, requireUser, requireAdmin),
    responses: {
      200: jsonContent(z.array(Player), 'Players, by name'),
      ...errorResponses(401, 403, 500),
    },
  });

  const adminSubscriptionsRoute = createRoute({
    method: 'get',
    path: '/admin/subscriptions',
    tags: ['admin'],
    middleware: middlewares(noStore, requireUser, requireAdmin),
    responses: {
      200: jsonContent(
        z.array(AdminSubscription),
        'Every subscription, most recent start first',
      ),
      ...errorResponses(401, 403, 500),
    },
  });

  const adminPlansRoute = createRoute({
    method: 'get',
    path: '/admin/subscription-plans',
    tags: ['admin'],
    middleware: middlewares(noStore, requireUser, requireAdmin),
    responses: {
      200: jsonContent(z.array(AdminPlan), 'Every plan'),
      ...errorResponses(401, 403, 500),
    },
  });

  const grantRoute = createRoute({
    method: 'post',
    path: '/admin/subscriptions',
    tags: ['admin'],
    description:
      'Grants a subscription once paid. Creates the player when they never signed in (name required then).',
    middleware: middlewares(
      noStore,
      requireUser,
      requireAdmin,
      invalidRequestAs(() => badRequest('Abonnement invalide.')),
    ),
    request: { body: jsonBody(GrantSubscriptionPayload) },
    responses: {
      201: jsonContent(AdminSubscription, 'Granted subscription'),
      ...errorResponses(400, 401, 403, 409, 500),
    },
  });

  const revokeRoute = createRoute({
    method: 'delete',
    path: '/admin/subscriptions/{id}',
    tags: ['admin'],
    middleware: middlewares(
      noStore,
      requireUser,
      requireAdmin,
      invalidRequestAs(() => badRequest('Abonnement invalide.')),
    ),
    request: { params: SubscriptionParams },
    responses: {
      200: jsonContent(RevokedSubscription, 'Revoked'),
      ...errorResponses(400, 401, 403, 404, 500),
    },
  });

  const purchaseUrlRoute = createRoute({
    method: 'put',
    path: '/admin/subscription-plans/{code}/purchase-url',
    tags: ['admin'],
    middleware: middlewares(
      noStore,
      requireUser,
      requireAdmin,
      invalidRequestAs(() =>
        badRequest('Lien invalide : une adresse https:// est attendue.'),
      ),
    ),
    request: { params: PlanParams, body: jsonBody(PurchaseUrlPayload) },
    responses: {
      200: jsonContent(AdminPlan, 'Plan with its new shop link'),
      ...errorResponses(400, 401, 403, 404, 500),
    },
  });

  return featureRouter()
    .openapi(plansRoute, async (c) =>
      c.json([...(await subscriptionPlans.activePlans())], 200),
    )
    .openapi(listMineRoute, async (c) =>
      c.json([...(await subscriptions(c.var.user).listMine())], 200),
    )
    .openapi(adminPlayersRoute, async (c) =>
      c.json([...(await subscriptionAdmin(c.var.user).players())], 200),
    )
    .openapi(adminSubscriptionsRoute, async (c) =>
      c.json([...(await subscriptionAdmin(c.var.user).subscriptions())], 200),
    )
    .openapi(adminPlansRoute, async (c) =>
      c.json([...(await subscriptionAdmin(c.var.user).plans())], 200),
    )
    .openapi(grantRoute, async (c) => {
      const { dreadcastId, name, planCode, startsAt } = c.req.valid('json');
      const admin = subscriptionAdmin(c.var.user);

      const plan = (await admin.plans()).find(
        (candidate) => candidate.code === planCode && candidate.is_active,
      );
      if (!plan) {
        throw badRequest('Formule introuvable.');
      }

      if (!(await admin.player(dreadcastId))) {
        if (!name) {
          throw badRequest(
            'Ce joueur ne s’est jamais connecté : indiquez le nom de son personnage.',
          );
        }
        try {
          await admin.createPlayer(dreadcastId, name);
        } catch (error) {
          // Signed in meanwhile: the player exists now.
          if (!(isDbError(error) && error.code === '23505')) {
            throw error;
          }
        }
      }

      const start = startsAt
        ? new Date(startsAt)
        : defaultSubscriptionStart(await admin.endsOf(dreadcastId), new Date());
      if (!start) {
        throw conflict('Ce joueur a déjà un abonnement illimité.');
      }

      const granted = await admin.grant(
        dreadcastId,
        plan,
        buildSubscriptionDateRange(plan.duration_ingame_years, start),
      );
      return c.json(granted, 201);
    })
    .openapi(revokeRoute, async (c) => {
      const { id } = c.req.valid('param');
      if (!(await subscriptionAdmin(c.var.user).revoke(id))) {
        throw notFound('Abonnement introuvable.');
      }
      return c.json({ id }, 200);
    })
    .openapi(purchaseUrlRoute, async (c) => {
      const { code } = c.req.valid('param');
      const plan = await subscriptionAdmin(c.var.user).setPurchaseUrl(
        code,
        c.req.valid('json').purchaseUrl,
      );
      if (!plan) {
        throw notFound('Formule introuvable.');
      }
      return c.json(plan, 200);
    });
};
