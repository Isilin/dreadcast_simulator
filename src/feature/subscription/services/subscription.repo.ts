import type {
  SubscriptionPlan,
  SubscriptionPlanCode,
  SubscriptionRecord,
} from '../model';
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

export const createSubscription = async (
  planCode: SubscriptionPlanCode,
): Promise<SubscriptionRecord> => {
  await ensureSession();
  const subscription = await callApi(
    (client) => client.api.subscriptions.$post({ json: { planCode } }),
    {
      ErrorClass: SubscriptionRepositoryError,
      failed: {
        code: SUBSCRIPTION_REPOSITORY_ERROR_CODE.CREATE_SUBSCRIPTION_FAILED,
        message: 'Impossible d’envoyer cette demande d’abonnement.',
      },
      invalid: {
        code: SUBSCRIPTION_REPOSITORY_ERROR_CODE.INVALID_SUBSCRIPTION_PAYLOAD,
        message: 'La demande d’abonnement reçue est illisible.',
      },
      apiMessage: true,
    },
  );

  return toDomain(subscription);
};

/** Withdraws a request an admin has not validated yet. */
export const cancelSubscription = async (id: string): Promise<void> => {
  await ensureSession();
  await callApi(
    (client) => client.api.subscriptions[':id'].$delete({ param: { id } }),
    {
      ErrorClass: SubscriptionRepositoryError,
      failed: {
        code: SUBSCRIPTION_REPOSITORY_ERROR_CODE.CANCEL_SUBSCRIPTION_FAILED,
        message: 'Impossible d’annuler cette demande.',
      },
      invalid: {
        code: SUBSCRIPTION_REPOSITORY_ERROR_CODE.INVALID_CANCEL_PAYLOAD,
        message: 'La réponse à l’annulation est invalide.',
      },
      apiMessage: true,
    },
  );
};
