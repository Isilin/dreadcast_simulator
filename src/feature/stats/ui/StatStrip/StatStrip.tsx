import { useStatSheet } from '../../model';
import styles from './StatStrip.module.css';

/**
 * Compact readout of the final stats, for the layouts where the full sheet
 * sits below the fold: one row per group, one short code and total per stat.
 */
export const StatStrip = () => {
  const groups = useStatSheet();

  return (
    <section className={styles.strip} aria-label="Résumé des statistiques">
      <div className={styles.groups}>
        {groups.map((group) => (
          <div key={group.id} className={styles.group}>
            <span className={styles.groupName}>{group.label}</span>
            <dl className={styles.cells}>
              {group.lines.map((line) => (
                <div
                  key={line.stat}
                  className={styles.cell}
                  title={line.fullLabel}
                  data-empty={line.total === 0 || undefined}
                >
                  <dt className={styles.tag}>
                    <span aria-hidden="true">{line.tag}</span>
                    <span className="visuallyHidden">{line.fullLabel}</span>
                  </dt>
                  <dd className={styles.value}>{line.total}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
};
