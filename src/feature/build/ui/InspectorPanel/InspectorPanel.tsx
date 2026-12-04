import { lazy, Suspense } from 'react';

import { UnmetPrerequisitesNotice } from '../UnmetPrerequisitesNotice';
import styles from './InspectorPanel.module.css';

import { GenderSelector, RaceSelector } from '@/feature/profile';
import { StatSheet } from '@/feature/stats';

// The community entry point is lazy: the Communauté code stays out of the
// workbench chunk until it renders.
const SimilarBuildsButton = lazy(() =>
  import('@/feature/community/entry-points').then(
    ({ SimilarBuildsButton: Button }) => ({
      default: Button,
    }),
  ),
);

interface InspectorPanelProps {
  /** Slot of the build on screen. */
  buildKey: string;
}

/**
 * Who the character is and what the build gives it: the stats stay in view
 * whatever the catalogue shows, implants and titles included.
 */
export const InspectorPanel = ({ buildKey }: InspectorPanelProps) => (
  <aside className={styles.inspector} aria-label="Inspecteur du build">
    <section className={styles.profile} aria-labelledby="inspector-profile">
      <h2 id="inspector-profile" className={styles.sectionTitle}>
        Profil
      </h2>
      <div className={styles.profileControls}>
        <GenderSelector />
        <RaceSelector />
      </div>
    </section>
    <section
      id="statistiques"
      className={styles.stats}
      aria-labelledby="inspector-stats"
      tabIndex={-1}
    >
      {/* The Communauté shortcut sits by the title: below the sheet it
          covered its last rows. */}
      <div className={styles.statsHeader}>
        <h2 id="inspector-stats" className={styles.sectionTitle}>
          Statistiques
        </h2>
        <Suspense fallback={null}>
          <SimilarBuildsButton />
        </Suspense>
      </div>
      <UnmetPrerequisitesNotice />
      <div className={styles.statsBody}>
        <StatSheet buildKey={buildKey} />
      </div>
    </section>
  </aside>
);
