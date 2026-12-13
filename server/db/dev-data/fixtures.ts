import type { MigrationConnection } from '../migrate.js';

/**
 * Building blocks of the development data (test accounts, demo): builds as
 * the workbench saves them, publications through public.community_publish,
 * subscriptions. Run on the connection's own role (owner of the tables), so
 * row level security does not apply.
 */

export const SPECIALIZATIONS = [
  'medecin',
  'informaticien',
  'ingenieur',
  'combattant_cac',
  'tireur',
  'furtif',
  'tank',
  'soutien',
  'polyvalent',
] as const;
export type Specialization = (typeof SPECIALIZATIONS)[number];

export const ITEM_SPOTS = [
  'head',
  'chest',
  'legs',
  'feet',
  'secondary',
  'leftArm',
  'rightArm',
] as const;

/** Small deterministic generator (mulberry32): same seed, same data. */
export const makeRandom = (seed: number) => {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
  return {
    next,
    /** Integer in [min, max]. */
    int: (min: number, max: number) =>
      min + Math.floor(next() * (max - min + 1)),
    pick: <T>(values: ReadonlyArray<T>): T =>
      values[Math.floor(next() * values.length)] as T,
  };
};
export type Random = ReturnType<typeof makeRandom>;

interface CatalogItem {
  readonly id: string;
  readonly tech: number;
}

export interface Catalog {
  /** Items of each type, heal weapons apart. */
  readonly items: ReadonlyMap<string, ReadonlyArray<CatalogItem>>;
  readonly healWeapons: ReadonlyArray<CatalogItem & { readonly type: string }>;
  readonly kits: ReadonlyMap<string, ReadonlyArray<CatalogItem>>;
  readonly races: ReadonlyArray<string>;
  readonly drugs: ReadonlyArray<string>;
}

const groupByType = (
  rows: ReadonlyArray<Record<string, unknown>>,
): Map<string, Array<CatalogItem>> => {
  const byType = new Map<string, Array<CatalogItem>>();
  for (const row of rows) {
    const type = String(row.type);
    byType.set(type, [
      ...(byType.get(type) ?? []),
      { id: String(row.id), tech: Number(row.tech) },
    ]);
  }
  return byType;
};

export const readCatalog = async (
  connection: MigrationConnection,
): Promise<Catalog> => {
  const items = await connection.query(
    `SELECT id, type::text AS type, tech, min_heal IS NOT NULL AS heal
       FROM public.item ORDER BY type, tech, id`,
  );
  const kits = await connection.query(
    'SELECT id, type::text AS type, tech FROM public.kit ORDER BY type, tech, id',
  );
  const races = await connection.query(
    'SELECT type::text AS type FROM public.race ORDER BY type',
  );
  const drugs = await connection.query(
    'SELECT id FROM public.drug ORDER BY id',
  );
  return {
    items: groupByType(items.rows.filter((row) => !row.heal)),
    healWeapons: items.rows
      .filter((row) => row.heal)
      .map((row) => ({
        id: String(row.id),
        type: String(row.type),
        tech: Number(row.tech),
      })),
    kits: groupByType(kits.rows),
    races: races.rows.map((row) => String(row.type)),
    drugs: drugs.rows.map((row) => String(row.id)),
  };
};

const WEAPON_TYPE: Record<Specialization, string> = {
  medecin: '1handShot',
  informaticien: '1handShot',
  ingenieur: '1handMelee',
  combattant_cac: '2handsMelee',
  tireur: '2handsShot',
  furtif: '1handMelee',
  tank: '1handMelee',
  soutien: '1handShot',
  polyvalent: '1handShot',
};

/** Specializations that carry a heal weapon when the catalogue has one. */
const HEALERS: ReadonlyArray<Specialization> = ['medecin', 'soutien'];

const IMPLANTS: Record<Specialization, Record<string, number>> = {
  medecin: { Urgentiste: 2, Scientifique: 1 },
  informaticien: { Geek: 2, Génie: 1 },
  ingenieur: { Ingénieur: 2, 'La Main Bleue': 1 },
  combattant_cac: { Brute: 2, Enragé: 1 },
  tireur: { "Tireur d'élite": 2, 'Oeil de lynx': 1 },
  furtif: { Ninja: 2, Rôdeur: 1 },
  tank: { "Peau d'acier": 2, 'Sain et sauf': 1 },
  soutien: { 'Aide de camp': 2, Inépuisable: 1 },
  polyvalent: { Polyvalent: 2, Chanceux: 1 },
};

