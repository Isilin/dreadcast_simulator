import { StatValues, type Stat } from '@/domain';

export type StatGroupId = 'attributes' | 'vitality' | 'combat';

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
    stats: [
      'health',
      'stamina',
      'integrity',
      'speed',
      'initiative',
      'armor',
    ],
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
  stat: Stat;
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
}

export interface StatSheetGroup {
  id: StatGroupId;
  label: string;
  lines: StatLine[];
}

/**
 * Base value of every stat: race and implants, plus the base health and
 * stamina every character starts with.
 */
export const computeBaseStats = (
  raceStats: Partial<Record<Stat, number>> | undefined,
  implantsEffects: Partial<Record<Stat, number>>,
  baseHealthStamina: number,
  baseSpeed = 0,
): Record<Stat, number> =>
  Object.fromEntries(
    (Object.keys(StatValues) as Stat[]).map((stat) => [
      stat,
      (raceStats?.[stat] ?? 0) +
        (implantsEffects[stat] ?? 0) +
        (stat === 'health' || stat === 'stamina' ? baseHealthStamina : 0) +
        (stat === 'speed' ? baseSpeed : 0),
    ]),
  ) as Record<Stat, number>;

/** Final stats split into groups, each line with its base and its bonus. */
export const buildStatSheet = (
  totals: Record<Stat, number>,
  bases: Record<Stat, number>,
): StatSheetGroup[] =>
  STAT_GROUPS.map(({ id, label, stats }) => ({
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
  }));
