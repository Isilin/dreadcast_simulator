import { callApi, type ApiCallOptions } from '@/utils/api-client';
import { createRepositoryErrorClass } from '@/utils/repository-error';
import type {
  AdminPlan,
  AdminSubscription,
  Player,
} from '@server/feature/subscription/subscription.schema';

export type { AdminPlan, AdminSubscription, Player };

export const AdminRepositoryError = createRepositoryErrorClass(
  'AdminRepositoryError',
);

const errors = (
  failed: string,
): Pick<
  ApiCallOptions,
  'ErrorClass' | 'failed' | 'invalid' | 'apiMessage'
> => ({
  ErrorClass: AdminRepositoryError,
  failed: { code: 'ADMIN_REQUEST_FAILED', message: failed },
  invalid: { code: 'INVALID_ADMIN_PAYLOAD', message: 'Réponse illisible.' },
  apiMessage: true,
});

export const fetchPlayers = (signal?: AbortSignal): Promise<Player[]> =>
  callApi((client) => client.api.admin.players.$get(), {
    signal,
    ...errors('Impossible de récupérer les joueurs.'),
  });

export const fetchAllSubscriptions = (
  signal?: AbortSignal,
): Promise<AdminSubscription[]> =>
  callApi((client) => client.api.admin.subscriptions.$get(), {
    signal,
    ...errors('Impossible de récupérer les abonnements.'),
  });

export const fetchAllPlans = (signal?: AbortSignal): Promise<AdminPlan[]> =>
  callApi((client) => client.api.admin['subscription-plans'].$get(), {
    signal,
    ...errors('Impossible de récupérer les formules.'),
  });

export interface GrantPayload {
  dreadcastId: string;
  /** For a player who never signed in. */
  name?: string;
  planCode: string;
  /** ISO date; when the running subscription ends by default. */
  startsAt?: string;
}

export const grantSubscription = (
  payload: GrantPayload,
): Promise<AdminSubscription> =>
  callApi((client) => client.api.admin.subscriptions.$post({ json: payload }), {
    ...errors('Impossible d’accorder cet abonnement.'),
  });

export const revokeSubscription = async (id: string): Promise<void> => {
  await callApi(
    (client) =>
      client.api.admin.subscriptions[':id'].$delete({ param: { id } }),
    { ...errors('Impossible de révoquer cet abonnement.') },
  );
};

export const setPurchaseUrl = (
  code: string,
  purchaseUrl: string,
): Promise<AdminPlan> =>
  callApi(
    (client) =>
      client.api.admin['subscription-plans'][':code']['purchase-url'].$put({
        param: { code },
        json: { purchaseUrl },
      }),
    { ...errors('Impossible d’enregistrer ce lien.') },
  );
