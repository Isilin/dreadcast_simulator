import { useForYou } from '../../services';
import { CommunityBuildCard } from '../CommunityBuildCard';
import styles from './ForYouSection.module.css';

import { Spinner } from '@/ui';

interface ForYouSectionProps {
  currentVersion: string | null | undefined;
  /** Builds the list below already shows. */
  listedIds: ReadonlySet<string>;
}

/**
 * Subscriber recommendations: builds close to the ones they published,
 * favorited or rated 4+ stars; trending builds until there is a signal.
 */
export const ForYouSection = ({
  currentVersion,
  listedIds,
}: ForYouSectionProps) => {
  const { data, isPending, isError } = useForYou();

  // Nothing to add when every pick is already in the list just below (a
  // Communauté with few builds).
  const addsNothing =
    data !== undefined && data.items.every(({ id }) => listedIds.has(id));
  if (isError || (data && data.items.length === 0) || addsNothing) {
    return null;
  }

  return (
    <section className={styles.section} aria-labelledby="for-you-title">
      <div className={styles.header}>
        <h2 id="for-you-title" className={styles.title}>
          {data?.strategy === 'trending' ? 'Tendances du moment' : 'Pour vous'}
        </h2>
        <p className={styles.hint}>
          {data?.strategy === 'trending'
            ? 'Publiez, notez ou ajoutez des builds en favori pour recevoir des recommandations.'
            : 'Des profils de stats proches des builds que vous publiez, aimez ou notez.'}
        </p>
      </div>

      {isPending ? (
        <div className={styles.loading}>
          <Spinner />
        </div>
      ) : (
        <ul className={styles.list}>
          {data.items.map((build) => (
            <li key={build.id}>
              <CommunityBuildCard
                build={build}
                currentVersion={currentVersion}
                canFavorite
                similarity={build.similarity}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
