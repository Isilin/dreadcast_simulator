import {
  formatDamageRange,
  formatSheetChange,
  formatSheetValue,
  isDiveStat,
  isFoldableLine,
  useDamageLines,
  useStatChanges,
  useStatSheet,
} from '../../model';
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
  const damageLines = useDamageLines();
  const { changes } = useStatChanges(groups, buildKey);

  return (
    <section className={styles.strip} aria-label="Résumé des statistiques">
      <div className={styles.groups}>
        {groups.map((group) => {
          // Zeros said nothing (eight combat bonuses, "ÉTAT 0 · VIT 0"): only
          // the lines the build has, or a line saying there are none. The
          // attributes stay whole, the eight of them every character has.
          // What does not matter to the build stays in the full sheet.
          const lines =
            group.id === 'attributes'
              ? group.lines
              : group.lines.filter(
                  (line) =>
                    !isFoldableLine(line) &&
                    (line.total !== 0 || isDiveStat(line.stat)),
                );
          const damage = group.id === 'fight' ? damageLines : [];
          const isEmpty = lines.length === 0 && damage.length === 0;
          // Not a fighter nor a diver: nothing to say, not even that there
          // is nothing.
          if (isEmpty && (group.id === 'fight' || group.id === 'dive')) {
            return null;
          }
          return (
            <div key={group.id} className={styles.group}>
              <span className={styles.groupName}>{group.label}</span>
              {isEmpty ? (
                <p className={styles.none}>
                  {group.lines.some((line) => line.total !== 0)
                    ? 'Aucun bonus utile à ce build'
                    : 'Aucun bonus'}
                </p>
              ) : (
                <dl className={styles.cells}>
                  {damage.map((line) => (
                    <div
                      key={line.id}
                      className={styles.cell}
                      title={line.fullLabel}
                      data-wide
                    >
                      <dt className={styles.tag}>
                        <span aria-hidden="true">{line.shortLabel}</span>
                        <span className="visuallyHidden">{line.fullLabel}</span>
                      </dt>
                      <dd className={styles.value}>
                        {formatDamageRange(line.total)}
                      </dd>
                    </div>
                  ))}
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
                          {formatSheetValue(line.stat, line.total)}
                          {change ? (
                            <span
                              key={change.id}
                              className={styles.delta}
                              aria-hidden="true"
                            >
                              {formatSheetChange(line.stat, change.delta)}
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
