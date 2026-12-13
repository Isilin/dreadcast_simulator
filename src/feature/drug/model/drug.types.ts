import type { StatModifier } from '@/domain';

export interface Drug {
  id: string;
  name: string;
  image: string;
  sideEffects: StatModifier[];
}

export type DrugsState = string | null;

/**
 * Main bonus of a drug taken boosted: +20 as sold, +25 or +30 boosted. Only
 * the drugs whose bonus is +20 can be boosted.
 */
export const DRUG_BOOSTS = [20, 25, 30] as const;
export type DrugBoost = (typeof DRUG_BOOSTS)[number];
export const DEFAULT_DRUG_BOOST: DrugBoost = 20;
