import { describe, expect, it } from 'vite-plus/test';

import {
  computeFightStat,
  FightStatValues,
  formatFightChange,
  formatFightValue,
  type FightStat,
} from './fight.rules';

import { StatValues, type Stat } from '@/domain';

const attributes = (values: Partial<Record<Stat, number>>) =>
  ({
    ...Object.fromEntries(Object.keys(StatValues).map((stat) => [stat, 0])),
    ...values,
  }) as Record<Stat, number>;

describe('computeFightStat', () => {
  it.each<[FightStat, Stat, number, number]>([
    ['meleeAbsorption', 'robustness', 100, 16],
    // 17.12 goes down, 19.68 goes up.
    ['meleeAbsorption', 'robustness', 107, 17.1],
    ['meleeAbsorption', 'robustness', 123, 19.7],
    ['shotAbsorption', 'robustness', 100, 23],
    // 28.75 and 33.35: a 5 in the hundredths goes up.
    ['shotAbsorption', 'robustness', 125, 28.8],
    ['shotAbsorption', 'robustness', 145, 33.4],
    ['meleeCritical', 'strength', 144, 1.4],
    ['meleeCritical', 'strength', 145, 1.5],
    ['shotCritical', 'perception', 200, 1.8],
    // 1.35 goes up, 1.341 goes down.
    ['shotCritical', 'perception', 150, 1.4],
    ['shotCritical', 'perception', 149, 1.3],
    ['criticalChance', 'agility', 100, 5.5],
    ['criticalChance', 'agility', 130, 7.2],
  ])('works out %s from %s %i as %d', (stat, from, value, expected) => {
    expect(computeFightStat(stat, attributes({ [from]: value }))).toBe(
      expected,
    );
  });

  it('never goes below zero', () => {
    const negative = attributes({ robustness: -20, strength: -5 });

    expect(
      FightStatValues.map((stat) => computeFightStat(stat, negative)),
    ).toEqual([0, 0, 0, 0, 0]);
  });
});

describe('fight stat formatting', () => {
  it('reads rates as percentages and criticals as multipliers', () => {
    expect(formatFightValue('meleeAbsorption', 17.6)).toBe('17,6\u202f%');
    expect(formatFightValue('meleeCritical', 1.4)).toBe('×1,4');
  });

  it('signs a change, and says nothing for zero', () => {
    expect(formatFightChange('shotAbsorption', 1.6)).toBe('+1,6\u202f%');
    expect(formatFightChange('shotCritical', -0.2)).toBe('−0,2');
    expect(formatFightChange('criticalChance', 0)).toBe('');
  });
});
