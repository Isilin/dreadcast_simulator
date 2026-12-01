import { z } from '@hono/zod-openapi';

const PriceCents = z.number().int().min(1);

/** Id of a Dreadcast character: 5 digits. */
export const DreadcastId = z.string().regex(/^[0-9]{5}$/);

/** Shop page of a plan: https only. */
export const PurchaseUrl = z
  .string()
  .max(500)
  .regex(/^https:\/\/\S+$/);

export const SubscriptionPlan = z
  .object({
    code: z.string().min(1),
    label: z.string().min(1),
    duration_ingame_years: z.number().int().min(1).nullable(),
    price_cents: PriceCents,
    sort_order: z.number().int().min(0),
    /** Where the plan is bought; an admin grants it once paid. */
    purchase_url: z.string(),
  })
  .openapi('SubscriptionPlan');

export const Subscription = z
  .object({
    id: z.string(),
    user_id: z.string(),
    plan_code: z.string(),
    plan_name: z.string(),
    price_cents: PriceCents,
    starts_at: z.string(),
    ends_at: z.string(),
    granted_at: z.string(),
    /** Admin who granted it; null for the subscriptions of the old flow. */
    granted_by: z.string().nullable(),
  })
  .openapi('Subscription');

// --- Admin ------------------------------------------------------------------

export const AdminPlan = SubscriptionPlan.extend({
  is_active: z.boolean(),
}).openapi('AdminPlan');

export const AdminSubscription = Subscription.extend({
  player_name: z.string(),
}).openapi('AdminSubscription');

export const Player = z
  .object({
    dreadcast_id: z.string(),
    name: z.string(),
    role: z.enum(['admin', 'user']),
    created_at: z.string(),
    last_seen_at: z.string().nullable(),
  })
  .openapi('Player');

export const GrantSubscriptionPayload = z.object({
  dreadcastId: DreadcastId,
  /** Required for a player who never signed in (no player yet). */
  name: z.string().trim().min(1).max(80).optional(),
  planCode: z.string().min(1),
  /**
   * Start of the subscription: when the current one ends by default, or
   * now when none runs.
   */
  startsAt: z.iso.datetime({ offset: true }).optional(),
});

export const SubscriptionParams = z.object({
  id: z.uuid().openapi({ param: { name: 'id', in: 'path' } }),
});

export const PlanParams = z.object({
  code: z
    .string()
    .min(1)
    .openapi({ param: { name: 'code', in: 'path' } }),
});

export const PurchaseUrlPayload = z.object({ purchaseUrl: PurchaseUrl });

export const RevokedSubscription = z
  .object({ id: z.string() })
  .openapi('RevokedSubscription');

export type SubscriptionPlan = z.infer<typeof SubscriptionPlan>;
export type Subscription = z.infer<typeof Subscription>;
export type AdminPlan = z.infer<typeof AdminPlan>;
export type AdminSubscription = z.infer<typeof AdminSubscription>;
export type Player = z.infer<typeof Player>;
