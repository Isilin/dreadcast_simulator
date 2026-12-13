import { useMemo } from 'react';

import {
  buildStatSheet,
  computeBaseStats,
  type StatSheetGroup,
} from './stat-sheet.rules';

import { useImplantsEffects } from '@/feature/implant';
import { useRaceStats } from '@/feature/profile';
import {
  BASE_HEALTH_STAMINA,
  BASE_SPEED,
  useSuitSelector,
} from '@/feature/suit';

/** Grouped stats of the current build, with base and bonus per line. */
export const useStatSheet = (): StatSheetGroup[] => {
  const totals = useSuitSelector();
  const raceStats = useRaceStats();
  const implantsEffects = useImplantsEffects();

  return useMemo(
    () =>
      buildStatSheet(
        totals,
        computeBaseStats(
          raceStats,
          implantsEffects,
          BASE_HEALTH_STAMINA,
          BASE_SPEED,
        ),
      ),
    [implantsEffects, raceStats, totals],
  );
};
