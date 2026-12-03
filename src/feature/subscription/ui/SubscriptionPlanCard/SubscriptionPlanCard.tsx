import { pricePerYear, type SubscriptionPlan } from '../../model';
import styles from '../SubscriptionPage/SubscriptionPage.module.css';
import {
  describePlanDuration,
  describeRealDuration,
  formatPrice,
} from '../SubscriptionPageUtils';

import { Card, ExternalIcon } from '@/ui';

interface SubscriptionPlanCardProps {
  plan: SubscriptionPlan;
  /** The plan whose year in game costs least. */
  isBestYearly?: boolean;
}

/** A plan is bought on the shop; an admin then grants it. */
export const SubscriptionPlanCard = ({
  plan,
  isBestYearly = false,
}: SubscriptionPlanCardProps) => {
  const perYear = pricePerYear(plan);
  const realDuration = describeRealDuration(plan.durationIngameYears);
  return (
    <Card
      className={
        isBestYearly ? `${styles.card} ${styles.cardBest}` : styles.card
      }
    >
      <h2 className={styles.cardTitle}>{plan.label}</h2>
      <p className={styles.cardPrice}>{formatPrice(plan.priceCents)}</p>
      <p className={styles.cardMeta}>
        {describePlanDuration(plan.durationIngameYears)}
        {realDuration ? (
          <>
            <br />
            {realDuration}
          </>
        ) : null}
        {/* The plans compare on what a year costs, whatever their length. */}
        {perYear !== null && (plan.durationIngameYears ?? 0) > 1 ? (
          <>
            <br />
            {formatPrice(perYear)} par an en jeu
          </>
        ) : null}
      </p>
      {/* Under the figures, so every card keeps its price on the same line. */}
      {isBestYearly ? (
        <span className={styles.bestBadge}>Meilleur prix par an</span>
      ) : null}
      <a
        className={styles.cta}
        href={plan.purchaseUrl}
        target="_blank"
        rel="noopener noreferrer"
        // Five "Acheter" read alike out of context: name the plan and say
        // where the link goes.
        aria-label={`Acheter ${plan.label} (${formatPrice(plan.priceCents)}) sur K-Link, nouvel onglet`}
      >
        Acheter
        <ExternalIcon className={styles.ctaIcon} />
      </a>
    </Card>
  );
};
