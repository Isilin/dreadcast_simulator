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
    label: 'Vitalité',
    stats: ['health', 'stamina', 'integrity', 'speed'],
  },
  {
    id: 'combat',
    label: 'Combat',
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
  integrity: 'État max',
  criticalCacChance: 'Chance de critique CaC',
  criticalCacDamage: 'Dégâts critiques CaC',
  criticalHitDamage: 'Dégâts critiques Tir',
  raceDamage: 'Dégâts autres races',
};

export interface StatLine {
  stat: Stat;
  /** Name shown in the row. */
  label: string;
  /** Name of the domain, for tooltips and assistive technologies. */
  fullLabel: string;
  /** Short code (FOR, AGI…) for the compact readout. */
  tag: string;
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
): Record<Stat, number> =>
  Object.fromEntries(
    (Object.keys(StatValues) as Stat[]).map((stat) => [
      stat,
      (raceStats?.[stat] ?? 0) +
        (implantsEffects[stat] ?? 0) +
        (stat === 'health' || stat === 'stamina' ? baseHealthStamina : 0),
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
      label: SHEET_LABELS[stat] ?? StatValues[stat].label,
      fullLabel: StatValues[stat].label,
      tag: StatValues[stat].tag,
      base: bases[stat],
      bonus: totals[stat] - bases[stat],
      total: totals[stat],
    })),
  }));

/** Signed bonus with a true minus sign; nothing when it is zero. */
export const formatBonus = (bonus: number): string => {
  if (bonus === 0) return '';
  return bonus > 0 ? `+${bonus}` : `−${Math.abs(bonus)}`;
};
