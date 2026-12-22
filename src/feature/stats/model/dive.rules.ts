import type { Stat } from '@/domain';

/**
 * Stats of a dive. They follow from the computing skill: no item gives them,
 * so they are not stats of the domain (filters, catalogue, publications).
 */
export const DiveStatValues = ['diveStorage', 'diveCpu'] as const;
export type DiveStat = (typeof DiveStatValues)[number];

/** Everything a line of the stat sheet can show. */
export type SheetStat = Stat | DiveStat;

export const isDiveStat = (stat: SheetStat): stat is DiveStat =>
  (DiveStatValues as readonly SheetStat[]).includes(stat);

interface DiveTier {
  /** Lowest computing skill of the tier. */
  from: number;
  classes: number;
}

/*
 * The scales of the game overlap on two values: 500 (9 or 10 classes of
 * storage) and 258 (3 or 4 active classes). Both count as the lower tier, so
 * that a build is never promised a class it may not get.
 */

/** Additional classes to carry, on the total computing (equipment included). */
const STORAGE_TIERS: readonly DiveTier[] = [
  { from: 150, classes: 3 },
  { from: 201, classes: 4 },
  { from: 251, classes: 5 },
  { from: 301, classes: 6 },
  { from: 351, classes: 7 },
  { from: 401, classes: 8 },
  { from: 451, classes: 9 },
  { from: 501, classes: 10 },
];

/** Additional classes active at once, on the natural computing (race and implants). */
const CPU_TIERS: readonly DiveTier[] = [
  { from: 150, classes: 1 },
  { from: 180, classes: 2 },
  { from: 225, classes: 3 },
  { from: 259, classes: 4 },
];

const classesAt = (tiers: readonly DiveTier[], computing: number): number =>
  tiers.filter(({ from }) => computing >= from).at(-1)?.classes ?? 0;

export const computeDiveStorage = (totalComputing: number): number =>
  classesAt(STORAGE_TIERS, totalComputing);

export const computeDiveCpu = (naturalComputing: number): number =>
  classesAt(CPU_TIERS, naturalComputing);
