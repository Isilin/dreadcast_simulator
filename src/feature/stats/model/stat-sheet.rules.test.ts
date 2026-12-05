import { describe, expect, it } from 'vite-plus/test';

import {
  STAT_GROUPS,
  buildStatSheet,
  computeBaseStats,
} from './stat-sheet.rules';

import { StatValues, type Stat } from '@/domain';

const statsOf = (values: Partial<Record<Stat, number>>) =>
  Object.fromEntries(
    (Object.keys(StatValues) as Stat[]).map((stat) => [
      stat,
      values[stat] ?? 0,
    ]),
  ) as Record<Stat, number>;

describe('STAT_GROUPS', () => {
  it('lists every stat of the domain exactly once', () => {
    const grouped = STAT_GROUPS.flatMap(({ stats }) => stats);

    expect([...grouped].sort()).toEqual(Object.keys(StatValues).sort());
  });
});

describe('computeBaseStats', () => {
  it('adds race and implants, and the base health and stamina', () => {
    const bases = computeBaseStats(
      { strength: 100, health: 480 },
      { strength: 6, perception: 4 },
      116,
    );

    expect(bases.strength).toBe(106);
    expect(bases.perception).toBe(4);
    expect(bases.health).toBe(596);
    expect(bases.stamina).toBe(116);
    expect(bases.hitDamages).toBe(0);
  });

  it('starts from zero without a race', () => {
    expect(computeBaseStats(undefined, {}, 116).agility).toBe(0);
  });
});

describe('buildStatSheet', () => {
  it('splits each total into its base and its bonus', () => {
    const sheet = buildStatSheet(
      statsOf({ strength: 122, robustness: 95 }),
      statsOf({ strength: 100, robustness: 100 }),
    );
    const attributes = sheet.find(({ id }) => id === 'attributes');

    expect(attributes?.lines[0]).toMatchObject({
      stat: 'strength',
      label: 'Force',
      shortLabel: 'FOR',
      base: 100,
      bonus: 22,
      total: 122,
    });
    expect(attributes?.lines[2]).toMatchObject({
      stat: 'robustness',
      bonus: -5,
    });
  });

  it('keeps the domain name next to a shorter row name', () => {
    const combat = buildStatSheet(statsOf({}), statsOf({})).find(
      ({ id }) => id === 'combat',
    );
    const chance = combat?.lines.find(
      ({ stat }) => stat === 'criticalCacChance',
    );

    expect(chance?.label).toBe('Chance de critique CaC');
    expect(chance?.fullLabel).toBe(StatValues.criticalCacChance.label);
  });

  it('names the combat group as bonuses, readable in the compact readout', () => {
    const combat = buildStatSheet(statsOf({}), statsOf({})).find(
      ({ id }) => id === 'combat',
    );

    expect(combat?.label).toBe('Bonus de combat');
    expect(
      combat?.lines.find(({ stat }) => stat === 'criticalCacChance')
        ?.shortLabel,
    ).toBe('CRIT CAC');
  });
});

describe('stat groups', () => {
  it('names the speed group apart from the vitality it was mistaken for', () => {
    expect(
      buildStatSheet(statsOf({}), statsOf({})).find(
        ({ id }) => id === 'vitality',
      )?.label,
    ).toBe('Condition');
  });
});
