import { Link, useRouterState } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import styles from './AccessGate.module.css';

import Routes from '@/utils/routes';

interface AccessGateProps {
  title: string;
  children: ReactNode;
}

/**
 * Invites a signed-in user to subscribe to unlock a Communauté feature.
 */
export const SubscriberGate = ({ title, children }: AccessGateProps) => (
  <section className={styles.gate}>
    <p className={styles.overline}>Réservé aux abonnés</p>
    <h2 className={styles.title}>{title}</h2>
    <div className={styles.text}>{children}</div>
    <Link to={Routes.subscription} className={styles.cta}>
      Voir les abonnements
    </Link>
  </section>
);

/**
 * Invites a guest to sign in before browsing the Communauté, says how to
 * get an account, and brings the visitor back here once signed in.
 */
export const GuestGate = ({ title, children }: AccessGateProps) => {
  const currentHref = useRouterState({ select: (s) => s.location.href });

  return (
    <section className={styles.gate}>
      <p className={styles.overline}>Connexion requise</p>
      <h2 className={styles.title}>{title}</h2>
      <div className={styles.text}>{children}</div>
      <Link
        to={Routes.connection}
        search={{ redirect: currentHref }}
        className={styles.cta}
      >
        Se connecter
      </Link>
      <p className={styles.hint}>
        Pas encore de compte ? L’administrateur du simulateur les crée :
        demandez le vôtre sur Discord (isilinbn) ou en jeu à Pelagia.
      </p>
    </section>
  );
};
