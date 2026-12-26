import { ItemSpotValue } from '@/domain';
import {
  isTwoHandedOffhand,
  ItemTypeValues,
  type ItemsState,
  type ItemType,
} from '@/feature/item';
import { formatKitName, type KitsState } from '@/feature/kit';

/**
 * What a shop needs to pick the right kit: many share their name from one
 * type to the other ("Combat" goes on five of them).
 */
const KIT_TYPE_LABELS: Record<ItemType, string> = {
  head: 'Tête',
  chest: 'Torse',
  legs: 'Jambes',
  feet: 'Pieds',
  secondary: 'Secondaire',
  '1handShot': 'Arme de tir (1 main)',
  '2handsShot': 'Arme de tir (2 mains)',
  '1handMelee': 'Arme de corps à corps (1 main)',
  '2handsMelee': 'Arme de corps à corps (2 mains)',
};

export interface ShoppingListEntry {
  kitId: string;
  name: string;
  count: number;
}

export interface ShoppingListGroup {
  type: ItemType;
  label: string;
  entries: ShoppingListEntry[];
}

/**
 * The kits a build needs, as a shop sells them: grouped by the type of
 * equipment they go on, the copies of both hands added up. Kits the board
 * does not show (no item, or the arm mirroring a two-handed weapon) are left
 * out: they would be bought for nothing.
 */
export const buildShoppingList = (
  items: ItemsState,
  kits: KitsState,
): ShoppingListGroup[] => {
  const entriesByType = new Map<ItemType, Map<string, ShoppingListEntry>>();

  ItemSpotValue.forEach((spot) => {
    if (!items[spot] || isTwoHandedOffhand(items, spot)) return;
    kits[spot].forEach(({ kit, number }) => {
      const entries = entriesByType.get(kit.type) ?? new Map();
      const count = (entries.get(kit.id)?.count ?? 0) + number;
      entries.set(kit.id, {
        kitId: kit.id,
        name: formatKitName(kit.name),
        count,
      });
      entriesByType.set(kit.type, entries);
    });
  });

  return ItemTypeValues.flatMap((type) => {
    const entries = entriesByType.get(type);
    if (!entries) return [];
    return [
      {
        type,
        label: KIT_TYPE_LABELS[type],
        entries: [...entries.values()].sort((a, b) =>
          a.name.localeCompare(b.name, 'fr'),
        ),
      },
    ];
  });
};

/**
 * The list as a message for a shop in the game: plain text, since its
 * formatting has to survive any message field. No total: the player may drop
 * lines before sending it, and the total would then be wrong.
 */
export const formatShoppingList = (
  buildName: string,
  groups: readonly ShoppingListGroup[],
): string =>
  [
    `Liste de kits : ${buildName}`,
    ...groups.map(({ label, entries }) =>
      [label, ...entries.map(({ name, count }) => `- ${count} x ${name}`)].join(
        '\n',
      ),
    ),
  ].join('\n\n');
