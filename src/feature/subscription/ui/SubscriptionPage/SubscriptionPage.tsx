import { useNavigate } from '@tanstack/react-router';
import { useMemo, useState } from 'react';

import { getPendingSubscriptions, type SubscriptionPlan } from '../../model';
import {
  useCreateSubscription,
  useSubscriptionPlans,
  useSubscriptions,
} from '../../services';
import { PendingSubscriptionCard } from '../PendingSubscriptionCard';
import { SubscriptionHero } from '../SubscriptionHero';
import { SubscriptionHistorySection } from '../SubscriptionHistorySection';
import { SubscriptionPlansSection } from '../SubscriptionPlansSection';
import { SubscriptionRequestDialog } from '../SubscriptionRequestDialog';
import styles from './SubscriptionPage.module.css';

import Routes from '@/utils/routes';

export const SubscriptionPage = () => {
  const navigate = useNavigate();
  const [requestedPlan, setRequestedPlan] = useState<SubscriptionPlan | null>(
    null,
  );
  const {
    data: subscriptions = [],
    isLoading,
    isError,
    error,
  } = useSubscriptions();
  const {
    data: subscriptionPlans = [],
    isLoading: isPlansLoading,
    isError: isPlansError,
    error: plansError,
  } = useSubscriptionPlans();
  const createMutation = useCreateSubscription();
  const pendingSubscriptions = useMemo(
    () => getPendingSubscriptions(subscriptions),
    [subscriptions],
  );

  const openRequest = (plan: SubscriptionPlan) => {
    createMutation.reset();
    setRequestedPlan(plan);
  };

  const sendRequest = (plan: SubscriptionPlan) => {
    createMutation.mutate(plan.code, {
      onSuccess: () => setRequestedPlan(null),
    });
  };

  return (
    <main className={styles.page}>
      <section className={styles.topActions}>
        <button
          type="button"
          className={styles.backButton}
          onClick={() => void navigate({ to: Routes.home })}
        >
          Retour
        </button>
      </section>

      <SubscriptionHero />

      {pendingSubscriptions.map((subscription) => (
        <PendingSubscriptionCard
          key={subscription.id}
          subscription={subscription}
        />
      ))}

      <SubscriptionPlansSection
        plans={subscriptionPlans}
        isLoading={isPlansLoading}
        isError={isPlansError}
        queryError={plansError}
        hasPendingRequest={pendingSubscriptions.length > 0}
        onChoosePlan={openRequest}
      />

      <SubscriptionHistorySection
        subscriptions={subscriptions}
        isLoading={isLoading}
        isError={isError}
        error={error}
      />

      <SubscriptionRequestDialog
        plan={requestedPlan}
        isSubmitting={createMutation.isPending}
        error={createMutation.isError ? createMutation.error : null}
        onConfirm={sendRequest}
        onClose={() => setRequestedPlan(null)}
      />
    </main>
  );
};
