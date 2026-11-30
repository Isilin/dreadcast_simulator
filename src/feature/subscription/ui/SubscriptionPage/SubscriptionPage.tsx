import { Link, useNavigate } from '@tanstack/react-router';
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

import { useAuthState } from '@/feature/auth';
import Routes from '@/utils/routes';

export const SubscriptionPage = () => {
  const navigate = useNavigate();
  const [requestedPlan, setRequestedPlan] = useState<SubscriptionPlan | null>(
    null,
  );
  const { session, isBootstrapping } = useAuthState();
  const isSignedIn = Boolean(session?.user);
  // A visitor sees the plans and prices; the requests need an account.
  const isGuest = !isBootstrapping && !isSignedIn;
  const {
    data: subscriptions = [],
    isLoading,
    isError,
    error,
  } = useSubscriptions({ enabled: isSignedIn });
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
    <div className={styles.page}>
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
        isGuest={isGuest}
        onChoosePlan={openRequest}
      />

      {isGuest ? (
        <section className={styles.guest} aria-label="Demander un abonnement">
          <p>
            Connectez-vous pour demander un abonnement et suivre vos demandes.
          </p>
          <Link
            to={Routes.connection}
            search={{ redirect: Routes.subscription }}
            className={styles.primaryButton}
          >
            Se connecter
          </Link>
          <p className={styles.requestHint}>
            Pas encore de compte ? L’administrateur du simulateur les crée :
            demandez le vôtre sur Discord (isilibn) ou en jeu à Pelagia.
          </p>
        </section>
      ) : null}

      {isSignedIn ? (
        <SubscriptionHistorySection
          subscriptions={subscriptions}
          isLoading={isLoading}
          isError={isError}
          error={error}
        />
      ) : null}

      <SubscriptionRequestDialog
        plan={requestedPlan}
        isSubmitting={createMutation.isPending}
        error={createMutation.isError ? createMutation.error : null}
        onConfirm={sendRequest}
        onClose={() => setRequestedPlan(null)}
      />
    </div>
  );
};
