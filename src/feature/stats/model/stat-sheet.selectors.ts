import { useMemo } from 'react';

import { getLittleUsedStats, getWeaponSummary } from './specialization.rules';
import {
  buildStatSheet,
  computeBaseStats,
  type StatSheetGroup,
} from './stat-sheet.rules';

import { useImplantsEffects } from '@/feature/implant';
import { useItemsState } from '@/feature/item';
import { useRaceStats } from '@/feature/profile';
import { BASE_SPEED, BASE_STAMINA, useSuitSelector } from '@/feature/suit';

/**
 * Grouped stats of the current build, with base and bonus per line, and
 * whether each line matters to the build.
 */
export const useStatSheet = (): StatSheetGroup[] => {
  const totals = useSuitSelector();
  const raceStats = useRaceStats();
  const implantsEffects = useImplantsEffects();
  const items = useItemsState();

  return useMemo(() => {
    const bases = computeBaseStats(
      raceStats,
      implantsEffects,
      BASE_STAMINA,
      BASE_SPEED,
    );
    return buildStatSheet(
      totals,
      bases,
      getLittleUsedStats({
        stats: totals,
        raceBase: raceStats,
        weapons: getWeaponSummary(items),
        naturalComputing: bases.computing,
      }),
    );
  }, [implantsEffects, items, raceStats, totals]);
};
