import {
  computeDiveActive,
  computeDiveStorage,
  DiveStatValues,
} from './dive.rules';
import { isFightStat } from './fight.rules';
import type { SheetStat } from './sheet-stat.rules';

import {
  SkillValues,
  type Skill,
  type Specialization,
  type Stat,
} from '@/domain';
import {
  isHealWeapon,
  type Item,
  type ItemsState,
  type ItemType,
} from '@/feature/item';

/** Below this total skill gain, a build has no marked specialization. */
const MIN_TOTAL_SCORE = 30;
/** Minimal share of the best specialization among all scores. */
const MIN_BEST_SHARE = 0.35;
/** Minimal lead of the best specialization over the second one. */
const MIN_LEAD_SHARE = 0.08;
/** Weight of a mismatching weapon (e.g. perception with a melee weapon). */
const WEAPON_MISMATCH_FACTOR = 0.4;
/** Health points counting as one skill point for the tank score. */
const HEALTH_POINTS_PER_SCORE = 10;
/** Secondary damage stats are small numbers: weight them up. */
const SECONDARY_STAT_WEIGHT = 2;
const TEAM_HEAL_WEIGHT = 3;

export interface SpecializationWeapons {
  types: ItemType[];
  hasHealWeapon: boolean;
}

export interface DetectSpecializationInput {
  stats: Record<Stat, number>;
  /** Race base values (skills and health), used to measure the build gains. */
  raceBase: Partial<Record<Stat, number>> | undefined;
  weapons: SpecializationWeapons;
}

export interface SpecializationDetection {
  code: Specialization;
  scores: Record<Exclude<Specialization, 'polyvalent'>, number>;
}

const MELEE_TYPES: readonly ItemType[] = ['1handMelee', '2handsMelee'];
const SHOT_TYPES: readonly ItemType[] = ['1handShot', '2handsShot'];

/**
 * Weapons held in the arms, as used by the specialization detection.
 */
export const getWeaponSummary = (items: ItemsState): SpecializationWeapons => {
  const weapons = [items.leftArm, items.rightArm].filter(
    (item): item is Item => item !== null,
  );

  return {
    types: weapons.map((item) => item.type),
    hasHealWeapon: weapons.some((item) => isHealWeapon(item)),
  };
};

const positive = (value: number) => (value > 0 ? value : 0);

const weaponFactor = (weapons: ItemType[], expected: readonly ItemType[]) => {
  const handWeapons = weapons.filter(
    (type) => MELEE_TYPES.includes(type) || SHOT_TYPES.includes(type),
  );
  if (handWeapons.length === 0) return 1;
  return handWeapons.some((type) => expected.includes(type))
    ? 1
    : WEAPON_MISMATCH_FACTOR;
};

/**
 * Suggests a specialization from the final stats of a build. The author can
 * override it when publishing; the detected value is stored alongside.
 */
export const detectSpecialization = ({
  stats,
  raceBase,
  weapons,
}: DetectSpecializationInput): SpecializationDetection => {
  const gain = Object.fromEntries(
    SkillValues.map((skill) => [
      skill,
      positive(stats[skill] - (raceBase?.[skill] ?? 100)),
    ]),
  ) as Record<Skill, number>;

  const healthGain = positive(stats.health - (raceBase?.health ?? 0));

  const scores: SpecializationDetection['scores'] = {
    medecin: gain.medicine,
    informaticien: gain.computing,
    ingenieur: gain.engineering,
    furtif: gain.stealth + 0.25 * gain.agility,
    tank: gain.robustness + healthGain / HEALTH_POINTS_PER_SCORE,
    combattant_cac:
      (gain.strength + positive(stats.cacDamage) * SECONDARY_STAT_WEIGHT) *
      weaponFactor(weapons.types, MELEE_TYPES),
    tireur:
      (gain.perception + positive(stats.hitDamages) * SECONDARY_STAT_WEIGHT) *
      weaponFactor(weapons.types, SHOT_TYPES),
    soutien: positive(stats.teamHeal) * TEAM_HEAL_WEIGHT,
  };

  if (weapons.hasHealWeapon) {
    return { code: 'soutien', scores };
  }

  const ranked = (
    Object.entries(scores) as Array<[keyof typeof scores, number]>
  ).sort((a, b) => b[1] - a[1]);
  const total = ranked.reduce((sum, [, score]) => sum + score, 0);

  if (total < MIN_TOTAL_SCORE) {
    return { code: 'polyvalent', scores };
  }

  const [best, second] = ranked;
  const bestShare = best[1] / total;
  const lead = (best[1] - (second?.[1] ?? 0)) / total;

  if (bestShare < MIN_BEST_SHARE || lead < MIN_LEAD_SHARE) {
    return { code: 'polyvalent', scores };
  }

  return { code: best[0], scores };
};

