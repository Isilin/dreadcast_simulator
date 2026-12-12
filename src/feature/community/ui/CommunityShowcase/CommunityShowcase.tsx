import type { CommunityShowcase as Showcase } from '../../model';
import { CommunityBuildCard } from '../CommunityBuildCard';
import styles from './CommunityShowcase.module.css';

import { countOf } from '@/utils/french';

interface CommunityShowcaseProps {
  showcase: Showcase;
  currentVersion: string | null | undefined;
}

/**
 * What a guest sees of the Communauté: how many builds wait behind the
 * sign-in, and the best rated ones as they appear in the list, without the
 * author. A card opens the locked preview, which names no author either.
 */
export const CommunityShowcase = ({
  showcase: { figures, builds },
  currentVersion,
}: CommunityShowcaseProps) => {
  if (builds.length === 0) {
    return null;
  }

  return (
    <section className={styles.section} aria-labelledby="showcase-title">
      <div className={styles.header}>
        <h2 id="showcase-title" className={styles.title}>
          Les mieux notés
        </h2>
        <p className={styles.figures}>
          <strong>{countOf(figures.builds, 'build')}</strong>{' '}
          {figures.builds > 1 ? 'publiés' : 'publié'} par{' '}
          <strong>{countOf(figures.authors, 'personne')}</strong>
          {figures.thisWeek > 0 ? (
            <>
              , dont <strong>{figures.thisWeek}</strong> cette semaine
            </>
          ) : null}
        </p>
      </div>
      <ul className={styles.list}>
        {builds.map((build) => (
          <li key={build.id}>
            <CommunityBuildCard
              build={build}
              currentVersion={currentVersion}
              canFavorite={false}
            />
          </li>
        ))}
      </ul>
    </section>
  );
};
