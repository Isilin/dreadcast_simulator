import { and, asc, desc, eq, gte, lte } from 'drizzle-orm';

import { withAnon, withUser, type Db, type Tx } from '../../db/client.js';
import { decodeRows, firstOrNull, single } from '../../db/rows.js';
import { player, subscription, subscription_plan } from '../../db/schema.js';
import type { User } from '../../platform/auth.js';
import type {
  SubscriptionAdminRepo,
  SubscriptionPlansRepo,
  SubscriptionRepo,
} from './subscription.repo.js';
import { Player } from './subscription.schema.js';

const SUBSCRIPTION_COLUMNS = {
  id: subscription.id,
  user_id: subscription.user_id,
  plan_code: subscription.plan_code,
  plan_name: subscription.plan_name,
  price_cents: subscription.price_cents,
  starts_at: subscription.starts_at,
  ends_at: subscription.ends_at,
  granted_at: subscription.granted_at,
  granted_by: subscription.granted_by,
};

const ADMIN_SUBSCRIPTION_COLUMNS = {
  ...SUBSCRIPTION_COLUMNS,
  player_name: player.name,
};

const PLAN_COLUMNS = {
  code: subscription_plan.code,
  label: subscription_plan.label,
  duration_ingame_years: subscription_plan.duration_ingame_years,
  price_cents: subscription_plan.price_cents,
  sort_order: subscription_plan.sort_order,
  purchase_url: subscription_plan.purchase_url,
};

const ADMIN_PLAN_COLUMNS = {
  ...PLAN_COLUMNS,
  is_active: subscription_plan.is_active,
};

const PLAYER_COLUMNS = {
  dreadcast_id: player.dreadcast_id,
  name: player.name,
  role: player.role,
  created_at: player.created_at,
  last_seen_at: player.last_seen_at,
};

// The role is plain text in the database: validate it against the contract.
const decodePlayers = decodeRows(Player.array());
const decodePlayer = decodeRows(Player);

/** Active plans, read as a guest (row policy for anon: active plans only). */
export const makeSubscriptionPlansRepo = (db: Db): SubscriptionPlansRepo => ({
  activePlans: () =>
    withAnon(db, (tx) =>
      tx
        .select(PLAN_COLUMNS)
        .from(subscription_plan)
        .where(eq(subscription_plan.is_active, true))
        .orderBy(asc(subscription_plan.sort_order)),
    ),
});

export const makeSubscriptionRepo =
  (db: Db) =>
  (user: User): SubscriptionRepo => {
    const mine = eq(subscription.user_id, user.dreadcastId);
    return {
      listMine: () =>
        withUser(db, user, (tx) =>
          tx
            .select(SUBSCRIPTION_COLUMNS)
            .from(subscription)
            .where(mine)
            .orderBy(desc(subscription.starts_at)),
        ),
      hasActive: () =>
        withUser(db, user, async (tx) => {
          const now = new Date().toISOString();
          const rows = await tx
            .select({ id: subscription.id })
            .from(subscription)
            .where(
              and(
                mine,
                lte(subscription.starts_at, now),
                gte(subscription.ends_at, now),
              ),
            )
            .limit(1);
          return rows.length > 0;
        }),
    };
  };

const adminSubscriptions = (tx: Tx) =>
  tx
    .select(ADMIN_SUBSCRIPTION_COLUMNS)
    .from(subscription)
    .innerJoin(player, eq(player.dreadcast_id, subscription.user_id));

/**
 * Admin queries, under the admin's identity: the policies let admins read
 * every subscription, grant and revoke them, create players and edit the
 * shop links (private.is_admin()).
 */
export const makeSubscriptionAdminRepo =
  (db: Db) =>
  (admin: User): SubscriptionAdminRepo => ({
    players: () =>
      withUser(db, admin, async (tx) =>
        decodePlayers(
          await tx
            .select(PLAYER_COLUMNS)
            .from(player)
            .orderBy(asc(player.name)),
        ),
      ),
    subscriptions: () =>
      withUser(db, admin, (tx) =>
        adminSubscriptions(tx).orderBy(
          desc(subscription.starts_at),
          desc(subscription.granted_at),
        ),
      ),
    plans: () =>
      withUser(db, admin, (tx) =>
        tx
          .select(ADMIN_PLAN_COLUMNS)
          .from(subscription_plan)
          .orderBy(asc(subscription_plan.sort_order)),
      ),
    player: (dreadcastId) =>
      withUser(db, admin, async (tx) => {
        const row = firstOrNull(
          await tx
            .select(PLAYER_COLUMNS)
            .from(player)
            .where(eq(player.dreadcast_id, dreadcastId)),
        );
        return row ? decodePlayer(row) : null;
      }),
    createPlayer: (dreadcastId, name) =>
      withUser(db, admin, async (tx) =>
        decodePlayer(
          single(
            await tx
              .insert(player)
              .values({ dreadcast_id: dreadcastId, name })
              .returning(PLAYER_COLUMNS),
          ),
        ),
      ),
    endsOf: (dreadcastId) =>
      withUser(db, admin, async (tx) =>
        (
          await tx
            .select({ ends_at: subscription.ends_at })
            .from(subscription)
            .where(eq(subscription.user_id, dreadcastId))
        ).map((row) => row.ends_at),
      ),
    grant: (dreadcastId, plan, { startsAt, endsAt }) =>
      withUser(db, admin, async (tx) => {
        const { id } = single(
          await tx
            .insert(subscription)
            .values({
              user_id: dreadcastId,
              plan_code: plan.code,
              plan_name: plan.label,
              price_cents: plan.price_cents,
              starts_at: startsAt,
              ends_at: endsAt,
              granted_by: admin.dreadcastId,
            })
            .returning({ id: subscription.id }),
        );
        return single(
          await adminSubscriptions(tx).where(eq(subscription.id, id)),
        );
      }),
    revoke: (id) =>
      withUser(db, admin, async (tx) => {
        const deleted = await tx
          .delete(subscription)
          .where(eq(subscription.id, id))
          .returning({ id: subscription.id });
        return deleted.length > 0;
      }),
    setPurchaseUrl: (code, purchaseUrl) =>
      withUser(db, admin, async (tx) =>
        firstOrNull(
          await tx
            .update(subscription_plan)
            .set({
              purchase_url: purchaseUrl,
              updated_at: new Date().toISOString(),
            })
            .where(eq(subscription_plan.code, code))
            .returning(ADMIN_PLAN_COLUMNS),
        ),
      ),
  });
