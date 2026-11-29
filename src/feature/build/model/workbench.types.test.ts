import { describe, expect, it } from 'vitest';

import { getFilterOnSpotFocus } from './workbench.types';

describe('catalogue filter when a slot gets the focus', () => {
  it('leaves the drugs for the equipment', () => {
    expect(getFilterOnSpotFocus('drugs')).toBe('equipment');
  });

  it('keeps the equipment and an open kit panel', () => {
    expect(getFilterOnSpotFocus('equipment')).toBe('equipment');
    expect(getFilterOnSpotFocus('kits')).toBe('kits');
  });
});
