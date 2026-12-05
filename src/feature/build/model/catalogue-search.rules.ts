import { boardSlotOrder } from './workbench.types';

import type { ItemSpot } from '@/domain';
import { itemMatchsSpot, type Item } from '@/feature/item';

/**
 * Lower-cased, without accents: "beret" finds "Béret", as a name is typed
 * on a phone keyboard.
 */
const fold = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase();

/** Trimmed and folded: how a typed name is compared with item names. */
export const normalizeQuery = (query: string): string => fold(query.trim());

export const matchesQuery = (name: string, normalizedQuery: string): boolean =>
  fold(name).includes(normalizedQuery);

/** The query starts a word of the name ("bot" in "Bottes de cuir"). */
const startsAWord = (name: string, normalizedQuery: string): boolean =>
  fold(name)
    .split(/[\s'’-]+/)
    .some((word) => word.startsWith(normalizedQuery));

/**
 * Names where the query starts a word come first, the others after, each
 * group in the order it had (the chosen sort): "gants" lists "Gants" before
 * "Bas élégants".
 */
export const rankByQuery = <T extends { name: string }>(
  entries: T[],
  normalizedQuery: string,
): T[] => {
  if (!normalizedQuery) return entries;
  const first = entries.filter((entry) =>
    startsAWord(entry.name, normalizedQuery),
  );
  if (first.length === 0 || first.length === entries.length) return entries;
  return [
    ...first,
    ...entries.filter((entry) => !startsAWord(entry.name, normalizedQuery)),
  ];
};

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
