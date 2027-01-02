import { describe, expect, it } from 'vite-plus/test';

import {
  detectSpecialization,
  getLittleUsedStats,
  getWeaponSummary,
  type DetectSpecializationInput,
} from './specialization.rules';

import { ItemSpotValue, StatValues, type Stat } from '@/domain';
import type { Item, ItemsState, ItemType } from '@/feature/item';

const raceBase = {
  strength: 100,
  agility: 100,
  robustness: 100,
  perception: 100,
  stealth: 100,
  computing: 100,
  medicine: 100,
  engineering: 100,
  health: 480,
};

const createStats = (
  overrides: Partial<Record<Stat, number>> = {},
): Record<Stat, number> => ({
  ...(Object.fromEntries(
    Object.keys(StatValues).map((stat) => [stat, 0]),
  ) as Record<Stat, number>),
  ...raceBase,
  stamina: 216,
  ...overrides,
});

const detect = (
  overrides: Partial<Record<Stat, number>>,
  weaponTypes: ItemType[] = [],
  hasHealWeapon = false,
) => {
  const input: DetectSpecializationInput = {
    stats: createStats(overrides),
    raceBase,
    weapons: { types: weaponTypes, hasHealWeapon },
  };
  return detectSpecialization(input).code;
};

describe('detectSpecialization', () => {
  it('returns polyvalent for a build without gains', () => {
    expect(detect({})).toBe('polyvalent');
  });

  it('detects the knowledge specializations', () => {
    expect(detect({ medicine: 250 })).toBe('medecin');
    expect(detect({ computing: 240 })).toBe('informaticien');
    expect(detect({ engineering: 230 })).toBe('ingenieur');
  });

  it('detects a stealth build', () => {
    expect(detect({ stealth: 220, agility: 140 })).toBe('furtif');
  });

  it('detects a tank from robustness and health', () => {
    expect(detect({ robustness: 190, health: 480 + 600 })).toBe('tank');
  });

  it('detects fighters according to their weapon', () => {
    expect(detect({ strength: 200, cacDamage: 10 }, ['2handsMelee'])).toBe(
      'combattant_cac',
    );
    expect(detect({ perception: 200, hitDamages: 10 }, ['1handShot'])).toBe(
      'tireur',
    );
  });

  it('does not call a melee build with perception a shooter', () => {
    expect(
      detect({ perception: 180, strength: 160 }, ['1handMelee', '1handMelee']),
    ).toBe('combattant_cac');
  });

  it('prefers support when a heal weapon is equipped', () => {
    expect(detect({ medicine: 300 }, ['2handsMelee'], true)).toBe('soutien');
  });

  it('detects support from team heal', () => {
    expect(detect({ teamHeal: 30 })).toBe('soutien');
  });

  it('returns polyvalent for balanced builds', () => {
    expect(detect({ medicine: 180, computing: 180, engineering: 175 })).toBe(
      'polyvalent',
    );
  });
});

describe('getWeaponSummary', () => {
  it('summarizes the weapons held', () => {
    const staff: Item = {
      id: '606',
      name: 'Cobra F-750',
      image: '',
      tech: 100,
      integrity: 40,
      type: '2handsMelee',
      hands: 2,
      minHeal: 50,
      maxHeal: 150,
    };
    const items = {
      ...(Object.fromEntries(
        ItemSpotValue.map((spot) => [spot, null]),
      ) as ItemsState),
      leftArm: staff,
      rightArm: staff,
    };

    expect(getWeaponSummary(items)).toEqual({
      types: ['2handsMelee', '2handsMelee'],
      hasHealWeapon: true,
    });
  });
});

describe('getLittleUsedStats', () => {
  const littleUsed = (
    overrides: Partial<Record<Stat, number>>,
    weaponTypes: ItemType[] = [],
    hasHealWeapon = false,
    naturalComputing = 100,
  ) =>
    [
      ...getLittleUsedStats({
        stats: createStats(overrides),
        raceBase,
        weapons: { types: weaponTypes, hasHealWeapon },
        naturalComputing,
      }),
    ].sort();

  const DIVE = ['diveActive', 'diveStorage'];
  const CAC = [
    'cacDamage',
    'criticalCacChance',
    'criticalCacDamage',
    'meleeCritical',
  ];
  const SHOT = ['criticalHitDamage', 'hitDamages', 'shotCritical'];
  const ABSORPTION = ['meleeAbsorption', 'shotAbsorption'];
  const FIGHT = [
    ...ABSORPTION,
    'criticalChance',
    'meleeCritical',
    'shotCritical',
  ];

  it('sets the dive and the melee aside for a shooter', () => {
    expect(littleUsed({ perception: 220 }, ['2handsShot'])).toEqual(
      [...CAC, ...DIVE, 'teamHeal'].sort(),
    );
  });

  it('sets the dive and the shots aside for a melee fighter', () => {
    expect(littleUsed({ strength: 220 }, ['2handsMelee'])).toEqual(
      [...SHOT, ...DIVE, 'teamHeal'].sort(),
    );
  });

  it('keeps the dive only for an unarmed hacker', () => {
    expect(littleUsed({ computing: 240 })).toEqual(
      [
        ...CAC,
        ...SHOT,
        ...ABSORPTION,
        'criticalChance',
        'hitRating',
        'raceDamage',
        'teamHeal',
      ].sort(),
    );
  });

  it('keeps the dive of a shooter with nearly as much computing', () => {
    const stats = { perception: 220, computing: 190 };

    expect(littleUsed(stats, ['2handsShot'])).not.toContain('diveStorage');
  });

  it('keeps the combat bonuses of the weapon a tank holds', () => {
    const stats = { robustness: 250 };

    expect(littleUsed(stats)).toEqual(expect.arrayContaining(CAC));
    expect(littleUsed(stats)).not.toContain('meleeAbsorption');
    expect(littleUsed(stats, ['1handMelee'])).toEqual(
      [...SHOT, ...DIVE, 'teamHeal'].sort(),
    );
  });

  it('does not count a heal weapon as a fighting one', () => {
    const stats = littleUsed({ medicine: 250 }, ['2handsMelee'], true);

    expect(stats).toEqual(expect.arrayContaining(CAC));
    expect(stats).not.toContain('teamHeal');
  });

  it('keeps everything without a marked specialization, once it can dive', () => {
    expect(littleUsed({})).toEqual([...DIVE, ...FIGHT].sort());
    expect(littleUsed({ computing: 155 }, [], false, 150)).not.toContain(
      'diveActive',
    );
    expect(
      littleUsed({ medicine: 180, computing: 180, engineering: 175 }),
    ).toEqual([...FIGHT].sort());
  });

  it('shows the fight of an unmarked build with the weapon it holds', () => {
    expect(littleUsed({}, ['1handMelee'])).toEqual(
      [...DIVE, 'shotCritical'].sort(),
    );
    expect(littleUsed({}, ['1handMelee', '1handShot'])).toEqual(DIVE);
    expect(littleUsed({}, ['2handsMelee'], true)).toEqual(
      expect.arrayContaining(FIGHT),
    );
  });
});
