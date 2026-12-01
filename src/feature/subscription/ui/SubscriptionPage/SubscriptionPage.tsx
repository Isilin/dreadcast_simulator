import { Link, useNavigate } from '@tanstack/react-router';

import { useSubscriptionPlans, useSubscriptions } from '../../services';
import { SubscriptionHero } from '../SubscriptionHero';
import { SubscriptionHistorySection } from '../SubscriptionHistorySection';
import { SubscriptionPlansSection } from '../SubscriptionPlansSection';
import styles from './SubscriptionPage.module.css';

import { useAuthState } from '@/feature/auth';
import Routes from '@/utils/routes';

export const SubscriptionPage = () => {
  const navigate = useNavigate();
  const { session, isBootstrapping } = useAuthState();
  const isSignedIn = Boolean(session?.user);
  const isAdmin = session?.user.role === 'admin';
  // A visitor sees the plans and prices; the history needs an account.
  const isGuest = !isBootstrapping && !isSignedIn;
  const {
    data: subscriptions = [],
    isLoading,
    isError,
    error,
    dataUpdatedAt,
  } = useSubscriptions({ enabled: isSignedIn });
  const {
    data: subscriptionPlans = [],
    isLoading: isPlansLoading,
    isError: isPlansError,
    error: plansError,
  } = useSubscriptionPlans();

  return (
    <div className={styles.page}>
      <section className={styles.topActions}>
        {isAdmin ? (
          <Link to={Routes.admin} className={styles.backButton}>
            Gérer les abonnements
          </Link>
        ) : null}
        <button
          type="button"
          className={styles.backButton}
          onClick={() => void navigate({ to: Routes.home })}
        >
          Retour
        </button>
      </section>

      <SubscriptionHero />

      <SubscriptionPlansSection
        plans={subscriptionPlans}
        isLoading={isPlansLoading}
        isError={isPlansError}
        queryError={plansError}
      />

      {isGuest ? (
        <section className={styles.guest} aria-label="Suivre son abonnement">
          <p>Connectez-vous pour suivre votre abonnement.</p>
          <Link
            to={Routes.connection}
            search={{ redirect: Routes.subscription }}
            className={styles.primaryButton}
          >
            Se connecter
          </Link>
          <p className={styles.requestHint}>
            Pas encore de compte ? L’administrateur des outils Dreadcast les
            crée : demandez le vôtre sur Discord (isilinbn) ou en jeu à Pelagia.
          </p>
        </section>
      ) : null}

      {isSignedIn ? (
        <SubscriptionHistorySection
          subscriptions={subscriptions}
          isLoading={isLoading}
          isError={isError}
          error={error}
          asOf={dataUpdatedAt}
        />
      ) : null}
    </div>
  );
};
