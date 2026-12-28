import { useState } from 'react';

import {
  describeFoldedLines,
  formatDamageRange,
  formatSheetChange,
  formatSheetValue,
  isFoldableLine,
  isZeroLine,
  showsItsChange,
  useDamageLines,
  useStatChanges,
  useStatSheet,
  type StatChange,
  type StatGroupId,
} from '../../model';
import styles from './StatSheet.module.css';

import { formatDamageBonus } from '@/feature/kit';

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
 * by an edit shows its difference for a moment. Lines at zero, and those that
 * do not matter to the kind of build, fold into one row per group. The fight
 * opens with the damage ranges of the weapons held.
 */
export const StatSheet = ({ buildKey }: StatSheetProps) => {
  const groups = useStatSheet();
  const damageLines = useDamageLines();
  const { changes, announcement } = useStatChanges(groups, buildKey);
  const [openGroups, setOpenGroups] = useState<readonly StatGroupId[]>([]);
  const toggleGroup = (id: StatGroupId) =>
    setOpenGroups((open) =>
      open.includes(id) ? open.filter((group) => group !== id) : [...open, id],
    );

  return (
    <div className={styles.container}>
      <p className="visuallyHidden" aria-live="polite">
        {announcement}
      </p>
      <div className={styles.sheet}>
        {groups.map((group) => {
          const isOpen = openGroups.includes(group.id);
          const damage = group.id === 'fight' ? damageLines : [];
          const foldable = group.lines.filter(isFoldableLine);
          const visible = group.lines.filter(
            (line) =>
              isOpen ||
              !isFoldableLine(line) ||
              (changes[line.stat] && showsItsChange(line)),
          );
          // Every line folded: the column names would head nothing, and
          // the group name takes the whole row.
          const isFolded = visible.length === 0 && damage.length === 0;
          return (
            <table
              key={group.id}
              className={styles.group}
              data-group={group.id}
            >
              <thead>
                <tr>
                  <th
                    scope="col"
                    className={styles.groupName}
                    colSpan={isFolded ? 4 : undefined}
                  >
                    {group.label}
                  </th>
                  {isFolded ? null : (
                    <>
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
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {damage.map((line) => (
                  <tr key={line.id} className={styles.line}>
                    <th
                      scope="row"
                      className={styles.label}
                      title={`${line.fullLabel} (${line.hint})`}
                    >
                      {line.label}
                    </th>
                    <td className={styles.base}>
                      {formatDamageRange(line.base)}
                    </td>
                    <td className={styles.bonus} data-sign={signOf(line.bonus)}>
                      {line.bonus === 0 ? '' : formatDamageBonus(line.bonus)}
                    </td>
                    <td className={styles.total}>
                      {formatDamageRange(line.total)}
                    </td>
                  </tr>
                ))}
                {visible.map((line) => {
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
                          line.hint ??
                          (line.label === line.fullLabel
                            ? undefined
                            : line.fullLabel)
                        }
                      >
                        {line.label}
                        {change ? (
                          <span
                            key={change.id}
                            className={styles.delta}
                            aria-hidden="true"
                          >
                            {formatSheetChange(line.stat, change.delta)}
                          </span>
                        ) : null}
                      </th>
                      <td className={styles.base}>
                        {formatSheetValue(line.stat, line.base)}
                      </td>
                      <td
                        className={styles.bonus}
                        data-sign={signOf(line.bonus)}
                      >
                        {formatSheetChange(line.stat, line.bonus)}
                      </td>
                      <td className={styles.total}>
                        {formatSheetValue(line.stat, line.total)}
                      </td>
                    </tr>
                  );
                })}
                {foldable.length > 0 ? (
                  <tr className={styles.folded}>
                    <td colSpan={4}>
                      <button
                        type="button"
                        className={styles.foldedToggle}
                        aria-expanded={isOpen}
                        onClick={() => toggleGroup(group.id)}
                      >
                        {isOpen
                          ? foldable.every(isZeroLine)
                            ? 'Replier les lignes à 0'
                            : 'Replier les lignes peu utiles'
                          : describeFoldedLines(group.lines)}
                      </button>
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          );
        })}
      </div>
    </div>
  );
};
