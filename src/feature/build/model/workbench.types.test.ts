import { describe, expect, it } from 'vite-plus/test';

import {
  getCatalogueTab,
  getFilterOnSpotFocus,
  targetsEquipmentSlot,
} from './workbench.types';

describe('catalogue filter when a slot gets the focus', () => {
  it('leaves the drugs, the implants and the titles for the equipment', () => {
    expect(getFilterOnSpotFocus('drugs')).toBe('equipment');
    expect(getFilterOnSpotFocus('implants')).toBe('equipment');
    expect(getFilterOnSpotFocus('titles')).toBe('equipment');
  });

  it('keeps the equipment and an open kit panel', () => {
    expect(getFilterOnSpotFocus('equipment')).toBe('equipment');
    expect(getFilterOnSpotFocus('kits')).toBe('kits');
  });
});

describe('catalogue tab of a filter', () => {
  it('shows the kits under the equipment tab', () => {
    expect(getCatalogueTab('kits')).toBe('equipment');
    expect(getCatalogueTab('implants')).toBe('implants');
  });
});

describe('filters that target an equipment slot', () => {
  it('are the equipment and its kits only', () => {
    expect(targetsEquipmentSlot('equipment')).toBe(true);
    expect(targetsEquipmentSlot('kits')).toBe(true);
    expect(targetsEquipmentSlot('drugs')).toBe(false);
    expect(targetsEquipmentSlot('titles')).toBe(false);
  });
});
