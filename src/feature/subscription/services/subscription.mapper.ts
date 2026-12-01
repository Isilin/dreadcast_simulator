import type { SubscriptionPlan, SubscriptionRecord } from '../model';

import type {
  Subscription as SubscriptionDto,
  SubscriptionPlan as SubscriptionPlanDto,
} from '@server/feature/subscription/subscription.schema';

export const toDomain = (dto: SubscriptionDto): SubscriptionRecord => ({
  id: dto.id,
  userId: dto.user_id,
  planCode: dto.plan_code,
  planName: dto.plan_name,
  priceCents: dto.price_cents,
  startsAt: dto.starts_at,
  endsAt: dto.ends_at,
  grantedAt: dto.granted_at,
  grantedBy: dto.granted_by,
});

export const toPlanDomain = (dto: SubscriptionPlanDto): SubscriptionPlan => ({
  code: dto.code,
  label: dto.label,
  durationIngameYears: dto.duration_ingame_years,
  priceCents: dto.price_cents,
  sortOrder: dto.sort_order,
  purchaseUrl: dto.purchase_url,
});
