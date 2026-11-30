import { Link } from '@tanstack/react-router';

import type { SubscriptionPlan } from '../../model';
import styles from '../SubscriptionPage/SubscriptionPage.module.css';
import { describePlanDuration, formatPrice } from '../SubscriptionPageUtils';

import { Card } from '@/ui';
import Routes from '@/utils/routes';

interface SubscriptionPlanCardProps {
  plan: SubscriptionPlan;
  /** A request is already waiting: one at a time. */
  hasPendingRequest: boolean;
  /** Not signed in: the plan leads to the sign-in page, then back here. */
  isGuest: boolean;
  onChoosePlan: (plan: SubscriptionPlan) => void;
}

export const SubscriptionPlanCard = ({
  plan,
  hasPendingRequest,
  isGuest,
  onChoosePlan,
}: SubscriptionPlanCardProps) => (
  <Card className={styles.card}>
    <h2 className={styles.cardTitle}>{plan.label}</h2>
    <p className={styles.cardPrice}>{formatPrice(plan.priceCents)}</p>
    <p className={styles.cardMeta}>
      {describePlanDuration(plan.durationIngameYears)}
    </p>
    {isGuest ? (
      <Link
        to={Routes.connection}
        search={{ redirect: Routes.subscription }}
        className={styles.cta}
      >
        Se connecter pour demander
      </Link>
    ) : (
      <button
        type="button"
        className={styles.cta}
        onClick={() => onChoosePlan(plan)}
        disabled={hasPendingRequest}
        title={
          hasPendingRequest
            ? 'Une demande est déjà en attente : annulez-la pour en choisir une autre.'
            : undefined
        }
      >
        {hasPendingRequest ? 'Demande en attente' : 'Choisir ce plan'}
      </button>
    )}
  </Card>
);
