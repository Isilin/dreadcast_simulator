import { type Kit, type KitSelection } from './kit.types';

import {
  ItemSpotValue,
  type ItemSpot,
  type Stat,
  type StatModifier,
} from '@/domain';
import { createEmptyStats } from '@/utils/stats';

/**
 * Computes the total tech cost for a list of kits
 */
export const computeSpotTechCost = (kits: KitSelection[]): number => {
  return kits.reduce(
    (acc: number, curr: KitSelection) => acc + curr.kit.tech * curr.number,
    0,
  );
};

/**
 * Flat damage the kits add to their weapon (every copy counts).
 */
export const computeKitsDamageBonus = (kits: KitSelection[]): number =>
  kits.reduce((acc, { kit, number }) => acc + kit.damageBonus * number, 0);

/**
 * Integrity the kits add to their item (every copy counts).
 */
export const computeKitsIntegrityBonus = (kits: KitSelection[]): number =>
  kits.reduce((acc, { kit, number }) => acc + kit.integrityBonus * number, 0);

/**
 * Reach the kits add to their weapon (every copy counts).
 */
export const computeKitsReachBonus = (kits: KitSelection[]): number =>
  kits.reduce((acc, { kit, number }) => acc + kit.reachBonus * number, 0);

/** Signed damage bonus, e.g. "+2" or "−1" (typographic minus). */
export const formatDamageBonus = (bonus: number): string =>
  bonus < 0 ? `−${-bonus}` : `+${bonus}`;

/** What a kit adds to its item besides stats: "Dégâts +2", "Portée +1"… */
export const describeKitBonuses = (
  kit: Pick<Kit, 'damageBonus' | 'integrityBonus' | 'reachBonus'>,
): string[] => {
  const bonuses: Array<[string, number]> = [
    ['Dégâts', kit.damageBonus],
    ['Intégrité', kit.integrityBonus],
    ['Portée', kit.reachBonus],
  ];
  return bonuses
    .filter(([, bonus]) => bonus !== 0)
    .map(([label, bonus]) => `${label} ${formatDamageBonus(bonus)}`);
};

/**
 * Accumulates effects from kits into a stats object
 */
const accumulateKitEffects = (
  stats: Record<Stat, number>,
  kit: KitSelection,
): void => {
  kit.kit.effects.forEach(
    (effect: StatModifier) =>
      (stats[effect.property] += effect.value * kit.number),
  );
};

/**
 * Computes the total effects for a list of kits
 */
export const computeSpotTotalEffect = (
  kits: KitSelection[],
): Record<Stat, number> => {
  const stats = createEmptyStats();
  kits.forEach((kit) => accumulateKitEffects(stats, kit));
  return stats;
};

/**
 * Computes the total effects for all kits across all spots
 */
export const computeTotalEffects = (
  kits: Record<ItemSpot, KitSelection[]>,
): Record<Stat, number> => {
  const stats = createEmptyStats();
  ItemSpotValue.forEach((spot) =>
    kits[spot].forEach((kit) => accumulateKitEffects(stats, kit)),
  );
  return stats;
};

/**
 * Some kits are named as the game appends them to the item ("des
 * Bas-fonds", "instable"): alone on a card they read as fragments, so they
 * get a "Kit" in front. Names already standing alone ("Blindé") stay.
 */
export const formatKitName = (name: string): string =>
  /^\p{Ll}/u.test(name) ? `Kit ${name}` : name;

/** State of the tech budget of an equipment slot. */
export type TechBudgetStatus = 'over' | 'full' | 'low' | 'spare';

/** Tech points above which unused room is flagged as spare. */
export const SPARE_TECH_THRESHOLD = 40;

/**
 * Tech points left on an item once its kits are installed (negative when the
 * kits cost more than the item allows).
 */
export const computeRemainingTech = (
  itemTech: number,
  kits: KitSelection[],
): number => itemTech - computeSpotTechCost(kits);

/**
 * A kit goes on an item only within the tech the item has left, as in the
 * game: the simulator never builds what the game refuses.
 */
export const canAffordKit = (kitTech: number, remainingTech: number): boolean =>
  kitTech <= remainingTech;

/** Why a kit does not fit, in a few words for a catalogue card. */
export const formatTechShortfall = (
  kitTech: number,
  remainingTech: number,
): string => `Manque ${kitTech - Math.max(0, remainingTech)} de tech`;

/** Why a kit does not fit, as a sentence (titles, announcements). */
export const describeTechShortfall = (
  kitTech: number,
  remainingTech: number,
): string =>
  `Tech insuffisante : ce kit demande ${kitTech}, il reste ${Math.max(0, remainingTech)} sur l’équipement.`;

export const getTechBudgetStatus = (remaining: number): TechBudgetStatus => {
  if (remaining < 0) return 'over';
  if (remaining === 0) return 'full';
  if (remaining > SPARE_TECH_THRESHOLD) return 'spare';
  return 'low';
};
