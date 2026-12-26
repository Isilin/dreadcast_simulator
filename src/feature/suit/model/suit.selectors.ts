import { useMemo } from 'react';

import {
  BASE_SPEED,
  BASE_STAMINA,
  computeStat,
  keepWornKits,
} from './suit.rules';

import { StatValues, type Stat } from '@/domain';
import { useDrugEffects } from '@/feature/drug';
import { useImplantsEffects } from '@/feature/implant';
import { useItemsEffect, useItemsState } from '@/feature/item';
import { computeTotalEffects, useKitsState } from '@/feature/kit';
import { useRaceStats } from '@/feature/profile';

export const useSuitSelector = () => {
  const raceStats = useRaceStats();
  const items = useItemsState();
  const itemEffects = useItemsEffect();
  const implantsEffects = useImplantsEffects();
  const kits = useKitsState();
  const kitsEffects = useMemo(
    () => computeTotalEffects(keepWornKits(items, kits)),
    [items, kits],
  );
  const drugEffects = useDrugEffects();

  const stats = useMemo(
    () =>
      Object.keys(StatValues).reduce(
        (acc, s) => {
          const stat = s as Stat;
          acc[stat] = computeStat(
            stat,
            raceStats || {},
            items,
            itemEffects,
            implantsEffects,
            kitsEffects,
            drugEffects,
          );
          if (stat === 'stamina') {
            acc[stat] += BASE_STAMINA;
          }
          if (stat === 'speed') {
            acc[stat] += BASE_SPEED;
          }
          return acc;
        },
        {} as Record<Stat, number>,
      ),
    [drugEffects, implantsEffects, itemEffects, items, kitsEffects, raceStats],
  );

  return stats;
};
