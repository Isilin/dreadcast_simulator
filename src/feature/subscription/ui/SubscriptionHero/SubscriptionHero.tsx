import type { ReactNode } from 'react';

import styles from '../SubscriptionPage/SubscriptionPage.module.css';

/** What a subscription changes, before its price is asked. */
const BENEFITS = [
  'Builds illimités (5 avec un compte gratuit)',
  'Publication de vos builds dans la Communauté',
  'Fiche complète et notes des builds publiés',
  'Copie d’un build dans votre atelier, favoris, comparaison avec les vôtres',
  'Filtres avancés : seuils de statistiques, implants, drogue, équipement',
  'Liste de courses : les kits d’un build, prêts à envoyer à un magasin',
];

interface SubscriptionHeroProps {
  /** Admin only: the tool that grants the plans. */
  adminLink?: ReactNode;
}

export const SubscriptionHero = ({ adminLink }: SubscriptionHeroProps) => {
  return (
    <section className={styles.hero}>
      <div className={styles.heroTop}>
        <div>
          <p className={styles.overline}>Plans Premium</p>
          <h1 className={styles.title}>Abonnement</h1>
        </div>
        {adminLink}
      </div>
      <p className={styles.subtitle}>
        Faites votre demande sur K-Link, pour la durée de votre choix :
        l’abonnement est ensuite activé sur votre compte.
      </p>
      <h2 className={styles.benefitsTitle}>Ce que l’abonnement débloque</h2>
      <ul className={styles.benefits}>
        {BENEFITS.map((benefit) => (
          <li key={benefit}>{benefit}</li>
        ))}
      </ul>
    </section>
  );
};
