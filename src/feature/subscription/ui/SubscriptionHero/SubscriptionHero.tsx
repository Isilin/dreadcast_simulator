import styles from '../SubscriptionPage/SubscriptionPage.module.css';

export const SubscriptionHero = () => {
  return (
    <section className={styles.hero}>
      <p className={styles.overline}>Plans Premium</p>
      <h1 className={styles.title}>Abonnement</h1>
      <p className={styles.subtitle}>
        Choisissez une durée et envoyez la demande, puis versez les crédits dans
        le jeu : un administrateur active l’abonnement après vérification. 1 an
        ingame correspond à 1 mois réel.
      </p>
    </section>
  );
};
