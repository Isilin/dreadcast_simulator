import { useMemo } from 'react';

import { buildDamageLines, type DamageLine } from './damage.rules';

import { useItemsState } from '@/feature/item';
import { useKitsState } from '@/feature/kit';

/** Damage ranges of the weapons the current build holds. */
export const useDamageLines = (): DamageLine[] => {
  const items = useItemsState();
  const kits = useKitsState();
  return useMemo(() => buildDamageLines(items, kits), [items, kits]);
};