export interface BuildSpec {
  readonly name: string;
  readonly specialization: Specialization;
  readonly race: string;
  readonly gender: 'male' | 'female';
  /** One kit on each equipped piece that has room for it. */
  readonly withKits?: boolean;
  readonly withDrug?: boolean;
}

/** A build as the workbench saves it (persistence.service.ts). */
export const buildSnapshot = (
  spec: BuildSpec,
  variant: number,
  catalog: Catalog,
): Record<string, unknown> => {
  const pick = (
    pool: ReadonlyArray<CatalogItem> | undefined,
  ): CatalogItem | null =>
    pool && pool.length > 0
      ? (pool[(variant * 3) % pool.length] ?? null)
      : null;

  const weapon =
    HEALERS.includes(spec.specialization) && catalog.healWeapons.length > 0
      ? pick(catalog.healWeapons)
      : pick(catalog.items.get(WEAPON_TYPE[spec.specialization]));
  const weaponType =
    catalog.healWeapons.find((heal) => heal.id === weapon?.id)?.type ??
    WEAPON_TYPE[spec.specialization];

  const pieces = new Map<string, { item: CatalogItem; type: string } | null>(
    ITEM_SPOTS.map((spot) => {
      if (spot === 'leftArm') {
        return [spot, null];
      }
      if (spot === 'rightArm') {
        return [spot, weapon ? { item: weapon, type: weaponType } : null];
      }
      const item = pick(catalog.items.get(spot));
      return [spot, item ? { item, type: spot } : null];
    }),
  );

  const kitsOf = (spot: string) => {
    const piece = pieces.get(spot);
    if (!spec.withKits || !piece) {
      return [];
    }
    const kit = (catalog.kits.get(piece.type) ?? []).find(
      ({ tech }) => tech <= piece.item.tech,
    );
    return kit ? [{ id: kit.id, number: 1 }] : [];
  };

  return {
    name: spec.name,
    profile: { race: spec.race, gender: spec.gender },
    implants: IMPLANTS[spec.specialization],
    items: Object.fromEntries(
      ITEM_SPOTS.map((spot) => {
        const piece = pieces.get(spot);
        return [spot, piece ? { id: piece.item.id } : null];
      }),
    ),
    kits: Object.fromEntries(ITEM_SPOTS.map((spot) => [spot, kitsOf(spot)])),
    drug: spec.withDrug
      ? (catalog.drugs[variant % catalog.drugs.length] ?? null)
      : null,
    titles: [],
  };
};

const BASE_STATS: Record<string, number> = {
  strength: 100,
  agility: 100,
  robustness: 100,
  perception: 100,
  stealth: 100,
  computing: 100,
  medicine: 100,
  engineering: 100,
  health: 480,
  stamina: 300,
  integrity: 120,
  speed: 100,
  initiative: 0,
  armor: 0,
  raceDamage: 0,
  hitRating: 0,
  teamHeal: 0,
  cacDamage: 0,
  criticalCacChance: 0,
  criticalCacDamage: 0,
  hitDamages: 0,
  criticalHitDamage: 0,
};

const STRENGTHS: Record<Specialization, Record<string, number>> = {
  medecin: { medicine: 175, teamHeal: 60, perception: 115 },
  informaticien: { computing: 175, perception: 120, hitRating: 40 },
  ingenieur: { engineering: 170, strength: 125, cacDamage: 25 },
  combattant_cac: {
    strength: 165,
    agility: 130,
    cacDamage: 55,
    criticalCacChance: 12,
    criticalCacDamage: 80,
  },
  tireur: {
    perception: 160,
    agility: 140,
    hitRating: 82,
    hitDamages: 48,
    criticalHitDamage: 72,
  },
  furtif: { stealth: 170, agility: 145, cacDamage: 30, criticalCacChance: 18 },
  tank: { robustness: 175, health: 640, integrity: 210, stamina: 360 },
  soutien: { medicine: 135, teamHeal: 40, stamina: 380, robustness: 125 },
  polyvalent: {
    strength: 120,
    agility: 120,
    robustness: 120,
    perception: 120,
    hitRating: 30,
    cacDamage: 20,
  },
};

/**
 * Plausible stats of a build (same keys as private.community_stat_keys()):
 * the specialization's strengths, varied by up to 12 %.
 */
