/**
 * Each stat with its tag (the short code of a chip or a cell) and its name.
 * Tags come from the French name: "TOUCHER", never "HR" (hit rating).
 */
export const StatValues = {
  strength: { tag: 'FOR', label: 'Force' },
  agility: { tag: 'AGI', label: 'Agilité' },
  robustness: { tag: 'RES', label: 'Résistance' },
  perception: { tag: 'PER', label: 'Perception' },
  stealth: { tag: 'FUR', label: 'Furtivité' },
  computing: { tag: 'INF', label: 'Informatique' },
  medicine: { tag: 'MED', label: 'Médecine' },
  engineering: { tag: 'ING', label: 'Ingénierie' },
  health: { tag: 'SANT', label: 'Santé' },
  stamina: { tag: 'FORM', label: 'Forme' },
  integrity: { tag: 'ÉTAT', label: 'État max' },
  speed: { tag: 'VIT', label: 'Vitesse' },
  initiative: { tag: 'INIT', label: 'Initiative' },
  armor: { tag: 'ARM', label: 'Armure' },
  raceDamage: { tag: 'RACES', label: 'Dégâts aux autres races' },
  hitRating: { tag: 'TOUCHER', label: 'Score de toucher' },
  teamHeal: { tag: 'SOIN', label: 'Soin équipe' },
  cacDamage: { tag: 'CAC', label: 'Dégâts au CaC' },
  criticalCacChance: {
    tag: 'CRIT CAC',
    label: 'Chance de coup critique au CaC',
  },
  criticalCacDamage: {
    tag: 'DÉG CRIT CAC',
    label: 'Dégâts des coups critiques au CaC',
  },
  hitDamages: { tag: 'TIR', label: 'Dégâts au Tir' },
  criticalHitDamage: {
    tag: 'DÉG CRIT TIR',
    label: 'Dégâts des coups critiques au Tir',
  },
};
export type Stat = keyof typeof StatValues;

/**
 * Combat bonuses are rates, stored as fractions: 0.005 is a 0.5 % chance.
 * Shown as percentages, never as bare decimals.
 */
const PERCENT_STATS: ReadonlySet<Stat> = new Set<Stat>([
  'raceDamage',
  'hitRating',
  'teamHeal',
  'cacDamage',
  'criticalCacChance',
  'criticalCacDamage',
  'hitDamages',
  'criticalHitDamage',
]);

export const isPercentStat = (stat: Stat): boolean => PERCENT_STATS.has(stat);

/** At most one decimal, with a French comma, and no float noise. */
const formatNumber = (value: number): string =>
  value.toLocaleString('fr-FR', {
    maximumFractionDigits: 1,
    useGrouping: false,
  });

/** A stat value as read on screen: "596", or "0,5 %" for a rate. */
export const formatStatValue = (stat: Stat, value: number): string =>
  isPercentStat(stat) ? `${formatNumber(value * 100)} %` : formatNumber(value);

/**
 * A signed change of a stat, with a true minus sign: "+3", "−1", "+0,5 %".
 * Empty when nothing changes.
 */
export const formatStatChange = (stat: Stat, value: number): string => {
  if (value === 0) return '';
  return `${value > 0 ? '+' : '−'}${formatStatValue(stat, Math.abs(value))}`;
};

export interface StatModifier {
  property: Stat;
  value: number;
}
