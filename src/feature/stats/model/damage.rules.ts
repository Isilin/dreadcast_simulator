import { ItemSpotValue, type ItemSpot } from '@/domain';
import { isTwoHandedOffhand, type Item, type ItemsState } from '@/feature/item';
import { computeKitsDamageBonus, type KitsState } from '@/feature/kit';

export interface DamageRange {
  min: number;
  max: number;
}

/**
 * Damage of a weapon held: its own range, the points added to both ends (the
 * bonus of the weapon and its kits), and what comes out of it. The attributes
 * weigh on the damage dealt too, by a formula not known yet.
 */
export interface DamageLine {
  id: string;
  /** Name shown in the row. */
  label: string;
  /** Whole name, for tooltips and assistive technologies. */
  fullLabel: string;
  /** Code of the compact readout. */
  shortLabel: string;
  hint: string;
  base: DamageRange;
  bonus: number;
  total: DamageRange;
}

const addToRange = ({ min, max }: DamageRange, bonus: number): DamageRange => ({
  min: Math.max(0, min + bonus),
  max: Math.max(0, max + bonus),
});

const timesRange = ({ min, max }: DamageRange, times: number): DamageRange => ({
  min: min * times,
  max: max * times,
});

/** "58–98", or "50" when both ends are the same. */
export const formatDamageRange = ({ min, max }: DamageRange): string =>
  min === max ? `${min}` : `${min}–${max}`;

/** Which weapon a line is about: said only with one in each hand possible. */
const handOf = (spot: ItemSpot, { hands = 1 }: Item) => {
  if (hands > 1) return { label: '', fullLabel: '', shortLabel: '' };
  return spot === 'leftArm'
    ? { label: ' gauche', fullLabel: ', main gauche', shortLabel: ' G' }
    : { label: ' droite', fullLabel: ', main droite', shortLabel: ' D' };
};

/**
 * Damage lines of the weapons held, one per weapon, and one more for the
 * whole burst of a weapon that hits several times: every hit gets the bonus.
 * A heal weapon has no damage. "Rafale", never "tour": the turn is a word of
 * the rules, not of the character's world.
 */
export const buildDamageLines = (
  items: ItemsState,
  kits: KitsState,
): DamageLine[] =>
  ItemSpotValue.flatMap((spot) => {
    const item = items[spot];
    if (
      item?.minDamage === undefined ||
      item.maxDamage === undefined ||
      isTwoHandedOffhand(items, spot)
    ) {
      return [];
    }

    const base = { min: item.minDamage, max: item.maxDamage };
    const weaponBonus = item.damageBonus ?? 0;
    const kitsBonus = computeKitsDamageBonus(kits[spot]);
    const bonus = weaponBonus + kitsBonus;
    const total = addToRange(base, bonus);
    const hits = item.hitsPerRound ?? 1;
    const hand = handOf(spot, item);
    const origin = `${item.name} : bonus de l’arme ${weaponBonus}, des kits ${kitsBonus}`;

    const perHit: DamageLine = {
      id: spot,
      label: `Dégâts${hand.label}`,
      fullLabel: `Dégâts de l’arme${hand.fullLabel}`,
      shortLabel: `DÉG${hand.shortLabel}`,
      hint: hits > 1 ? `${origin}, à chaque coup` : origin,
      base,
      bonus,
      total,
    };
    if (hits <= 1) return [perHit];
    return [
      perHit,
      {
        id: `${spot}-burst`,
        label: `Rafale${hand.label} ×${hits}`,
        fullLabel: `Dégâts de l’arme par rafale${hand.fullLabel}`,
        shortLabel: `RAFALE${hand.shortLabel}`,
        hint: `${item.name} : ${hits} coups par rafale, si tous touchent`,
        base: timesRange(base, hits),
        bonus: bonus * hits,
        total: timesRange(total, hits),
      },
    ];
  });
