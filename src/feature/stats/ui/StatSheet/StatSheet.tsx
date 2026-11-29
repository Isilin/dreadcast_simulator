import { formatBonus, useStatSheet } from '../../model';
import styles from './StatSheet.module.css';

const signOf = (value: number) =>
  value > 0 ? 'positive' : value < 0 ? 'negative' : undefined;

/**
 * Full stat sheet: one table per group, each line with its base (race and
 * implants), its bonus (equipment, kits, drug) and its total.
 */
export const StatSheet = () => {
  const groups = useStatSheet();

  return (
    <div className={styles.container}>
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
              {group.lines.map((line) => (
                <tr
                  key={line.stat}
                  className={styles.line}
                  data-empty={line.total === 0 || undefined}
                >
                  <th
                    scope="row"
                    className={styles.label}
                    title={
                      line.label === line.fullLabel ? undefined : line.fullLabel
                    }
                  >
                    {line.label}
                  </th>
                  <td className={styles.base}>{line.base}</td>
                  <td className={styles.bonus} data-sign={signOf(line.bonus)}>
                    {formatBonus(line.bonus)}
                  </td>
                  <td className={styles.total}>{line.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>
    </div>
  );
};
