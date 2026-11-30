import type { ItemSpot, StatModifier } from '@/domain';
import type { ItemType } from '@/feature/item';
import type { Prerequisite } from '@/feature/prerequisite';

export interface Kit {
  id: string;
  name: string;
  tech: number;
  type: ItemType;
  /** Flat damage added to the weapon, 0 for most kits. */
  damageBonus: number;
  effects: StatModifier[];
  prerequisites?: Prerequisite[];
}

export interface KitSelection {
  kit: Kit;
  number: number;
}

export type KitsState = Record<ItemSpot, KitSelection[]>;
