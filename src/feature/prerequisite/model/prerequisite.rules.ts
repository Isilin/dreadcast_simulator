import type { Prerequisite, PrerequisiteContext } from './prerequisite.types';

import { StatValues, type Stat } from '@/domain';
import { formatRace } from '@/feature/profile';
import { createEmptyStats } from '@/utils/stats';

/**
 * Stats a prerequisite is checked against: race plus implants, without the
 * equipment, the kits or the drug.
 */
export const computePureStats = (
  raceStats: Partial<Record<Stat, number>> | undefined,
  implantsEffects: Record<Stat, number>,
): Record<Stat, number> => {
  const stats = createEmptyStats();
  (Object.keys(stats) as Stat[]).forEach((stat) => {
    stats[stat] = (raceStats?.[stat] ?? 0) + (implantsEffects[stat] ?? 0);
  });
  return stats;
};

export const isPrerequisiteMet = (
  prerequisite: Prerequisite,
  context: PrerequisiteContext,
): boolean => {
  switch (prerequisite.kind) {
    case 'stat':
      return context.pureStats[prerequisite.property] >= prerequisite.value;
    case 'title':
      return context.titles.includes(prerequisite.titleId);
    case 'implant':
      return (context.implants[prerequisite.implant] ?? 0) >= 1;
    case 'race':
      return prerequisite.races.includes(context.race);
  }
};

export const findUnmetPrerequisites = (
  prerequisites: Prerequisite[] | undefined,
  context: PrerequisiteContext,
): Prerequisite[] =>
  (prerequisites ?? []).filter(
    (prerequisite) => !isPrerequisiteMet(prerequisite, context),
  );

export const arePrerequisitesMet = (
  prerequisites: Prerequisite[] | undefined,
  context: PrerequisiteContext,
): boolean => findUnmetPrerequisites(prerequisites, context).length === 0;

/**
 * Human readable prerequisite, with the current value of a stat, e.g.
 * "Agilité 50 (actuel 32)".
 */
export const formatPrerequisite = (
  prerequisite: Prerequisite,
  context: PrerequisiteContext,
  titleNames: Record<string, string>,
): string => {
  switch (prerequisite.kind) {
    case 'stat':
      // "base": race and implants, the value the game checks (the stat sheet
      // shows the same base next to the total).
      return `${StatValues[prerequisite.property].label} ${context.pureStats[prerequisite.property]}/${prerequisite.value} (base)`;
    case 'title':
      return `Titre : ${titleNames[prerequisite.titleId] ?? prerequisite.titleId}`;
    case 'implant':
      return `Implant : ${prerequisite.implant} (non installé)`;
    case 'race':
      return `Race : ${prerequisite.races.map(formatRace).join(' ou ')}`;
  }
};

/**
 * The short form, for a catalogue card where a tooltip is out of reach of a
 * thumb: "AGI 100/120 (base)", "titre Libérateur", "implant Enragé", "Gnoll
 * ou Kobold". With the base stats, a stat says where the character stands:
 * only the base counts, the equipment worn does not help.
 */
export const formatPrerequisiteShort = (
  prerequisite: Prerequisite,
  titleNames: Record<string, string>,
  pureStats?: PrerequisiteContext['pureStats'],
): string => {
  switch (prerequisite.kind) {
    case 'stat':
      return pureStats
        ? `${StatValues[prerequisite.property].tag} ${pureStats[prerequisite.property]}/${prerequisite.value} (base)`
        : `${StatValues[prerequisite.property].tag} ${prerequisite.value}`;
    case 'title':
      return `titre ${titleNames[prerequisite.titleId] ?? prerequisite.titleId}`;
    case 'implant':
      return `implant ${prerequisite.implant}`;
    case 'race':
      return prerequisite.races.map(formatRace).join(' ou ');
  }
};

/** Stable React key of a prerequisite. */
export const prerequisiteKey = (prerequisite: Prerequisite): string => {
  switch (prerequisite.kind) {
    case 'stat':
      return `stat-${prerequisite.property}`;
    case 'title':
      return `title-${prerequisite.titleId}`;
    case 'implant':
      return `implant-${prerequisite.implant}`;
    case 'race':
      return 'race';
  }
};
