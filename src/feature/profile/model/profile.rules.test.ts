import { describe, expect, it } from 'vite-plus/test';

import { describeRaceTraits } from './profile.rules';
import type { Race } from './profile.types';

const human: Race = {
  type: 'Humain',
  strength: 100,
  agility: 100,
  robustness: 100,
  computing: 100,
  health: 480,
};

describe('describeRaceTraits', () => {
  it('lists the largest gaps with the human first', () => {
    const orc: Race = {
      ...human,
      type: 'Orc',
      strength: 150,
      agility: 75,
      computing: 60,
      health: 500,
    };

    expect(
      describeRaceTraits(orc, human, 3).map(({ tag, change }) => [tag, change]),
    ).toEqual([
      ['FOR', '+50'],
      ['INF', '−40'],
      ['AGI', '−25'],
    ]);
  });

  it('has nothing to say about the human itself', () => {
    expect(describeRaceTraits(human, human)).toEqual([]);
  });
});
