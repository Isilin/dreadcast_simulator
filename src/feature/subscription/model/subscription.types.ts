export interface SubscriptionPlan {
  code: string;
  label: string;
  durationIngameYears: number | null;
  priceCents: number;
  sortOrder: number;
  /** Shop page where the plan is bought. */
  purchaseUrl: string;
}

export type SubscriptionPlanCode = string;

/** A subscription granted by an admin once the plan is paid. */
export interface SubscriptionRecord {
  id: string;
  userId: string;
  planCode: SubscriptionPlanCode;
  planName: string;
  priceCents: number;
  startsAt: string;
  endsAt: string;
  grantedAt: string;
  grantedBy: string | null;
}
