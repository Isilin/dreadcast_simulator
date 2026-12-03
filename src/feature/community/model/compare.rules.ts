import type { RestoredSnapshot } from './build-stats.rules';
import { SPOT_LABELS } from './community.format';

import { ItemSpotValue, StatValues, type ItemSpot, type Stat } from '@/domain';

export interface EquipmentComparisonRow {
  /** A slot, or 'drug' for the drug line. */
  key: ItemSpot | 'drug';
  label: string;
  /** Name with its kits ("Bandana Noir + Combat ×2"), null when empty. */
  published: string | null;
  mine: string | null;
  same: boolean;
}

const describeSpot = (restored: RestoredSnapshot, spot: ItemSpot) => {
  const item = restored.items[spot];
  if (!item) return null;
  const kits = restored.kits[spot]
    .map(({ kit, number }) =>
      number > 1 ? `${kit.name} ×${number}` : kit.name,
    )
    .join(', ');
  return kits ? `${item.name} + ${kits}` : item.name;
};

/**
 * Slot by slot comparison of what two builds wear, with the drug: what an
 * optimizer reads first, before the stats it explains.
 */
export const buildEquipmentComparison = (
  published: RestoredSnapshot,
  mine: RestoredSnapshot,
): EquipmentComparisonRow[] => [
  ...ItemSpotValue.map((spot) => {
    const publishedName = describeSpot(published, spot);
    const mineName = describeSpot(mine, spot);
    return {
      key: spot,
      label: SPOT_LABELS[spot],
      published: publishedName,
      mine: mineName,
      same: publishedName === mineName,
    };
  }),
  {
    key: 'drug' as const,
    label: 'Drogue',
    published: published.drug?.name ?? null,
    mine: mine.drug?.name ?? null,
    same: published.drug?.id === mine.drug?.id,
  },
];

export interface StatComparisonRow {
  stat: Stat;
  label: string;
  tag: string;
  published: number;
  mine: number;
  /** published - mine: positive when the published build is higher. */
  delta: number;
}

const round = (value: number) => Math.round(value * 100) / 100;

/**
 * Stat by stat comparison between a published build and one of mine.
 */
export const buildStatComparison = (
  published: Record<Stat, number>,
  mine: Record<Stat, number>,
): StatComparisonRow[] =>
  (Object.keys(StatValues) as Stat[]).map((stat) => ({
    stat,
    label: StatValues[stat].label,
    tag: StatValues[stat].tag,
    published: round(published[stat] ?? 0),
    mine: round(mine[stat] ?? 0),
    delta: round((published[stat] ?? 0) - (mine[stat] ?? 0)),
  }));
