import { describe, expect, it } from 'vite-plus/test';

import {
  SPARE_TECH_THRESHOLD,
  canAffordKit,
  computeRemainingTech,
  describeTechShortfall,
  formatTechShortfall,
  getTechBudgetStatus,
} from './kit.rules';
import type { KitSelection } from './kit.types';

const selection = (tech: number, number: number): KitSelection => ({
  kit: { id: `kit-${tech}`, name: 'Kit', tech, type: 'head', effects: [] },
  number,
});

describe('computeRemainingTech', () => {
  it('subtracts the cost of every installed kit copy', () => {
    expect(computeRemainingTech(300, [])).toBe(300);
    expect(
      computeRemainingTech(300, [selection(40, 2), selection(100, 1)]),
    ).toBe(120);
  });

  it('goes negative when the kits exceed the item tech', () => {
    expect(computeRemainingTech(100, [selection(60, 2)])).toBe(-20);
  });
});

describe('getTechBudgetStatus', () => {
  it('classifies the remaining tech', () => {
    expect(getTechBudgetStatus(-1)).toBe('over');
    expect(getTechBudgetStatus(0)).toBe('full');
    expect(getTechBudgetStatus(SPARE_TECH_THRESHOLD)).toBe('low');
    expect(getTechBudgetStatus(SPARE_TECH_THRESHOLD + 1)).toBe('spare');
  });
});

describe('canAffordKit', () => {
  it('lets a kit in up to the last tech point, never past it', () => {
    expect(canAffordKit(160, 300)).toBe(true);
    expect(canAffordKit(140, 140)).toBe(true);
    expect(canAffordKit(160, 140)).toBe(false);
    expect(canAffordKit(10, -20)).toBe(false);
  });
});

describe('tech shortfall', () => {
  it('says how much tech is left, never below zero', () => {
    expect(formatTechShortfall(140)).toBe('Reste 140 de tech');
    expect(formatTechShortfall(-20)).toBe('Reste 0 de tech');
    expect(describeTechShortfall(160, 140)).toBe(
      'Tech insuffisante : ce kit demande 160, il reste 140 sur l’équipement.',
    );
  });
});
