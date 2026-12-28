import { isFightStat } from './fight.rules';
import { isDerivedStat, type SheetStat } from './sheet-stat.rules';
import type { StatSheetGroup } from './stat-sheet.rules';

import type { Stat } from '@/domain';

export type StatTotals = Partial<Record<SheetStat, number>>;

/** Change of a stat still on screen: what moved since the edit burst began. */
export interface StatChange {
  delta: number;
  /** Bumped on every edit: restarts the highlight of the line. */
  id: number;
  /** Time (performance.now) the highlight fades out. */
  expiresAt: number;
}

export type StatChanges = Partial<Record<SheetStat, StatChange>>;

export const totalsOf = (groups: StatSheetGroup[]): StatTotals =>
  Object.fromEntries(
    groups.flatMap(({ lines }) =>
      lines.map(({ stat, total }) => [stat, total]),
    ),
  );

/** Rates are decimals: without the float noise, 0.3 − 0.1 − 0.2 is zero. */
const clean = (delta: number): number => Math.round(delta * 1e6) / 1e6;

/** Stats whose total moved, with the signed difference. */
export const diffTotals = (
  previous: StatTotals,
  next: StatTotals,
): StatTotals =>
  Object.fromEntries(
    (Object.keys(next) as SheetStat[])
      .filter(
        (stat) => previous[stat] !== undefined && previous[stat] !== next[stat],
      )
      .map((stat) => [stat, clean((next[stat] ?? 0) - (previous[stat] ?? 0))]),
  );

/** Adds two sets of differences; a stat back to where it was disappears. */
export const addDiffs = (current: StatTotals, diff: StatTotals): StatTotals => {
  const sum: StatTotals = { ...current };
  (Object.keys(diff) as SheetStat[]).forEach((stat) => {
    const delta = clean((sum[stat] ?? 0) + (diff[stat] ?? 0));
    if (delta === 0) {
      delete sum[stat];
    } else {
      sum[stat] = delta;
    }
  });
  return sum;
};

/**
 * Changes on screen after an edit: a stat already highlighted keeps adding
 * up (three clicks on an implant show one +12), and its highlight restarts.
 */
export const mergeChanges = (
  current: StatChanges,
  diff: StatTotals,
  { id, expiresAt }: Pick<StatChange, 'id' | 'expiresAt'>,
): StatChanges => {
  const merged: StatChanges = { ...current };
  (Object.keys(diff) as SheetStat[]).forEach((stat) => {
    const delta = clean((merged[stat]?.delta ?? 0) + (diff[stat] ?? 0));
    if (delta === 0) {
      delete merged[stat];
    } else {
      merged[stat] = { delta, id, expiresAt };
    }
  });
  return merged;
};

/** Changes still on screen at `now`. */
export const pruneChanges = (current: StatChanges, now: number): StatChanges =>
  Object.fromEntries(
    Object.entries(current).filter(([, change]) => change.expiresAt > now),
  );

const MAX_ANNOUNCED = 4;

/**
 * Spoken summary of an edit for screen readers: "Force 118, plus 8 ;
 * Résistance 95, moins 5". Without the fight stats: they follow from the
 * attributes, already spoken.
 */
export const describeChanges = (
  diff: StatTotals,
  groups: StatSheetGroup[],
): string => {
  const lines = groups
    .flatMap(({ lines: groupLines }) => groupLines)
    .filter(({ stat }) => diff[stat] !== undefined && !isFightStat(stat));
  const spoken = lines
    .slice(0, MAX_ANNOUNCED)
    .map(({ stat, fullLabel, total }) => {
      const delta = diff[stat] ?? 0;
      return `${fullLabel} ${total}, ${delta > 0 ? 'plus' : 'moins'} ${Math.abs(delta)}`;
    });
  const others = lines.length - spoken.length;
  if (others > 0) {
    spoken.push(
      `et ${others} autre${others > 1 ? 's' : ''} statistique${others > 1 ? 's' : ''}`,
    );
  }
  return spoken.join(' ; ');
};

export interface StatImpactEntry {
  stat: Stat;
  shortLabel: string;
  fullLabel: string;
  delta: number;
}

/** Stats an edit moved, without those that follow from an attribute. */
export const countChangedStats = (diff: StatTotals): number =>
  (Object.keys(diff) as SheetStat[]).filter((stat) => !isDerivedStat(stat))
    .length;

/**
 * The biggest moves of one edit, for a one-line readout: largest first,
 * attributes before combat bonuses on a tie, at most `max`.
 */
export const summarizeImpact = (
  diff: StatTotals,
  groups: StatSheetGroup[],
  max = 4,
): StatImpactEntry[] =>
  groups
    .flatMap(({ lines }) => lines)
    .flatMap(({ stat, shortLabel, fullLabel }) => {
      const delta = diff[stat] ?? 0;
      return delta === 0 || isDerivedStat(stat)
        ? []
        : [{ stat, shortLabel, fullLabel, delta }];
    })
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, max);
