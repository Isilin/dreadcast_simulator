import {
  DEFAULT_DRUG_BOOST,
  DRUG_BOOSTS,
  type Drug,
  type DrugBoost,
} from './drug.types';

import type { Stat } from '@/domain';
import { createEmptyStats } from '@/utils/stats';

export const isDrugBoost = (value: unknown): value is DrugBoost =>
  (DRUG_BOOSTS as ReadonlyArray<unknown>).includes(value);

/** A drug whose bonus is +20: the only ones that can be boosted. */
export const isBoostableDrug = (drug: Drug | null | undefined): boolean =>
  drug?.sideEffects.some(({ value }) => value === DEFAULT_DRUG_BOOST) ?? false;

/**
 * The drug as taken: its +20 bonus becomes the boost (+25 or +30), its
 * other effects stay. Other drugs come back unchanged.
 */
export const boostDrug = (drug: Drug, boost: DrugBoost): Drug => {
  if (boost === DEFAULT_DRUG_BOOST || !isBoostableDrug(drug)) {
    return drug;
  }
  return {
    ...drug,
    sideEffects: drug.sideEffects.map((effect) =>
      effect.value === DEFAULT_DRUG_BOOST
        ? { ...effect, value: boost }
        : effect,
    ),
  };
};

export const computeDrugEffects = (
  drug: Drug | undefined,
): Record<Stat, number> => {
  const stats = createEmptyStats();
  if (!drug) return stats;

  for (const effect of drug.sideEffects) {
    stats[effect.property] += effect.value;
  }

  return stats;
};
