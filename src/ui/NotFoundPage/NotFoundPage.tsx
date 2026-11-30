import { Link } from '@tanstack/react-router';

import styles from './NotFoundPage.module.css';

import { useDocumentTitle } from '@/utils/document-title';
import Routes from '@/utils/routes';

/** Address that leads nowhere: say so and offer the two ways back in. */
export const NotFoundPage = () => {
  useDocumentTitle('Page introuvable');
  return (
    <div className={styles.page}>
      <section className={styles.panel} aria-labelledby="not-found-title">
        <h1 id="not-found-title" className={styles.title}>
          Page introuvable
        </h1>
        <p className={styles.text}>
          Cette adresse ne mène à aucune page du simulateur : le lien est
          peut-être incomplet ou ancien.
        </p>
        <div className={styles.actions}>
          <Link to={Routes.home} className={styles.primary}>
            Retour à l’atelier
          </Link>
          <Link to={Routes.community} className={styles.secondary}>
            Voir la Communauté
          </Link>
        </div>
      </section>
    </div>
  );
};
