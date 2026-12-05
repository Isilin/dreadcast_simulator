import { describe, expect, it } from 'vite-plus/test';

import { findQueryMatchesElsewhere } from './catalogue-search.rules';

import type { Item } from '@/feature/item';

const item = (id: string, name: string, type: Item['type']): Item => ({
  id,
  name,
  image: '',
  tech: 0,
  integrity: 0,
  type,
});

const items: Item[] = [
  item('1', 'Bottes de cuir', 'feet'),
  item('2', 'Bottes renforcées', 'feet'),
  item('3', 'Casque', 'head'),
  item('4', 'Pistolet', '1handShot'),
];

describe('findQueryMatchesElsewhere', () => {
  it('names the slots where a name searched on another slot is found', () => {
    expect(findQueryMatchesElsewhere(items, ' BOTTE', 'head')).toEqual([
      { spot: 'feet', count: 2 },
    ]);
  });

  it('lists a weapon once, on the first hand that takes it', () => {
    expect(findQueryMatchesElsewhere(items, 'pistolet', 'head')).toEqual([
      { spot: 'leftArm', count: 1 },
    ]);
  });

  it('leaves out what the active slot already lists', () => {
    expect(findQueryMatchesElsewhere(items, 'pistolet', 'leftArm')).toEqual([]);
  });

  it('finds nothing for an empty search', () => {
    expect(findQueryMatchesElsewhere(items, '  ', 'head')).toEqual([]);
  });
});