/**
 * Stats only some builds care about. The attributes, the health and the like
 * matter to all of them (prerequisites) and are not listed.
 */
const SPECIALIZED_STATS: ReadonlyArray<{
  stats: readonly SheetStat[];
  usefulTo: readonly Specialization[];
}> = [
  {
    stats: [
      'cacDamage',
      'criticalCacChance',
      'criticalCacDamage',
      'meleeCritical',
    ],
    usefulTo: ['combattant_cac'],
  },
  {
    stats: ['hitDamages', 'criticalHitDamage', 'shotCritical'],
    usefulTo: ['tireur'],
  },
  {
    stats: ['hitRating', 'raceDamage', 'criticalChance'],
    usefulTo: ['combattant_cac', 'tireur'],
  },
  {
    stats: ['meleeAbsorption', 'shotAbsorption'],
    usefulTo: ['tank', 'combattant_cac', 'tireur'],
  },
  { stats: ['teamHeal'], usefulTo: ['medecin', 'soutien'] },
  { stats: DiveStatValues, usefulTo: ['informaticien'] },
];

/** A specialization this close to the best score counts as well. */
const SECONDARY_SCORE_SHARE = 0.5;

export interface LittleUsedStatsInput extends DetectSpecializationInput {
  /** Computing from the race and the implants alone. */
  naturalComputing: number;
}

/**
 * Specializations of the weapons held: a tank or a stealth build fights with
 * them too. A heal weapon is melee or shot by its type only.
 */
const fightersOf = ({
  types,
  hasHealWeapon,
}: SpecializationWeapons): Specialization[] => {
  if (hasHealWeapon) return [];
  const fighters: Specialization[] = [];
  if (types.some((type) => MELEE_TYPES.includes(type))) {
    fighters.push('combattant_cac');
  }
  if (types.some((type) => SHOT_TYPES.includes(type))) fighters.push('tireur');
  return fighters;
};

const statsUselessTo = (useful: ReadonlySet<Specialization>): SheetStat[] =>
  SPECIALIZED_STATS.filter(
    ({ usefulTo }) => !usefulTo.some((name) => useful.has(name)),
  ).flatMap(({ stats }) => stats);

/**
 * Stats that do not matter to a build, from its specialization, the ones it
 * comes close to and the weapon it holds. A build without a marked
 * specialization keeps them all, except the dive ones until it has a class
 * and the fight ones until it holds a weapon.
 */
export const getLittleUsedStats = ({
  naturalComputing,
  ...input
}: LittleUsedStatsInput): ReadonlySet<SheetStat> => {
  const { code, scores } = detectSpecialization(input);

  if (code === 'polyvalent') {
    const canDive =
      computeDiveStorage(input.stats.computing) > 0 ||
      computeDiveActive(naturalComputing) > 0;
    return new Set<SheetStat>([
      ...(canDive ? [] : DiveStatValues),
      ...statsUselessTo(new Set(fightersOf(input.weapons))).filter(isFightStat),
    ]);
  }

  const useful = new Set<Specialization>([code, ...fightersOf(input.weapons)]);
  const best = Math.max(...Object.values(scores));
  (Object.keys(scores) as Array<keyof typeof scores>).forEach((key) => {
    if (best > 0 && scores[key] >= best * SECONDARY_SCORE_SHARE) {
      useful.add(key);
    }
  });

  return new Set(statsUselessTo(useful));
};
