import { describe, expect, it } from 'vite-plus/test';

import { buildShoppingList, formatShoppingList } from './shopping-list.rules';

import type { Item, ItemsState } from '@/feature/item';
import { initialState as emptyItems } from '@/feature/item/model/item.store';
import type { Kit, KitsState } from '@/feature/kit';
import { initialState as emptyKits } from '@/feature/kit/model/kit.store';

const createItem = (overrides: Partial<Item>): Item => ({
  id: 'item',
  name: 'Objet',
  image: '',
  tech: 300,
  integrity: 90,
  type: 'head',
  ...overrides,
});

const createKit = (overrides: Partial<Kit>): Kit => ({
  id: 'kit',
  name: 'Kit',
  tech: 10,
  type: 'head',
  damageBonus: 0,
  integrityBonus: 0,
  reachBonus: 0,
  effects: [],
  ...overrides,
});

const helmet = createItem({ id: 'helmet' });
const vest = createItem({ id: 'vest', type: 'chest' });
const pistol = createItem({ id: 'pistol', type: '1handShot', hands: 1 });
const rifle = createItem({ id: 'rifle', type: '2handsShot', hands: 2 });

const headCombat = createKit({ id: '204', name: 'Combat' });
const headSlums = createKit({ id: '230', name: 'des Bas-fonds' });
const chestCombat = createKit({ id: '4', name: 'Combat', type: 'chest' });
const light = createKit({ id: '520', name: 'Léger', type: '1handShot' });

describe('buildShoppingList', () => {
  it('groups the kits by type, sorted by name', () => {
    const items: ItemsState = { ...emptyItems, head: helmet, chest: vest };
    const kits: KitsState = {
      ...emptyKits,
      chest: [{ kit: chestCombat, number: 3 }],
      head: [
        { kit: headSlums, number: 1 },
        { kit: headCombat, number: 2 },
      ],
    };

    expect(buildShoppingList(items, kits)).toEqual([
      {
        type: 'head',
        label: 'Tête',
        entries: [
          { kitId: '204', name: 'Combat', count: 2 },
          { kitId: '230', name: 'Kit des Bas-fonds', count: 1 },
        ],
      },
      {
        type: 'chest',
        label: 'Torse',
        entries: [{ kitId: '4', name: 'Combat', count: 3 }],
      },
    ]);
  });

  it('adds up the same kit installed on both hands', () => {
    const items: ItemsState = {
      ...emptyItems,
      leftArm: pistol,
      rightArm: pistol,
    };
    const kits: KitsState = {
      ...emptyKits,
      leftArm: [{ kit: light, number: 2 }],
      rightArm: [{ kit: light, number: 1 }],
    };

    const groups = buildShoppingList(items, kits);

    expect(groups).toHaveLength(1);
    expect(groups[0]?.entries).toEqual([
      { kitId: '520', name: 'Léger', count: 3 },
    ]);
    // The stores keep their own counts.
    expect(kits.leftArm[0]?.number).toBe(2);
  });

  it('leaves out the kits the board does not show', () => {
    const items: ItemsState = {
      ...emptyItems,
      leftArm: rifle,
      rightArm: rifle,
    };
    const kits: KitsState = {
      ...emptyKits,
      // Kept from a pistol the rifle replaced.
      rightArm: [{ kit: light, number: 1 }],
      // No item on the slot.
      head: [{ kit: headCombat, number: 1 }],
    };

    expect(buildShoppingList(items, kits)).toEqual([]);
  });
});

describe('formatShoppingList', () => {
  it('writes a plain text message with quantities', () => {
    const groups = buildShoppingList(
      { ...emptyItems, head: helmet, leftArm: pistol },
      {
        ...emptyKits,
        head: [
          { kit: headSlums, number: 1 },
          { kit: headCombat, number: 2 },
        ],
        leftArm: [{ kit: light, number: 1 }],
      },
    );

    expect(formatShoppingList('Tireuse elfe', groups)).toBe(
      [
        'Liste de kits : Tireuse elfe',
        '',
        'Tête',
        '- 2 x Combat',
        '- 1 x Kit des Bas-fonds',
        '',
        'Arme de tir (1 main)',
        '- 1 x Léger',
      ].join('\n'),
    );
  });
});
