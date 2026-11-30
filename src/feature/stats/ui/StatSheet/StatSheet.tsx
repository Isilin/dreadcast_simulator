import {
  formatBonus,
  useStatChanges,
  useStatSheet,
  type StatChange,
} from '../../model';
import styles from './StatSheet.module.css';

interface StatSheetProps {
  /** Build on screen: opening another one is not an edit to highlight. */
  buildKey?: string;
}

const signOf = (value: number) =>
  value > 0 ? 'positive' : value < 0 ? 'negative' : undefined;

/** Attributes that start the highlight of a changed line. */
const changeAttributes = (change: StatChange | undefined) =>
  change
    ? {
        // Two names for one animation: switching restarts it on each edit.
        'data-flash': change.id % 2 === 0 ? 'even' : 'odd',
        'data-trend': change.delta > 0 ? 'up' : 'down',
      }
    : {};

/**
 * Full stat sheet: one table per group, each line with its base (race and
 * implants), its bonus (equipment, kits, drug) and its total. A line moved
 * by an edit shows its difference for a moment.
 */
export const StatSheet = ({ buildKey }: StatSheetProps) => {
  const groups = useStatSheet();
  const { changes, announcement } = useStatChanges(groups, buildKey);

  return (
    <div className={styles.container}>
      <p className="visuallyHidden" aria-live="polite">
        {announcement}
      </p>
      <div className={styles.sheet}>
        {groups.map((group) => (
          <table key={group.id} className={styles.group}>
            <thead>
              <tr>
                <th scope="col" className={styles.groupName}>
                  {group.label}
                </th>
                <th
                  scope="col"
                  className={styles.columnName}
                  title="Race et implants : la valeur utilisée pour les prérequis"
                >
                  Base
                </th>
                <th
                  scope="col"
                  className={styles.columnName}
                  title="Équipement, kits et drogue"
                >
                  Bonus
                </th>
                <th scope="col" className={styles.columnName}>
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {group.lines.map((line) => {
                const change = changes[line.stat];
                return (
                  <tr
                    key={line.stat}
                    className={styles.line}
                    data-empty={line.total === 0 || undefined}
                    {...changeAttributes(change)}
                  >
                    <th
                      scope="row"
                      className={styles.label}
                      title={
                        line.label === line.fullLabel
                          ? undefined
                          : line.fullLabel
                      }
                    >
                      {line.label}
                      {change ? (
                        <span
                          key={change.id}
                          className={styles.delta}
                          aria-hidden="true"
                        >
                          {formatBonus(change.delta)}
                        </span>
                      ) : null}
                    </th>
                    <td className={styles.base}>{line.base}</td>
                    <td className={styles.bonus} data-sign={signOf(line.bonus)}>
                      {formatBonus(line.bonus)}
                    </td>
                    <td className={styles.total}>{line.total}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ))}
      </div>
    </div>
  );
};
