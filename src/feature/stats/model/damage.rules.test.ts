import { describe, expect, it } from 'vite-plus/test';

import { buildDamageLines, formatDamageRange } from './damage.rules';

import { ItemSpotValue, type ItemSpot } from '@/domain';
import type { Item, ItemsState } from '@/feature/item';
import type { KitSelection, KitsState } from '@/feature/kit';

const weapon = (overrides: Partial<Item>): Item => ({
  id: 'weapon',
  name: 'Arme',
  image: '',
  tech: 180,
  integrity: 40,
  type: '1handMelee',
  hands: 1,
  minDamage: 10,
  maxDamage: 20,
  hitsPerRound: 1,
  ...overrides,
});

const itemsOf = (items: Partial<ItemsState>): ItemsState => ({
  ...(Object.fromEntries(
    ItemSpotValue.map((spot) => [spot, null]),
  ) as ItemsState),
  ...items,
});

const kitsOf = (
  bonuses: Partial<Record<ItemSpot, Array<[number, number]>>> = {},
): KitsState =>
  Object.fromEntries(
    ItemSpotValue.map((spot) => [
      spot,
      (bonuses[spot] ?? []).map(([damageBonus, number]): KitSelection => ({
        kit: {
          id: `kit-${damageBonus}`,
          name: 'Kit',
          tech: 0,
          type: '1handMelee',
          damageBonus,
          integrityBonus: 0,
          reachBonus: 0,
          effects: [],
        },
        number,
      })),
    ]),
  ) as KitsState;

const read = (items: ItemsState, kits = kitsOf()) =>
  buildDamageLines(items, kits).map(({ label, base, bonus, total }) => [
    label,
    formatDamageRange(base),
    bonus,
    formatDamageRange(total),
  ]);

describe('buildDamageLines', () => {
  it('has nothing for bare hands, clothes nor a heal weapon', () => {
    const heal = weapon({
      minDamage: undefined,
      maxDamage: undefined,
      minHeal: 25,
      maxHeal: 75,
    });

    expect(read(itemsOf({}))).toEqual([]);
    expect(
      read(itemsOf({ head: weapon({ type: 'head', minDamage: undefined }) })),
    ).toEqual([]);
    expect(read(itemsOf({ leftArm: heal }))).toEqual([]);
  });

  it('adds the bonus of the weapon and of its kits to both ends', () => {
    const agrimensor = weapon({
      type: '2handsMelee',
      hands: 2,
      minDamage: 50,
      maxDamage: 90,
      damageBonus: 2,
    });

    // Held in both arms: one weapon, one line.
    expect(
      read(
        itemsOf({ leftArm: agrimensor, rightArm: agrimensor }),
        kitsOf({ leftArm: [[6, 1]], rightArm: [[3, 1]] }),
      ),
    ).toEqual([['Dégâts', '50–90', 8, '58–98']]);
  });

  it('gives the whole round of a weapon that hits several times', () => {
    const sulfateuse = weapon({
      type: '2handsShot',
      hands: 2,
      minDamage: 4,
      maxDamage: 16,
      hitsPerRound: 5,
    });

    expect(read(itemsOf({ leftArm: sulfateuse }))).toEqual([
      ['Dégâts', '4–16', 0, '4–16'],
      ['Tour (×5)', '20–80', 0, '20–80'],
    ]);
    // Every bullet gets the bonus.
    expect(
      read(itemsOf({ leftArm: sulfateuse }), kitsOf({ leftArm: [[2, 1]] })),
    ).toEqual([
      ['Dégâts', '4–16', 2, '6–18'],
      ['Tour (×5)', '20–80', 10, '30–90'],
    ]);
  });

  it('keeps the weapon of each hand apart', () => {
    expect(
      read(
        itemsOf({
          leftArm: weapon({ damageBonus: 5 }),
          rightArm: weapon({ minDamage: 8, maxDamage: 16, hitsPerRound: 2 }),
        }),
        kitsOf({ rightArm: [[3, 2]] }),
      ),
    ).toEqual([
      ['Dégâts gauche', '10–20', 5, '15–25'],
      ['Dégâts droite', '8–16', 6, '14–22'],
      ['Tour droite (×2)', '16–32', 12, '28–44'],
    ]);
  });

  it('never goes below zero', () => {
    expect(
      read(
        itemsOf({ leftArm: weapon({ minDamage: 1, maxDamage: 9 }) }),
        kitsOf({ leftArm: [[-1, 3]] }),
      ),
    ).toEqual([['Dégâts gauche', '1–9', -3, '0–6']]);
  });
});

describe('formatDamageRange', () => {
  it('writes a single number when both ends are the same', () => {
    expect(formatDamageRange({ min: 50, max: 50 })).toBe('50');
  });
});
