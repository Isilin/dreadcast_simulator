import { describe, expect, it } from 'vite-plus/test';

import {
  STAT_GROUPS,
  buildStatSheet,
  computeBaseStats,
  describeFoldedLines,
  isFoldableLine,
  showsItsChange,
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
  it('adds race and implants, and the base stamina only', () => {
    const bases = computeBaseStats(
      { strength: 100, health: 480 },
      { strength: 6, perception: 4 },
      116,
    );

    expect(bases.strength).toBe(106);
    expect(bases.perception).toBe(4);
    expect(bases.health).toBe(480);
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

describe('fight group', () => {
  it('sits before the bonuses of the equipment', () => {
    expect(
      buildStatSheet(statsOf({}), statsOf({})).map(({ label }) => label),
    ).toEqual([
      'Attributs',
      'Condition',
      'Combat',
      'Bonus de combat',
      'Plongée',
    ]);
  });

  it('follows the attributes, equipment included', () => {
    const fight = buildStatSheet(
      statsOf({ strength: 145, agility: 120, robustness: 125 }),
      statsOf({ strength: 100, agility: 100, robustness: 100 }),
    ).find(({ id }) => id === 'fight');

    expect(
      fight?.lines.map((line) => [
        line.label,
        line.base,
        line.bonus,
        line.total,
      ]),
    ).toEqual([
      ['Encaissement CaC', 16, 4, 20],
      ['Encaissement Tir', 23, 5.8, 28.8],
      ['Critiques CaC', 1, 0.5, 1.5],
      ['Critiques Tir', 0, 0, 0],
      ['Chances critique', 5.5, 1.1, 6.6],
    ]);
  });
});

describe('dive group', () => {
  const diveOf = (total: number, base: number) =>
    buildStatSheet(statsOf({ computing: total }), statsOf({ computing: base }))
      .find(({ id }) => id === 'dive')
      ?.lines.map((line) => [line.label, line.base, line.bonus, line.total]);

  it('reads the storage on the total and the active classes on the natural computing', () => {
    expect(diveOf(320, 190)).toEqual([
      ['Stockage', 3, 3, 6],
      ['Classes actives', 2, 0, 2],
    ]);
  });

  it('gives no active class to a computing that comes from the equipment', () => {
    expect(diveOf(260, 140)).toEqual([
      ['Stockage', 0, 5, 5],
      ['Classes actives', 0, 0, 0],
    ]);
  });
});

describe('folded lines', () => {
  const linesOf = (
    id: string,
    totals: Partial<Record<Stat, number>>,
    littleUsed: Parameters<typeof buildStatSheet>[2],
  ) =>
    buildStatSheet(statsOf(totals), statsOf({}), littleUsed).find(
      (group) => group.id === id,
    )?.lines ?? [];

  it('folds the zeros, but not those of a diver', () => {
    expect(linesOf('combat', {}, new Set()).every(isFoldableLine)).toBe(true);
    expect(linesOf('dive', {}, new Set()).some(isFoldableLine)).toBe(false);
  });

  it('folds what does not matter to the build, and says it is not at zero', () => {
    const lines = linesOf(
      'combat',
      { hitDamages: 0.1, cacDamage: 0.05 },
      new Set(['cacDamage']),
    );

    expect(
      lines.filter((line) => !isFoldableLine(line)).map(({ stat }) => stat),
    ).toEqual(['hitDamages']);
    expect(describeFoldedLines(lines)).toBe('7 autres peu utiles à ce build');
  });

  it('keeps a folded fight line folded when an attribute moves', () => {
    const [melee] = linesOf(
      'fight',
      { robustness: 100 },
      new Set(['meleeAbsorption']),
    );
    const [bonus] = linesOf(
      'combat',
      { cacDamage: 0.1 },
      new Set(['cacDamage']),
    );

    expect(showsItsChange(melee)).toBe(false);
    expect(showsItsChange(bonus)).toBe(true);
  });

  it('says how many lines are at zero', () => {
    const dive = new Set(['diveStorage', 'diveActive'] as const);

    expect(describeFoldedLines(linesOf('combat', {}, new Set()))).toBe(
      'Aucun bonus (8 lignes à 0)',
    );
    expect(
      describeFoldedLines(linesOf('combat', { hitDamages: 0.1 }, new Set())),
    ).toBe('7 autres à 0');
    expect(describeFoldedLines(linesOf('dive', {}, dive))).toBe('2 lignes à 0');
    expect(describeFoldedLines(linesOf('dive', { computing: 160 }, dive))).toBe(
      '2 lignes peu utiles à ce build',
    );
  });
});
