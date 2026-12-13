import { describe, expect, it } from 'vite-plus/test';

import { boostDrug, computeDrugEffects, isBoostableDrug } from './drug.rules';
import type { Drug } from './drug.types';

const condor: Drug = {
  id: '1',
  name: 'Condor',
  image: '',
  sideEffects: [
    { property: 'computing', value: 20 },
    { property: 'robustness', value: -60 },
  ],
};

const vulcain: Drug = {
  id: '8',
  name: 'Vulcain',
  image: '',
  sideEffects: [
    { property: 'strength', value: 15 },
    { property: 'agility', value: 15 },
    { property: 'computing', value: -60 },
  ],
};

describe('drug boost', () => {
  it('raises the +20 bonus to the boost and keeps the penalty', () => {
    const effects = computeDrugEffects(boostDrug(condor, 30));

    expect(effects.computing).toBe(30);
    expect(effects.robustness).toBe(-60);
  });

  it('leaves a drug as sold at +20', () => {
    expect(boostDrug(condor, 20)).toBe(condor);
  });

  it('does not boost the drugs without a +20 bonus', () => {
    expect(isBoostableDrug(condor)).toBe(true);
    expect(isBoostableDrug(vulcain)).toBe(false);
    expect(boostDrug(vulcain, 25)).toBe(vulcain);
  });
});
