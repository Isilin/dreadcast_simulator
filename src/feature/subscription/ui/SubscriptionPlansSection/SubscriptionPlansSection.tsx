import type { SubscriptionPlan } from '../../model';
import styles from '../SubscriptionPage/SubscriptionPage.module.css';
import { SubscriptionPlanCard } from '../SubscriptionPlanCard';

interface SubscriptionPlansSectionProps {
  plans: SubscriptionPlan[];
  isLoading: boolean;
  isError: boolean;
  queryError: unknown;
  hasPendingRequest: boolean;
  /** Not signed in: the plans lead to the sign-in page. */
  isGuest: boolean;
  onChoosePlan: (plan: SubscriptionPlan) => void;
}

const getErrorMessage = (error: unknown, fallbackMessage: string) => {
  return error instanceof Error ? error.message : fallbackMessage;
};

export const SubscriptionPlansSection = ({
  plans,
  isLoading,
  isError,
  queryError,
  hasPendingRequest,
  isGuest,
  onChoosePlan,
}: SubscriptionPlansSectionProps) => (
  <section className={styles.grid} aria-label="Plans d'abonnement">
    {isLoading ? <p className={styles.info}>Chargement des plans...</p> : null}

    {isError ? (
      <p className={styles.error}>
        {getErrorMessage(
          queryError,
          "Erreur de chargement des plans d'abonnement.",
        )}
      </p>
    ) : null}

    {plans.map((plan) => (
      <SubscriptionPlanCard
        key={plan.code}
        plan={plan}
        hasPendingRequest={hasPendingRequest}
        isGuest={isGuest}
        onChoosePlan={onChoosePlan}
      />
    ))}
  </section>
);
