import {
  computeDiveCpu,
  computeDiveStorage,
  DiveStatValues,
  isDiveStat,
  type DiveStat,
  type SheetStat,
} from './dive.rules';

import {
  formatStatChange,
  formatStatValue,
  StatValues,
  type Stat,
} from '@/domain';
import { countOf } from '@/utils/french';

export type StatGroupId = 'attributes' | 'vitality' | 'combat' | 'dive';

interface StatGroupDefinition {
  id: StatGroupId;
  label: string;
  stats: readonly Stat[];
}

/** The order the sheet reads in: what the character is, then what it does. */
export const STAT_GROUPS = [
  {
    id: 'attributes',
    label: 'Attributs',
    stats: [
      'strength',
      'agility',
      'robustness',
      'perception',
      'stealth',
      'computing',
      'medicine',
      'engineering',
    ],
  },
  {
    id: 'vitality',
    // Not "Vitalité": its Vitesse line read as VIT for vitalité.
    label: 'Condition',
    stats: ['health', 'stamina', 'integrity', 'speed', 'initiative'],
  },
  {
    id: 'combat',
    // Bonuses from items, kits and drug: the weapon's own damage is not one
    // of these lines, and "Dégâts au CaC 0" with a mace read as no damage.
    label: 'Bonus de combat',
    stats: [
      'cacDamage',
      'criticalCacChance',
      'criticalCacDamage',
      'hitDamages',
      'criticalHitDamage',
      'hitRating',
      'raceDamage',
      'teamHeal',
    ],
  },
] as const satisfies readonly StatGroupDefinition[];

/** Shorter names where the domain one does not fit a sheet row. */
const SHEET_LABELS: Partial<Record<Stat, string>> = {
  criticalCacChance: 'Chance de critique CaC',
  criticalCacDamage: 'Dégâts critiques CaC',
  criticalHitDamage: 'Dégâts critiques Tir',
  raceDamage: 'Dégâts autres races',
};

/** Name of a stat on a sheet row: the shorter one where it exists. */
export const getStatSheetLabel = (stat: Stat): string =>
  SHEET_LABELS[stat] ?? StatValues[stat].label;

export interface StatLine {
  stat: SheetStat;
  /** Name shown in the row. */
  label: string;
  /** Name of the domain, for tooltips and assistive technologies. */
  fullLabel: string;
  /** The stat's tag, as on the chips: FOR, AGI… or "CRIT CAC". */
  shortLabel: string;
  /** Race and implants: the "pure" value the prerequisites are checked on. */
  base: number;
  /** Items, kits and drug, minus the two-handed penalty. */
  bonus: number;
  total: number;
  /** How the value is worked out, when the name alone does not say it. */
  hint?: string;
  /** Matters to the specialization of the build: the others start folded. */
  isRelevant: boolean;
}

const DIVE_LABELS: Record<
  DiveStat,
  Pick<StatLine, 'label' | 'fullLabel' | 'shortLabel' | 'hint'>
> = {
  diveStorage: {
    label: 'Stockage',
    fullLabel: 'Classes de stockage en plongée',
    shortLabel: 'STOCK',
    hint: 'Classes en plus à embarquer en plongée, selon l’informatique totale (équipement, kits et drogue compris)',
  },
  diveCpu: {
    label: 'CPU',
    fullLabel: 'Classes actives en plongée',
    shortLabel: 'CPU',
    hint: 'Classes en plus actives en même temps en plongée, selon l’informatique de base (race et implants)',
  },
};

export interface StatSheetGroup {
  id: StatGroupId;
  label: string;
  lines: StatLine[];
}

/**
 * Base value of every stat: race and implants, plus the base stamina and
 * speed every character starts with.
 */
