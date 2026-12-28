import { describe, expect, it } from 'vite-plus/test';

import { DiveStatValues } from './dive.rules';
import { FightStatValues } from './fight.rules';
import {
  addDiffs,
  countChangedStats,
  describeChanges,
  diffTotals,
  mergeChanges,
  pruneChanges,
  summarizeImpact,
  totalsOf,
} from './stat-changes.rules';
import { buildStatSheet } from './stat-sheet.rules';

import { StatValues, type Stat } from '@/domain';

const statsOf = (values: Partial<Record<Stat, number>>) =>
  Object.fromEntries(
    (Object.keys(StatValues) as Stat[]).map((stat) => [
      stat,
      values[stat] ?? 0,
    ]),
  ) as Record<Stat, number>;

describe('diffTotals', () => {
  it('keeps the stats that moved, with their signed difference', () => {
    expect(
      diffTotals(
        { strength: 100, agility: 100, robustness: 100 },
        { strength: 108, agility: 100, robustness: 95 },
      ),
    ).toEqual({ strength: 8, robustness: -5 });
  });

  it('leaves no float noise on the rates', () => {
    expect(
      diffTotals({ meleeAbsorption: 16 }, { meleeAbsorption: 17.6 }),
    ).toEqual({ meleeAbsorption: 1.6 });
    expect(addDiffs({ hitDamages: 0.3 }, { hitDamages: -0.1 })).toEqual({
      hitDamages: 0.2,
    });
  });

  it('ignores a stat it had no value for', () => {
    expect(diffTotals({}, { strength: 100 })).toEqual({});
  });
});

describe('addDiffs', () => {
  it('adds up and forgets a stat back to where it was', () => {
    expect(
      addDiffs({ strength: 4, agility: 2 }, { strength: 4, agility: -2 }),
    ).toEqual({ strength: 8 });
  });
});

describe('mergeChanges', () => {
  it('adds up a stat still on screen and restarts its highlight', () => {
    const first = mergeChanges({}, { strength: 4 }, { id: 1, expiresAt: 10 });
    const second = mergeChanges(
      first,
      { strength: 4, agility: 7 },
      { id: 2, expiresAt: 20 },
    );

    expect(second).toEqual({
      strength: { delta: 8, id: 2, expiresAt: 20 },
      agility: { delta: 7, id: 2, expiresAt: 20 },
    });
  });

  it('drops a stat whose changes cancel out', () => {
    const first = mergeChanges({}, { strength: 4 }, { id: 1, expiresAt: 10 });

    expect(
      mergeChanges(first, { strength: -4 }, { id: 2, expiresAt: 20 }),
    ).toEqual({});
  });
});

describe('pruneChanges', () => {
  it('keeps the highlights that have not faded yet', () => {
    expect(
      pruneChanges(
        {
          strength: { delta: 8, id: 1, expiresAt: 10 },
          agility: { delta: 7, id: 2, expiresAt: 30 },
        },
        20,
      ),
    ).toEqual({ agility: { delta: 7, id: 2, expiresAt: 30 } });
  });
});

describe('totalsOf', () => {
  it('reads the total of every line', () => {
    const groups = buildStatSheet(statsOf({ strength: 118 }), statsOf({}));

    expect(totalsOf(groups).strength).toBe(118);
    expect(Object.keys(totalsOf(groups))).toHaveLength(
      Object.keys(StatValues).length +
        DiveStatValues.length +
        FightStatValues.length,
    );
  });
});

describe('describeChanges', () => {
  const groups = buildStatSheet(
    statsOf({ strength: 118, robustness: 95, agility: 107, perception: 106 }),
    statsOf({}),
  );

  it('speaks the new total and the difference of each stat', () => {
    expect(describeChanges({ strength: 8, robustness: -5 }, groups)).toBe(
      'Force 118, plus 8 ; Résistance 95, moins 5',
    );
  });

  it('sums up the stats past the fourth', () => {
    expect(
      describeChanges(
        { strength: 8, agility: 7, robustness: -5, perception: 6, stealth: 1 },
        groups,
      ),
    ).toMatch(/ ; et 1 autre statistique$/);
  });
});

describe('summarizeImpact', () => {
  const groups = buildStatSheet(statsOf({}), statsOf({}));

  it('keeps the biggest moves first, at most four', () => {
    const entries = summarizeImpact(
      { strength: 8, agility: 7, robustness: -12, perception: 6, stealth: 1 },
      groups,
    );

    expect(entries.map(({ stat, delta }) => [stat, delta])).toEqual([
      ['robustness', -12],
      ['strength', 8],
      ['agility', 7],
      ['perception', 6],
    ]);
    expect(entries[0].shortLabel).toBe(StatValues.robustness.tag);
  });

  it('says nothing for an edit that moved no stat', () => {
    expect(summarizeImpact({}, groups)).toEqual([]);
  });
});

describe('fight stats of an edit', () => {
  const before = buildStatSheet(statsOf({ robustness: 100 }), statsOf({}));
  const after = buildStatSheet(statsOf({ robustness: 110 }), statsOf({}));
  const diff = diffTotals(totalsOf(before), totalsOf(after));

  it('moves with the attribute, without being counted nor spoken', () => {
    expect(diff).toEqual({
      robustness: 10,
      meleeAbsorption: 1.6,
      shotAbsorption: 2.3,
    });
    expect(countChangedStats(diff)).toBe(1);
    expect(summarizeImpact(diff, after).map(({ stat }) => stat)).toEqual([
      'robustness',
    ]);
    expect(describeChanges(diff, after)).toBe('Résistance 110, plus 10');
  });
});

describe('dive stats of an edit', () => {
  it('leaves them out of the one-line readout', () => {
    const before = buildStatSheet(statsOf({ computing: 149 }), statsOf({}));
    const after = buildStatSheet(statsOf({ computing: 152 }), statsOf({}));
    const diff = diffTotals(totalsOf(before), totalsOf(after));

    expect(diff).toEqual({ computing: 3, diveStorage: 3 });
    expect(countChangedStats(diff)).toBe(1);
    expect(summarizeImpact(diff, after).map(({ stat }) => stat)).toEqual([
      'computing',
    ]);
  });
});
