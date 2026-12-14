import { Link } from '@tanstack/react-router';

import styles from './AdminNav.module.css';

import Routes from '@/utils/routes';

/** Between the admin pages. */
export const AdminNav = () => (
  <nav className={styles.nav} aria-label="Administration">
    <Link
      to={Routes.admin}
      className={styles.link}
      activeProps={{ 'aria-current': 'page' }}
    >
      Abonnements
    </Link>
    <Link
      to={Routes.adminCatalogue}
      className={styles.link}
      activeProps={{ 'aria-current': 'page' }}
    >
      Catalogue
    </Link>
  </nav>
);