export const computeBaseStats = (
  raceStats: Partial<Record<Stat, number>> | undefined,
  implantsEffects: Partial<Record<Stat, number>>,
  baseStamina: number,
  baseSpeed = 0,
): Record<Stat, number> =>
  Object.fromEntries(
    (Object.keys(StatValues) as Stat[]).map((stat) => [
      stat,
      (raceStats?.[stat] ?? 0) +
        (implantsEffects[stat] ?? 0) +
        (stat === 'stamina' ? baseStamina : 0) +
        (stat === 'speed' ? baseSpeed : 0),
    ]),
  ) as Record<Stat, number>;

/**
 * Dive lines. The storage follows the total computing, so the equipment can
 * raise it above its base; the CPU follows the natural one and has no bonus.
 */
const buildDiveLines = (
  totals: Record<Stat, number>,
  bases: Record<Stat, number>,
): Omit<StatLine, 'isRelevant'>[] => {
  const cpu = computeDiveCpu(bases.computing);
  const values: Record<DiveStat, { base: number; total: number }> = {
    diveStorage: {
      base: computeDiveStorage(bases.computing),
      total: computeDiveStorage(totals.computing),
    },
    diveCpu: { base: cpu, total: cpu },
  };
  return DiveStatValues.map((stat) => ({
    stat,
    ...DIVE_LABELS[stat],
    ...values[stat],
    bonus: values[stat].total - values[stat].base,
  }));
};

/**
 * Final stats split into groups, each line with its base and its bonus.
 * `littleUsed` are the stats that do not matter to this build.
 */
export const buildStatSheet = (
  totals: Record<Stat, number>,
  bases: Record<Stat, number>,
  littleUsed: ReadonlySet<SheetStat> = new Set(),
): StatSheetGroup[] => {
  const groups: Array<{
    id: StatGroupId;
    label: string;
    lines: Omit<StatLine, 'isRelevant'>[];
  }> = [
    ...STAT_GROUPS.map(({ id, label, stats }) => ({
      id,
      label,
      lines: stats.map((stat) => ({
        stat,
        label: getStatSheetLabel(stat),
        fullLabel: StatValues[stat].label,
        shortLabel: StatValues[stat].tag,
        base: bases[stat],
        bonus: totals[stat] - bases[stat],
        total: totals[stat],
      })),
    })),
    { id: 'dive', label: 'Plongée', lines: buildDiveLines(totals, bases) },
  ];

  return groups.map((group) => ({
    ...group,
    lines: group.lines.map((line) => ({
      ...line,
      isRelevant: !littleUsed.has(line.stat),
    })),
  }));
};

/** Nothing from the race, the implants nor the equipment. */
export const isZeroLine = ({
  base,
  bonus,
  total,
}: Pick<StatLine, 'base' | 'bonus' | 'total'>): boolean =>
  base === 0 && bonus === 0 && total === 0;

/**
 * Lines folded by default: of little use to the build, or at zero. A diver
 * still reads its zeros: "CPU 0" says the natural computing is short.
 */
export const isFoldableLine = (line: StatLine): boolean =>
  !line.isRelevant || (isZeroLine(line) && !isDiveStat(line.stat));

/** What the button of the folded lines says, before they are opened. */
export const describeFoldedLines = (lines: StatLine[]): string => {
  const folded = lines.filter(isFoldableLine);
  const isWholeGroup = folded.length === lines.length;
  const count = countOf(folded.length, isWholeGroup ? 'ligne' : 'autre');
  if (!folded.every(isZeroLine)) {
    return `${count} peu ${folded.length > 1 ? 'utiles' : 'utile'} à ce build`;
  }
  // The dive has classes, not bonuses.
  return isWholeGroup && !folded.some(({ stat }) => isDiveStat(stat))
    ? `Aucun bonus (${count} à 0)`
    : `${count} à 0`;
};

/** Dive stats are counts, written like the skill they come from. */
const formatKeyOf = (stat: SheetStat): Stat =>
  isDiveStat(stat) ? 'computing' : stat;

export const formatSheetValue = (stat: SheetStat, value: number): string =>
  formatStatValue(formatKeyOf(stat), value);

export const formatSheetChange = (stat: SheetStat, value: number): string =>
  formatStatChange(formatKeyOf(stat), value);
