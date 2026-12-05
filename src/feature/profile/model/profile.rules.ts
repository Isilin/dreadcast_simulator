import { type Gender, type Race, type RaceType } from './profile.types';

import { formatStatChange, StatValues, type Stat } from '@/domain';

export const findRaceStats = (
  races: Race[] | undefined,
  raceType: RaceType,
): Race | undefined => races?.find((race) => race.type === raceType);

/**
 * Race names as players read them. The race type itself stays the value the
 * API and the saved builds use.
 */
const RACE_LABELS: Partial<Record<RaceType, string>> = {
  Androide: 'Androïde',
};

export const formatRace = (race: RaceType | string): string =>
  RACE_LABELS[race as RaceType] ?? race;

/** Same words in the workbench, the Communauté filters and the sheets. */
export const GENDER_LABELS: Record<Gender, string> = {
  male: 'Mâle',
  female: 'Femelle',
};

/** What a race is compared on: the stats every race sets. */
const RACE_TRAIT_STATS: readonly Stat[] = [
  'strength',
  'agility',
  'robustness',
  'perception',
  'stealth',
  'computing',
  'medicine',
  'engineering',
  'health',
  'stamina',
];

export interface RaceTrait {
  stat: Stat;
  /** Short French tag, e.g. "FOR". */
  tag: string;
  label: string;
  delta: number;
  /** Signed, e.g. "+50" or "−40". */
  change: string;
}

/**
 * How a race differs from the reference one (the human): the largest gaps
 * first, at most `limit`. Empty for the reference itself.
 */
export const describeRaceTraits = (
  race: Race,
  reference: Race | undefined,
  limit = 4,
): RaceTrait[] => {
  if (!reference) return [];
  return RACE_TRAIT_STATS.map((stat) => ({
    stat,
    delta: (race[stat] ?? 0) - (reference[stat] ?? 0),
  }))
    .filter(({ delta }) => delta !== 0)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, limit)
    .map(({ stat, delta }) => ({
      stat,
      tag: StatValues[stat].tag,
      label: StatValues[stat].label,
      delta,
      change: formatStatChange(stat, delta),
    }));
};
