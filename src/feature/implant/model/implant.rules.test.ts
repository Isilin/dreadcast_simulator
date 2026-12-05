import { describe, expect, it } from 'vite-plus/test';

import {
  MAX_IMPLANTS,
  computeImplantLevelCap,
  computeImplantLevelValue,
  computeImplantsCount,
  describeImplantEffect,
  EMPTY_IMPLANT_FILTERS,
  filterImplants,
  getImplantStats,
} from './implant.rules';
import type { Implant } from './implant.types';

const genie = { name: 'Génie' as const, levelMax: 3 };

describe('computeImplantLevelCap', () => {
  it('is the implant level max while the total limit is far away', () => {
    expect(computeImplantLevelCap({ Génie: 1 }, genie)).toBe(3);
    expect(computeImplantLevelCap({}, genie)).toBe(3);
  });

  it('stops at the remaining room below the total limit', () => {
    const state = { Génie: 1, Brute: MAX_IMPLANTS - 2 };
    expect(computeImplantsCount(state)).toBe(MAX_IMPLANTS - 1);
    expect(computeImplantLevelCap(state, genie)).toBe(2);
  });

  it('never goes below the current level when the limit is already exceeded', () => {
    const state = { Génie: 2, Brute: MAX_IMPLANTS };
    expect(computeImplantLevelCap(state, genie)).toBe(2);
  });
});

describe('computeImplantLevelValue', () => {
  const brute = { valuePerLevel: [5, 10, 15] };

  it('is the whole bonus of the level', () => {
    expect(computeImplantLevelValue(brute, 1)).toBe(5);
    expect(computeImplantLevelValue(brute, 3)).toBe(15);
  });

  it('is 0 when not installed or beyond the known levels', () => {
    expect(computeImplantLevelValue(brute, 0)).toBe(0);
    expect(computeImplantLevelValue(brute, 4)).toBe(0);
  });
});

describe('describeImplantEffect', () => {
  const brute = {
    attributes: ['strength', 'robustness'] as const,
    valuePerLevel: [4, 8, 12],
  };

  it('shows the boosted stats and the bonus of the level', () => {
    expect(
      describeImplantEffect({ ...brute, attributes: [...brute.attributes] }, 2),
    ).toBe('FOR, RES · +8');
  });

  it('shows what the first level gives when not installed', () => {
    expect(
      describeImplantEffect({ ...brute, attributes: [...brute.attributes] }, 0),
    ).toBe('FOR, RES · niv. 1 : +4');
  });

  it('says an effect outside the stats is not simulated', () => {
    expect(
      describeImplantEffect({ attributes: [], valuePerLevel: [0] }, 1),
    ).toBe('Effet non simulé');
  });
});

describe('filterImplants', () => {
  const implant = (
    name: Implant['name'],
    attributes: Implant['attributes'],
    valuePerLevel: number[],
  ): Implant => ({ id: 0, name, levelMax: 5, attributes, valuePerLevel });
  const genie = implant('Génie', ['computing'], [0, 0]);
  const brute = implant('Brute', ['strength', 'robustness'], [4, 8]);
  const geek = implant('Geek', ['computing'], [5, 10]);
  const all = [genie, brute, geek];

  it('puts the implants without a simulated effect last', () => {
    expect(
      filterImplants(all, EMPTY_IMPLANT_FILTERS, {}).map(({ name }) => name),
    ).toEqual(['Brute', 'Geek', 'Génie']);
  });

  it('finds an implant by its name or by a stat it boosts', () => {
    const search = (query: string) =>
      filterImplants(all, { ...EMPTY_IMPLANT_FILTERS, query }, {}).map(
        ({ name }) => name,
      );
    expect(search('bru')).toEqual(['Brute']);
    expect(search('rés')).toEqual(['Brute']);
    expect(search('FOR')).toEqual(['Brute']);
  });

  it('keeps one stat, or the installed implants only', () => {
    expect(
      filterImplants(
        all,
        { ...EMPTY_IMPLANT_FILTERS, stat: 'computing' },
        {},
      ).map(({ name }) => name),
    ).toEqual(['Geek', 'Génie']);
    expect(
      filterImplants(
        all,
        { ...EMPTY_IMPLANT_FILTERS, installedOnly: true },
        { Geek: 2 },
      ).map(({ name }) => name),
    ).toEqual(['Geek']);
  });

  it('lists the stats some implant boosts', () => {
    expect(getImplantStats(all)).toEqual([
      'strength',
      'robustness',
      'computing',
    ]);
  });
});