export const statsFor = (
  specialization: Specialization,
  random: Random,
): Record<string, number> =>
  Object.fromEntries(
    Object.entries({ ...BASE_STATS, ...STRENGTHS[specialization] }).map(
      ([key, value]) => [key, Math.round(value * (1 + random.next() * 0.12))],
    ),
  );

export const insertPlayer = (
  connection: MigrationConnection,
  {
    dreadcastId,
    name,
    role,
  }: { dreadcastId: string; name: string; role: 'admin' | 'user' },
) =>
  connection.query(
    'INSERT INTO public.player (dreadcast_id, name, role) VALUES ($1, $2, $3)',
    [dreadcastId, name, role],
  );

/** Appends a build: its slot follows the creation order (`order`). */
export const insertBuild = (
  connection: MigrationConnection,
  userId: string,
  snapshot: Record<string, unknown>,
  order: number,
) =>
  connection.query(
    `INSERT INTO public.build (user_id, snapshot, saved_at, created_at, updated_at)
     VALUES ($1, $2::jsonb, now(), now() + make_interval(secs => $3),
             now() + make_interval(secs => $3))`,
    [userId, JSON.stringify(snapshot), order],
  );

export const LIFETIME_END = '9999-12-31T23:59:59.999Z';

/**
 * A subscription granted by `grantedBy`, dated from now(): `startsIn` and
 * `endsIn` are SQL intervals (`endsIn` null for a lifetime plan).
 */
export const grantSubscription = (
  connection: MigrationConnection,
  {
    userId,
    planCode,
    startsIn,
    endsIn,
    grantedBy,
  }: {
    userId: string;
    planCode: string;
    startsIn: string;
    endsIn: string | null;
    grantedBy: string;
  },
) =>
  connection.query(
    `INSERT INTO public.subscription
       (user_id, plan_code, plan_name, price_cents, starts_at, ends_at, granted_at, granted_by)
     SELECT $1, p.code, p.label, p.price_cents,
            now() + $3::interval,
            coalesce(now() + $4::interval, $5::timestamptz),
            least(now(), now() + $3::interval),
            $6
       FROM public.subscription_plan p
      WHERE p.code = $2`,
    [userId, planCode, startsIn, endsIn, LIFETIME_END, grantedBy],
  );

/** Marks the subscriptions that only let the seed publish. */
const SEED_PLAN_NAME = '__seed_publishing__';

/**
 * Publishes the author's build of `slot` as public.community_publish does
 * for them: the author gets a subscription for the time of the call (an
 * expired author was a subscriber when publishing), removed afterwards.
 * Returns the publication id. Must run inside a transaction.
 */
export const publishBuild = async (
  connection: MigrationConnection,
  {
    authorId,
    slot,
    title,
    description,
    specialization,
    stats,
  }: {
    authorId: string;
    slot: number;
    title: string;
    description: string | null;
    specialization: Specialization;
    stats: Record<string, number>;
  },
): Promise<string> => {
  await connection.query(
    `INSERT INTO public.subscription
       (user_id, plan_code, plan_name, price_cents, starts_at, ends_at)
     SELECT $1, p.code, $2, p.price_cents, now() - interval '1 day', now() + interval '1 day'
       FROM public.subscription_plan p ORDER BY p.sort_order LIMIT 1`,
    [authorId, SEED_PLAN_NAME],
  );
  await connection.query(
    "SELECT set_config('app.user_id', $1, true), set_config('app.role', 'user', true)",
    [authorId],
  );
  const { rows } = await connection.query(
    `SELECT public.community_publish(
       p_slot => $1, p_title => $2, p_description => $3,
       p_specialization => $4, p_detected_specialization => $4,
       p_stats => $5::jsonb) AS id`,
    [slot, title, description, specialization, JSON.stringify(stats)],
  );
  await connection.query(
    "SELECT set_config('app.user_id', '', true), set_config('app.role', '', true)",
  );
  await connection.query(
    'DELETE FROM public.subscription WHERE user_id = $1 AND plan_name = $2',
    [authorId, SEED_PLAN_NAME],
  );
  return String(rows[0]?.id);
};

/** Runs `work` in one transaction. */
export const inTransaction = async (
  connection: MigrationConnection,
  work: () => Promise<void>,
): Promise<void> => {
  await connection.query('BEGIN');
  try {
    await work();
    await connection.query('COMMIT');
  } catch (error) {
    await connection.query('ROLLBACK');
    throw error;
  }
};
