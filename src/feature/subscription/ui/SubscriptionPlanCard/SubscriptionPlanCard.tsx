import type { SubscriptionPlan } from '../../model';
import styles from '../SubscriptionPage/SubscriptionPage.module.css';
import { describePlanDuration, formatPrice } from '../SubscriptionPageUtils';

import { Card } from '@/ui';

interface SubscriptionPlanCardProps {
  plan: SubscriptionPlan;
}

/** A plan is bought on the shop; an admin then grants it. */
export const SubscriptionPlanCard = ({ plan }: SubscriptionPlanCardProps) => (
  <Card className={styles.card}>
    <h2 className={styles.cardTitle}>{plan.label}</h2>
    <p className={styles.cardPrice}>{formatPrice(plan.priceCents)}</p>
    <p className={styles.cardMeta}>
      {describePlanDuration(plan.durationIngameYears)}
    </p>
    <a
      className={styles.cta}
      href={plan.purchaseUrl}
      target="_blank"
      rel="noopener noreferrer"
    >
      Acheter
    </a>
  </Card>
);
