import { Link } from '@tanstack/react-router';

import { useSubscriptionPlans, useSubscriptions } from '../../services';
import { SubscriptionHero } from '../SubscriptionHero';
import { SubscriptionHistorySection } from '../SubscriptionHistorySection';
import { SubscriptionPlansSection } from '../SubscriptionPlansSection';
import styles from './SubscriptionPage.module.css';

import { useAuthState } from '@/feature/auth';
import Routes from '@/utils/routes';

export const SubscriptionPage = () => {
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
      {/* The header's nav leads back to the workbench: no "Retour" whose
          target nobody could guess. The admin tool sits by the title. */}
      <SubscriptionHero
        adminLink={
          isAdmin ? (
            <Link to={Routes.admin} className={styles.backButton}>
              Gérer les abonnements
            </Link>
          ) : null
        }
      />

      <SubscriptionPlansSection
        plans={subscriptionPlans}
        isLoading={isPlansLoading}
        isError={isPlansError}
        queryError={plansError}
      />

      <section className={styles.steps} aria-labelledby="subscription-steps">
        <h2 id="subscription-steps" className={styles.stepsTitle}>
          Comment ça marche
        </h2>
        <ol className={styles.stepList}>
          <li>
            <strong>Achetez la durée choisie</strong> sur K-Link, avec vos
            crédits en jeu.
          </li>
          <li>
            <strong>Un administrateur active l’abonnement</strong> sur votre
            personnage, dans les délais annoncés par K-Link.
          </li>
          <li>
            <strong>L’abonnement apparaît ici</strong>
            {isSignedIn ? ', sous « État actuel »' : ' une fois connecté'}, et
            ce qu’il débloque s’ouvre dans l’atelier et la Communauté.
          </li>
        </ol>
        <p className={styles.stepsContact}>
          Une question ou un retard ? Écrivez à Pelagia en jeu.
        </p>
      </section>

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
