import { describe, expect, it } from 'vite-plus/test';

import {
  SPARE_TECH_THRESHOLD,
  canAffordKit,
  computeKitsDamageBonus,
  computeRemainingTech,
  describeTechShortfall,
  formatDamageBonus,
  formatKitName,
  formatTechShortfall,
  getTechBudgetStatus,
} from './kit.rules';
import type { KitSelection } from './kit.types';

const selection = (tech: number, number: number): KitSelection => ({
  kit: {
    id: `kit-${tech}`,
    name: 'Kit',
    tech,
    type: 'head',
    damageBonus: 0,
    integrityBonus: 0,
    reachBonus: 0,
    effects: [],
  },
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
    expect(formatTechShortfall(160, 140)).toBe('Manque 20 de tech');
    expect(formatTechShortfall(160, -20)).toBe('Manque 160 de tech');
    expect(describeTechShortfall(160, 140)).toBe(
      'Tech insuffisante : ce kit demande 160, il reste 140 sur l’équipement.',
    );
  });
});

describe('computeKitsDamageBonus', () => {
  const damageKit = (damageBonus: number, number: number): KitSelection => ({
    kit: {
      id: `kit-${damageBonus}`,
      name: 'Kit',
      tech: 0,
      type: '2handsMelee',
      damageBonus,
      integrityBonus: 0,
      reachBonus: 0,
      effects: [],
    },
    number,
  });

  it('adds the damage of every installed kit copy', () => {
    expect(computeKitsDamageBonus([])).toBe(0);
    expect(computeKitsDamageBonus([damageKit(3, 2), damageKit(-1, 1)])).toBe(5);
  });

  it('formats a signed bonus', () => {
    expect(formatDamageBonus(2)).toBe('+2');
    expect(formatDamageBonus(0)).toBe('+0');
    expect(formatDamageBonus(-1)).toBe('−1');
  });
});

describe('formatKitName', () => {
  it('gives a fragment of a name its "Kit", leaves whole names alone', () => {
    expect(formatKitName('des Bas-fonds')).toBe('Kit des Bas-fonds');
    expect(formatKitName('instable')).toBe('Kit instable');
    expect(formatKitName('Blindé')).toBe('Blindé');
    expect(formatKitName('À lunette')).toBe('À lunette');
  });
});
