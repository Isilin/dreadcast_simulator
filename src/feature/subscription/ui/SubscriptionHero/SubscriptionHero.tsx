import styles from '../SubscriptionPage/SubscriptionPage.module.css';

/** What a subscription changes, before its price is asked. */
const BENEFITS = [
  'Builds illimités (5 avec un compte gratuit)',
  'Publication de vos builds dans la Communauté',
  'Fiche complète, notes et avis des builds publiés',
  'Copie d’un build dans votre atelier, favoris, comparaison avec les vôtres',
  'Filtres avancés : seuils de statistiques, implants, drogue, équipement',
];

export const SubscriptionHero = () => {
  return (
    <section className={styles.hero}>
      <p className={styles.overline}>Plans Premium</p>
      <h1 className={styles.title}>Abonnement</h1>
      <p className={styles.subtitle}>
        Choisissez une durée et envoyez la demande, puis versez les crédits dans
        le jeu : un administrateur active l’abonnement après vérification. 1 an
        en jeu correspond à 1 mois réel.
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
