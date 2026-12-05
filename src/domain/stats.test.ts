import { describe, expect, it } from 'vite-plus/test';

import { formatStatChange, formatStatValue } from './stats';

describe('stat formatting', () => {
  it('reads rates as percentages, without float noise', () => {
    expect(formatStatValue('criticalCacChance', 0.005)).toBe('0,5 %');
    expect(formatStatValue('raceDamage', 0.1 + 0.2)).toBe('30 %');
  });

  it('keeps counts as counts', () => {
    expect(formatStatValue('health', 596)).toBe('596');
    expect(formatStatValue('health', 1200)).toBe('1200');
  });

  it('signs a change with a true minus sign, and says nothing for zero', () => {
    expect(formatStatChange('strength', 8)).toBe('+8');
    expect(formatStatChange('strength', -5)).toBe('−5');
    expect(formatStatChange('hitRating', 0.02)).toBe('+2 %');
    expect(formatStatChange('strength', 0)).toBe('');
  });
});
