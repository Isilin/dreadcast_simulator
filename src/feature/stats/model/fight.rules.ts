import { formatStatValue, type Stat } from '@/domain';

/**
 * Fight stats worked out from the attributes. Like the dive ones, no item
 * gives them: they are not stats of the domain, and they are not the combat
 * bonuses either (`cacDamage` and the like), which the equipment carries.
 *
 * The game also has damage per hand, accuracy and a dodge score: their
 * formulas are not known yet.
 */
export const FightStatValues = [
  'meleeAbsorption',
  'shotAbsorption',
  'meleeCritical',
  'shotCritical',
  'criticalChance',
] as const;
export type FightStat = (typeof FightStatValues)[number];

export const isFightStat = (stat: string): stat is FightStat =>
  (FightStatValues as readonly string[]).includes(stat);

/** Attribute each fight stat follows, and what one point of it is worth. */
const FORMULAS: Record<FightStat, { from: Stat; perThousand: number }> = {
  meleeAbsorption: { from: 'robustness', perThousand: 160 },
  shotAbsorption: { from: 'robustness', perThousand: 230 },
  meleeCritical: { from: 'strength', perThousand: 10 },
  shotCritical: { from: 'perception', perThousand: 9 },
  criticalChance: { from: 'agility', perThousand: 55 },
};

/** To one decimal, a 5 in the hundredths going up, as the game does. */
export const roundToTenth = (value: number): number =>
  Math.round(value * 10) / 10;

/**
 * A fight stat as the game shows it: a percentage (16 is 16 %), or the
 * multiplier of a critical hit. Coefficients are kept as integers, so that
 * no float noise moves a value across the rounding.
 */
export const computeFightStat = (
  stat: FightStat,
  attributes: Record<Stat, number>,
): number => {
  const { from, perThousand } = FORMULAS[stat];
  return Math.round((Math.max(0, attributes[from]) * perThousand) / 100) / 10;
};

const MULTIPLIERS: ReadonlySet<FightStat> = new Set<FightStat>([
  'meleeCritical',
  'shotCritical',
]);

/** Written like the counts of the domain; the rates like its own rates. */
const formatNumber = (value: number) => formatStatValue('strength', value);

/** "17,6 %", or "×1,4" for a multiplier. */
export const formatFightValue = (stat: FightStat, value: number): string =>
  MULTIPLIERS.has(stat)
    ? `×${formatNumber(value)}`
    : formatStatValue('cacDamage', value / 100);

/** "+1,6 %", "−0,2" for a multiplier; empty when nothing changes. */
export const formatFightChange = (stat: FightStat, value: number): string => {
  if (value === 0) return '';
  const size = Math.abs(value);
  return `${value > 0 ? '+' : '−'}${
    MULTIPLIERS.has(stat) ? formatNumber(size) : formatFightValue(stat, size)
  }`;
};
