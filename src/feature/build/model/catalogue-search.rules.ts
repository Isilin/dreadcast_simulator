import { boardSlotOrder } from './workbench.types';

import type { ItemSpot } from '@/domain';
import { itemMatchsSpot, type Item } from '@/feature/item';

/** Lower-cased, trimmed: how a typed name is compared with item names. */
export const normalizeQuery = (query: string): string =>
  query.trim().toLocaleLowerCase();

export const matchesQuery = (name: string, normalizedQuery: string): boolean =>
  name.toLocaleLowerCase().includes(normalizedQuery);

export interface SpotMatches {
  spot: ItemSpot;
  count: number;
}

/**
 * Where else a name searched on one slot is found, in the board's order. A
 * slot whose matches were all counted on a slot before it is left out: a
 * pistol found for the left hand is not listed again for the right one.
 */
export const findQueryMatchesElsewhere = (
  items: Item[],
  query: string,
  activeSpot: ItemSpot,
): SpotMatches[] => {
  const normalized = normalizeQuery(query);
  if (!normalized) return [];
  const named = items.filter((item) => matchesQuery(item.name, normalized));
  const counted = new Set<string>();
  // The active slot's own matches are not news for the other slots.
  named
    .filter((item) => itemMatchsSpot(item.type, activeSpot))
    .forEach((item) => counted.add(item.id));
  return boardSlotOrder.flatMap((spot) => {
    if (spot === activeSpot) return [];
    const found = named.filter((item) => itemMatchsSpot(item.type, spot));
    const fresh = found.filter((item) => !counted.has(item.id));
    if (fresh.length === 0) return [];
    found.forEach((item) => counted.add(item.id));
    return [{ spot, count: found.length }];
  });
};
