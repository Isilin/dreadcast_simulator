import type { SubscriptionPlan, SubscriptionRecord } from '../model';
import {
  SUBSCRIPTION_REPOSITORY_ERROR_CODE,
  SubscriptionRepositoryError,
} from './subscription.errors';
import { toDomain, toPlanDomain } from './subscription.mapper';

import { requireSession } from '@/feature/auth';
import { callApi } from '@/utils/api-client';

const ensureSession = (): Promise<void> =>
  requireSession(
    () =>
      new SubscriptionRepositoryError({
        code: SUBSCRIPTION_REPOSITORY_ERROR_CODE.MISSING_AUTH_SESSION,
        message: 'Connectez-vous pour voir les plans et vos abonnements.',
        status: 401,
      }),
  );

export const fetchSubscriptions = async (
  signal?: AbortSignal,
): Promise<SubscriptionRecord[]> => {
  await ensureSession();
  const subscriptions = await callApi(
    (client) => client.api.subscriptions.$get(),
    {
      signal,
      ErrorClass: SubscriptionRepositoryError,
      failed: {
        code: SUBSCRIPTION_REPOSITORY_ERROR_CODE.FETCH_SUBSCRIPTIONS_FAILED,
        message: 'Impossible de récupérer vos abonnements.',
      },
      invalid: {
        code: SUBSCRIPTION_REPOSITORY_ERROR_CODE.INVALID_SUBSCRIPTIONS_PAYLOAD,
        message: 'Les abonnements reçus sont illisibles.',
      },
    },
  );

  return subscriptions.map(toDomain);
};

/** Public: a visitor sees the prices before signing in. */
export const fetchSubscriptionPlans = async (
  signal?: AbortSignal,
): Promise<SubscriptionPlan[]> => {
  const plans = await callApi(
    (client) => client.api['subscription-plans'].$get(),
    {
      signal,
      ErrorClass: SubscriptionRepositoryError,
      failed: {
        code: SUBSCRIPTION_REPOSITORY_ERROR_CODE.FETCH_SUBSCRIPTION_PLANS_FAILED,
        message: 'Impossible de récupérer les plans d’abonnement.',
      },
      invalid: {
        code: SUBSCRIPTION_REPOSITORY_ERROR_CODE.INVALID_SUBSCRIPTION_PLANS_PAYLOAD,
        message: 'Les plans d’abonnement reçus sont illisibles.',
      },
    },
  );

  return plans.map(toPlanDomain);
};
