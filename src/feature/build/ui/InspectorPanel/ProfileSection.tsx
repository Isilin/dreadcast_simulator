import styles from './InspectorPanel.module.css';

import { GenderSelector, RaceSelector } from '@/feature/profile';

interface ProfileSectionProps {
  /**
   * "band": its own panel above the catalogue, when the inspector sits at the
   * bottom of a long page (phones). The race sets the prerequisites and the
   * base stats: it is chosen before the items, not after.
   */
  variant?: 'inspector' | 'band';
}

/** Who the character is: gender and race. */
export const ProfileSection = ({
  variant = 'inspector',
}: ProfileSectionProps) => (
  <section
    className={variant === 'band' ? styles.profileBand : styles.profile}
    aria-labelledby={`profile-${variant}`}
  >
    <h2 id={`profile-${variant}`} className={styles.sectionTitle}>
      Profil
    </h2>
    <div className={styles.profileControls}>
      <GenderSelector />
      <RaceSelector />
    </div>
  </section>
);
