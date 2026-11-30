import { type Gender, type Race, type RaceType } from './profile.types';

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
