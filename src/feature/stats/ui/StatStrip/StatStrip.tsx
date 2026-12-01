import { formatBonus, useStatChanges, useStatSheet } from '../../model';
import styles from './StatStrip.module.css';

interface StatStripProps {
  /** Build on screen: opening another one is not an edit to highlight. */
  buildKey?: string;
}

/**
 * Compact readout of the final stats, for the layouts where the full sheet
 * sits below the fold: one row per group, one short code and total per stat.
 * The full sheet announces the changes; this readout only shows them.
 */
export const StatStrip = ({ buildKey }: StatStripProps) => {
  const groups = useStatSheet();
  const { changes } = useStatChanges(groups, buildKey);

  return (
    <section className={styles.strip} aria-label="Résumé des statistiques">
      <div className={styles.groups}>
        {groups.map((group) => {
          // Combat bonuses are rare: eight zeros said nothing. Only the ones
          // the build has, or a line saying there are none.
          const lines =
            group.id === 'combat'
              ? group.lines.filter((line) => line.total !== 0)
              : group.lines;
          return (
            <div key={group.id} className={styles.group}>
              <span className={styles.groupName}>{group.label}</span>
              {lines.length === 0 ? (
                <p className={styles.none}>Aucun bonus</p>
              ) : (
                <dl className={styles.cells}>
                  {lines.map((line) => {
                    const change = changes[line.stat];
                    return (
                      <div
                        key={line.stat}
                        className={styles.cell}
                        title={line.fullLabel}
                        data-empty={line.total === 0 || undefined}
                        data-wide={line.shortLabel.length > 4 || undefined}
                        data-flash={
                          change
                            ? change.id % 2 === 0
                              ? 'even'
                              : 'odd'
                            : undefined
                        }
                        data-trend={
                          change
                            ? change.delta > 0
                              ? 'up'
                              : 'down'
                            : undefined
                        }
                      >
                        <dt className={styles.tag}>
                          <span aria-hidden="true">{line.shortLabel}</span>
                          <span className="visuallyHidden">
                            {line.fullLabel}
                          </span>
                        </dt>
                        <dd className={styles.value}>
                          {line.total}
                          {change ? (
                            <span
                              key={change.id}
                              className={styles.delta}
                              aria-hidden="true"
                            >
                              {formatBonus(change.delta)}
                            </span>
                          ) : null}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
