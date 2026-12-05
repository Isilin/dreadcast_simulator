import { type Implant } from './implant.types';

import { formatStatChange, StatValues, type Stat } from '@/domain';
import { createEmptyStats } from '@/utils/stats';

/**
 * Maximum number of implants allowed
 */
export const MAX_IMPLANTS = 58;

/**
 * Computes the total number of implants installed
 */
export const computeImplantsCount = (state: Record<string, number>): number =>
  Object.entries(state).reduce((acc, [, value]) => acc + value, 0);

/**
 * Bonus of an implant on each of its attributes at a level (not cumulative:
 * the value of the level is the whole bonus). 0 when not installed.
 */
export const computeImplantLevelValue = (
  implant: Pick<Implant, 'valuePerLevel'>,
  level: number,
): number => (level > 0 ? (implant.valuePerLevel[level - 1] ?? 0) : 0);

/**
 * Computes the total effects from all active implants
 */
export const computeImplantsEffects = (
  state: Record<string, number>,
  implants: Implant[] | undefined,
): Record<Stat, number> => {
  const stats = createEmptyStats();

  if (!implants) return stats;

  implants.forEach((implant) => {
    const value = computeImplantLevelValue(implant, state[implant.name] ?? 0);
    if (value === 0) return;

    implant.attributes.forEach((stat) => {
      stats[stat] += value;
    });
  });

  return stats;
};

/**
 * Highest level an implant can reach without exceeding the level max of the
 * implant nor the total implant limit.
 */
export const computeImplantLevelCap = (
  state: Record<string, number>,
  implant: Pick<Implant, 'name' | 'levelMax'>,
): number => {
  const current = state[implant.name] ?? 0;
  const remaining = MAX_IMPLANTS - computeImplantsCount(state);
  return Math.max(current, Math.min(implant.levelMax, current + remaining));
};

/** The implant changes at least one stat the simulator computes. */
export const hasStatEffects = (
  implant: Pick<Implant, 'attributes' | 'valuePerLevel'>,
): boolean =>
  implant.attributes.length > 0 &&
  implant.valuePerLevel.some((value) => value !== 0);

/**
 * One line under the implant's name, readable without a hover: the stats it
 * boosts and its bonus now ("FOR, RES · +8"), or what level 1 would give
 * ("FOR, RES · niv. 1 : +4"); "non simulé" for an effect outside the stats.
 */
export const describeImplantEffect = (
  implant: Pick<Implant, 'attributes' | 'valuePerLevel'>,
  level: number,
): string => {
  if (!hasStatEffects(implant)) return 'Effet non simulé';
  // Rates read as percentages (+0,5 %), counts as counts (+8).
  const formatSigned = (value: number) =>
    formatStatChange(implant.attributes[0], value) || '0';

  const tags = implant.attributes
    .map((stat) => StatValues[stat].tag)
    .join(', ');
  return level > 0
    ? `${tags} · ${formatSigned(computeImplantLevelValue(implant, level))}`
    : `${tags} · niv. 1 : ${formatSigned(computeImplantLevelValue(implant, 1))}`;
};

export interface ImplantFilters {
  /** Part of the name, or of a stat it boosts ("FOR", "force"). */
  query: string;
  /** Only the implants boosting this stat. */
  stat: Stat | null;
  installedOnly: boolean;
}

export const EMPTY_IMPLANT_FILTERS: ImplantFilters = {
  query: '',
  stat: null,
  installedOnly: false,
};

/** Stats boosted by at least one implant, in the StatValues order. */
export const getImplantStats = (implants: Implant[]): Stat[] =>
  (Object.keys(StatValues) as Stat[]).filter((stat) =>
    implants.some(
      (implant) => hasStatEffects(implant) && implant.attributes.includes(stat),
    ),
  );

/**
 * The implants a search and the filters keep, those the simulator computes
 * first: an effect it does not simulate is no reason to scroll past it.
 */
export const filterImplants = (
  implants: Implant[],
  filters: ImplantFilters,
  levels: Record<string, number>,
): Implant[] => {
  const query = filters.query.trim().toLocaleLowerCase();
  const kept = implants.filter((implant) => {
    if (filters.installedOnly && !(levels[implant.name] > 0)) return false;
    if (filters.stat && !implant.attributes.includes(filters.stat))
      return false;
    if (!query) return true;
    return (
      implant.name.toLocaleLowerCase().includes(query) ||
      implant.attributes.some(
        (stat) =>
          // "for" is FOR, not the "for" of Informatique.
          StatValues[stat].tag.toLocaleLowerCase() === query ||
          StatValues[stat].label.toLocaleLowerCase().startsWith(query),
      )
    );
  });
  return [
    ...kept.filter((implant) => hasStatEffects(implant)),
    ...kept.filter((implant) => !hasStatEffects(implant)),
  ];
};
