import { useState } from 'react';

import { useStatChanges, useStatSheet, type StatChange } from '../../model';
import styles from './StatSheet.module.css';

import { formatStatChange, formatStatValue } from '@/domain';
import { countOf } from '@/utils/french';

interface StatSheetProps {
  /** Build on screen: opening another one is not an edit to highlight. */
  buildKey?: string;
}

const signOf = (value: number) =>
  value > 0 ? 'positive' : value < 0 ? 'negative' : undefined;

interface SheetLine {
  base: number;
  bonus: number;
  total: number;
}

/** Nothing from the race, the implants nor the equipment. */
const isZeroLine = (line: SheetLine) =>
  line.base === 0 && line.bonus === 0 && line.total === 0;

const zeroCountOf = (lines: SheetLine[]) => lines.filter(isZeroLine).length;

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
 * by an edit shows its difference for a moment. Lines at zero with nothing
 * to explain them fold into one row, as "Aucun bonus" does elsewhere.
 */
export const StatSheet = ({ buildKey }: StatSheetProps) => {
  const groups = useStatSheet();
  const { changes, announcement } = useStatChanges(groups, buildKey);
  const [showsZeros, setShowsZeros] = useState(false);

  return (
    <div className={styles.container}>
      <p className="visuallyHidden" aria-live="polite">
        {announcement}
      </p>
      <div className={styles.sheet}>
        {groups.map((group) => {
          // Every line folded: the column names would head nothing, and
          // the group name takes the whole row.
          const isFolded =
            !showsZeros &&
            group.lines.every(
              (line) => isZeroLine(line) && !changes[line.stat],
            );
          return (
            <table key={group.id} className={styles.group}>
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
                {group.lines.map((line) => {
                  const change = changes[line.stat];
                  if (!showsZeros && isZeroLine(line) && !change) return null;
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
                            {formatStatChange(line.stat, change.delta)}
                          </span>
                        ) : null}
                      </th>
                      <td className={styles.base}>
                        {formatStatValue(line.stat, line.base)}
                      </td>
                      <td
                        className={styles.bonus}
                        data-sign={signOf(line.bonus)}
                      >
                        {formatStatChange(line.stat, line.bonus)}
                      </td>
                      <td className={styles.total}>
                        {formatStatValue(line.stat, line.total)}
                      </td>
                    </tr>
                  );
                })}
                {zeroCountOf(group.lines) > 0 ? (
                  <tr className={styles.zeros}>
                    <td colSpan={4}>
                      <button
                        type="button"
                        className={styles.zerosToggle}
                        aria-expanded={showsZeros}
                        onClick={() => setShowsZeros((shows) => !shows)}
                      >
                        {showsZeros
                          ? 'Replier les lignes à 0'
                          : zeroCountOf(group.lines) === group.lines.length
                            ? `Aucun bonus (${group.lines.length} lignes à 0)`
                            : `${countOf(zeroCountOf(group.lines), 'autre')} à 0`}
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
