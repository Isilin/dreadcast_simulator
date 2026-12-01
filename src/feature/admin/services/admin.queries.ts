import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  fetchAllPlans,
  fetchAllSubscriptions,
  fetchPlayers,
  grantSubscription,
  revokeSubscription,
  setPurchaseUrl,
  type GrantPayload,
} from './admin.repo';

import { subscriptionQueryKeys } from '@/feature/subscription';

const adminQueryKeys = {
  players: ['admin', 'players'] as const,
  subscriptions: ['admin', 'subscriptions'] as const,
  plans: ['admin', 'plans'] as const,
};

export const usePlayers = () =>
  useQuery({
    queryKey: adminQueryKeys.players,
    queryFn: ({ signal }) => fetchPlayers(signal),
  });

export const useAllSubscriptions = () =>
  useQuery({
    queryKey: adminQueryKeys.subscriptions,
    queryFn: ({ signal }) => fetchAllSubscriptions(signal),
  });

export const useAllPlans = () =>
  useQuery({
    queryKey: adminQueryKeys.plans,
    queryFn: ({ signal }) => fetchAllPlans(signal),
  });

/** The admin's own subscriptions may change too: refetched with the rest. */
const useInvalidateSubscriptions = () => {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.subscriptions }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.players }),
      queryClient.invalidateQueries({ queryKey: subscriptionQueryKeys.all }),
    ]);
};

export const useGrantSubscription = () => {
  const invalidate = useInvalidateSubscriptions();
  return useMutation({
    mutationFn: (payload: GrantPayload) => grantSubscription(payload),
    onSuccess: invalidate,
  });
};

export const useRevokeSubscription = () => {
  const invalidate = useInvalidateSubscriptions();
  return useMutation({
    mutationFn: (id: string) => revokeSubscription(id),
    onSettled: invalidate,
  });
};

export const useSetPurchaseUrl = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ code, url }: { code: string; url: string }) =>
      setPurchaseUrl(code, url),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.plans }),
        queryClient.invalidateQueries({
          queryKey: subscriptionQueryKeys.plans,
        }),
      ]),
  });
};
