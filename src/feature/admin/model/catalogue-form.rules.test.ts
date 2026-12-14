import { describe, expect, it } from 'vite-plus/test';

import type { CatalogItem } from '../services/catalog-admin.repo';
import {
  emptyItem,
  filterCatalogue,
  itemDraftFields,
  itemToDraft,
  nextFreeStat,
  parseOptionalInt,
  showsWeaponFields,
  toggle,
} from './catalogue-form.rules';

const stored: CatalogItem = {
  ...emptyItem(),
  id: '12',
  name: 'Épée',
  type: '1handMelee',
  min_damage: 3,
  item_prerequisite_implant: [{ implant: { name: 'Geek' } }, { implant: null }],
};

describe('catalogue form rules', () => {
  it('drops implant prerequisites without an implant from the draft', () => {
    expect(itemToDraft(stored).item_prerequisite_implant).toEqual([
      { implant: { name: 'Geek' } },
    ]);
  });

  it('sends the draft without its id', () => {
    const fields = itemDraftFields(itemToDraft(stored));
    expect(fields).not.toHaveProperty('id');
    expect(fields.name).toBe('Épée');
  });

  it('shows the weapon fields for weapons or values already set', () => {
    expect(showsWeaponFields(emptyItem())).toBe(false);
    expect(showsWeaponFields({ ...emptyItem(), type: '2handsShot' })).toBe(
      true,
    );
    expect(showsWeaponFields({ ...emptyItem(), min_heal: 1 })).toBe(true);
  });

  it('reads an empty or non-integer field as null', () => {
    expect(parseOptionalInt('')).toBeNull();
    expect(parseOptionalInt(' 12 ')).toBe(12);
    expect(parseOptionalInt('-3')).toBe(-3);
    expect(parseOptionalInt('1.5')).toBeNull();
  });

  it('offers the first stat a list does not hold', () => {
    expect(nextFreeStat([])).toBe('strength');
    expect(nextFreeStat([{ property: 'strength', value: 1 }])).toBe('agility');
  });

  it('filters by type and by name or id, accents ignored', () => {
    const entries = [
      stored,
      { ...stored, id: '13', name: 'Casque', type: 'head' as const },
    ];

    expect(filterCatalogue(entries, 'epee', 'all')).toEqual([stored]);
    expect(filterCatalogue(entries, '13', 'all')).toHaveLength(1);
    expect(filterCatalogue(entries, '', 'head')).toHaveLength(1);
  });

  it('toggles a value in a list', () => {
    expect(toggle(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggle(['a', 'b'], 'a')).toEqual(['b']);
  });
});
