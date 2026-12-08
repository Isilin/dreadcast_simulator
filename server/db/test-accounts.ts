import type { MigrationConnection } from './migrate.js';

/**
 * Test accounts of the previews and of the local API: one per profile the
 * simulator tells apart, each with builds of its own. Their ids (0000x) are
 * below any Dreadcast character's. Never in production: only the preview
 * build (preview.ts) and the local API (local-pglite.ts) seed them.
 */
export interface TestAccount {
  readonly dreadcastId: string;
  readonly name: string;
  readonly role: 'admin' | 'user';
  /** What the account stands for, shown by the account switcher. */
  readonly description: string;
}

export const TEST_ADMIN_ID = '00001';

export const TEST_ACCOUNTS: ReadonlyArray<TestAccount> = [
  {
    dreadcastId: TEST_ADMIN_ID,
    name: 'Admin test',
    role: 'admin',
    description: 'Administrateur, sans abonnement',
  },
  {
    dreadcastId: '00002',
    name: 'Inscrit gratuit',
    role: 'user',
    description: 'Sans abonnement, 5 builds sur 5',
  },
  {
    dreadcastId: '00003',
    name: 'Abonné 1 an',
    role: 'user',
    description: 'Abonnement 1 an en cours, un build publié',
  },
  {
    dreadcastId: '00004',
    name: 'Abonné illimité',
    role: 'user',
    description: 'Abonnement illimité, un build publié',
  },
  {
    dreadcastId: '00005',
    name: 'Abonné expiré',
    role: 'user',
    description: 'Abonnement terminé hier, auteur gelé',
  },
  {
    dreadcastId: '00006',
    name: 'Expire bientôt',
    role: 'user',
    description: 'Abonnement 1 an qui finit dans 2 jours',
  },
];

export const isTestAccountId = (dreadcastId: string): boolean =>
  TEST_ACCOUNTS.some((account) => account.dreadcastId === dreadcastId);

const ITEM_SPOTS = [
  'head',
  'chest',
  'legs',
  'feet',
  'secondary',
  'leftArm',
  'rightArm',
] as const;

type Archetype = 'shooter' | 'melee' | 'tank';

const WEAPON_TYPE: Record<Archetype, string> = {
  shooter: '1handShot',
  melee: '1handMelee',
  tank: '1handMelee',
};

const IMPLANTS: Record<Archetype, Record<string, number>> = {
  shooter: { "Tireur d'élite": 3, 'Oeil de lynx': 2 },
  melee: { Brute: 3, Enragé: 2 },
  tank: { "Peau d'acier": 3, 'Sain et sauf': 2 },
};

const SPECIALIZATION: Record<Archetype, string> = {
  shooter: 'tireur',
  melee: 'combattant_cac',
  tank: 'tank',
};

/** Same keys as private.community_stat_keys(), plausible values. */
const STATS: Record<Archetype, Record<string, number>> = {
  shooter: {
    strength: 110,
    agility: 140,
    robustness: 105,
    perception: 160,
    stealth: 100,
    computing: 100,
    medicine: 100,
    engineering: 100,
    health: 480,
    stamina: 300,
    integrity: 120,
    speed: 105,
    raceDamage: 0,
    hitRating: 82,
    teamHeal: 0,
    cacDamage: 0,
    criticalCacChance: 0,
    criticalCacDamage: 0,
    hitDamages: 48,
    criticalHitDamage: 72,
  },
  melee: {
    strength: 165,
    agility: 130,
    robustness: 125,
    perception: 100,
    stealth: 100,
    computing: 100,
    medicine: 100,
    engineering: 100,
    health: 520,
    stamina: 320,
    integrity: 140,
    speed: 110,
    raceDamage: 5,
    hitRating: 0,
    teamHeal: 0,
    cacDamage: 55,
    criticalCacChance: 12,
    criticalCacDamage: 80,
    hitDamages: 0,
    criticalHitDamage: 0,
  },
  tank: {
    strength: 130,
    agility: 100,
    robustness: 175,
    perception: 100,
    stealth: 100,
    computing: 100,
    medicine: 100,
    engineering: 100,
    health: 640,
    stamina: 360,
    integrity: 210,
    speed: 95,
    raceDamage: 0,
    hitRating: 0,
    teamHeal: 0,
    cacDamage: 30,
    criticalCacChance: 5,
    criticalCacDamage: 50,
    hitDamages: 0,
    criticalHitDamage: 0,
  },
};

interface BuildSeed {
  readonly name: string;
  readonly archetype: Archetype;
  readonly race: string;
  readonly gender: 'male' | 'female';
  /** Published in the Communauté under this title. */
  readonly publishAs?: string;
}

interface SubscriptionSeed {
  readonly planCode: string;
  /** SQL intervals from now(). */
  readonly startsIn: string;
  readonly endsIn: string | null;
}

const SEEDS: Record<
  string,
  {
    readonly subscription?: SubscriptionSeed;
    readonly builds: ReadonlyArray<BuildSeed>;
  }
> = {
  '00001': {
    builds: [
      {
        name: 'Tireur admin',
        archetype: 'shooter',
        race: 'Humain',
        gender: 'female',
      },
    ],
  },
  '00002': {
    builds: [
      { name: 'Tireur', archetype: 'shooter', race: 'Elfe', gender: 'female' },
      { name: 'Bagarreur', archetype: 'melee', race: 'Orc', gender: 'male' },
      { name: 'Rempart', archetype: 'tank', race: 'Nain', gender: 'male' },
      { name: 'Sniper', archetype: 'shooter', race: 'Humain', gender: 'male' },
      { name: 'Cogneur', archetype: 'melee', race: 'Troll', gender: 'female' },
    ],
  },
  '00003': {
    subscription: {
      planCode: 'annual_1',
      startsIn: '-3 days',
      endsIn: '1 month -3 days',
    },
    builds: [
      {
        name: 'Tireuse elfe',
        archetype: 'shooter',
        race: 'Elfe',
        gender: 'female',
        publishAs: 'Tireuse elfe de précision',
      },
      { name: 'Essai CAC', archetype: 'melee', race: 'Humain', gender: 'male' },
    ],
  },
  '00004': {
    subscription: { planCode: 'lifetime', startsIn: '-60 days', endsIn: null },
    builds: [
      {
        name: 'Orc au corps à corps',
        archetype: 'melee',
        race: 'Orc',
        gender: 'male',
        publishAs: 'Orc frappeur au corps à corps',
      },
      { name: 'Tank nain', archetype: 'tank', race: 'Nain', gender: 'female' },
    ],
  },
  '00005': {
    subscription: {
      planCode: 'annual_1',
      startsIn: '-1 month -1 day',
      endsIn: '-1 day',
    },
    builds: [
      {
        name: 'Rempart troll',
        archetype: 'tank',
        race: 'Troll',
        gender: 'male',
        publishAs: 'Rempart troll increvable',
      },
    ],
  },
  '00006': {
    subscription: {
      planCode: 'annual_1',
      startsIn: '-1 month 2 days',
      endsIn: '2 days',
    },
    builds: [
      {
        name: 'Tireur humain',
        archetype: 'shooter',
        race: 'Humain',
        gender: 'male',
      },
    ],
  },
};

/** Reviews and favourites, once every publication exists. */
const REVIEWS = [{ reviewer: '00003', author: '00004', stars: 4 }];
const FAVORITES = [{ user: '00003', author: '00004' }];

const LIFETIME_END = '9999-12-31T23:59:59.999Z';

type ItemsByType = ReadonlyMap<string, ReadonlyArray<string>>;

const readItems = async (
  connection: MigrationConnection,
): Promise<ItemsByType> => {
  const { rows } = await connection.query(
    'SELECT id, type::text AS type FROM public.item ORDER BY type, tech, id',
  );
  const byType = new Map<string, Array<string>>();
  for (const row of rows) {
    const type = String(row.type);
    byType.set(type, [...(byType.get(type) ?? []), String(row.id)]);
  }
  return byType;
};

/** A build as the workbench saves it (persistence.service.ts). */
const buildSnapshot = (
  build: BuildSeed,
  variant: number,
  items: ItemsByType,
): Record<string, unknown> => {
  const pick = (type: string) => {
    const ids = items.get(type) ?? [];
    const id = ids.length > 0 ? ids[(variant * 3) % ids.length] : undefined;
    return id ? { id } : null;
  };
  const armour = (spot: string) =>
    spot === 'leftArm'
      ? null
      : spot === 'rightArm'
        ? pick(WEAPON_TYPE[build.archetype])
        : pick(spot);

  return {
    name: build.name,
    profile: { race: build.race, gender: build.gender },
    implants: IMPLANTS[build.archetype],
    items: Object.fromEntries(ITEM_SPOTS.map((spot) => [spot, armour(spot)])),
    kits: Object.fromEntries(ITEM_SPOTS.map((spot) => [spot, []])),
    drug: null,
    titles: [],
  };
};

/**
 * Puts the test accounts back as described above: they and everything they
 * own (builds, subscriptions, publications, reviews, sessions) are deleted
 * then created again, so every preview build starts them afresh. Runs on the
 * connection's own role, a superuser or the owner of the tables: row level
 * security does not apply, the publications go through
 * public.community_publish as their author.
 */
export const seedTestAccounts = async (
  connection: MigrationConnection,
): Promise<void> => {
  const ids = TEST_ACCOUNTS.map((account) => account.dreadcastId);
  const items = await readItems(connection);

  await connection.query('BEGIN');
  try {
    await connection.query(
      'DELETE FROM public.player WHERE dreadcast_id = ANY($1::text[])',
      [ids],
    );
    for (const account of TEST_ACCOUNTS) {
      await connection.query(
        'INSERT INTO public.player (dreadcast_id, name, role) VALUES ($1, $2, $3)',
        [account.dreadcastId, account.name, account.role],
      );
    }

    const publications = new Map<string, string>();
    let variant = 0;
    for (const [dreadcastId, seed] of Object.entries(SEEDS)) {
      const { subscription } = seed;
      if (subscription) {
        // Running while the builds are published: an expired author was a
        // subscriber when publishing. Its real dates come afterwards.
        await connection.query(
          `INSERT INTO public.subscription
             (user_id, plan_code, plan_name, price_cents, starts_at, ends_at, granted_by)
           SELECT $1, p.code, p.label, p.price_cents,
                  now() - interval '1 day', now() + interval '1 day', $2
             FROM public.subscription_plan p
            WHERE p.code = $3`,
          [dreadcastId, TEST_ADMIN_ID, subscription.planCode],
        );
      }

      for (const [index, build] of seed.builds.entries()) {
        // Distinct creation times: slots follow the creation order.
        await connection.query(
          `INSERT INTO public.build (user_id, snapshot, saved_at, created_at, updated_at)
           VALUES ($1, $2::jsonb, now(), now() + make_interval(secs => $3),
                   now() + make_interval(secs => $3))`,
          [
            dreadcastId,
            JSON.stringify(buildSnapshot(build, variant, items)),
            index,
          ],
        );
        variant += 1;
      }

      for (const [index, build] of seed.builds.entries()) {
        if (!build.publishAs) {
          continue;
        }
        await connection.query(
          "SELECT set_config('app.user_id', $1, true), set_config('app.role', 'user', true)",
          [dreadcastId],
        );
        const { rows } = await connection.query(
          `SELECT public.community_publish(
             p_slot => $1, p_title => $2, p_description => $3,
             p_specialization => $4, p_detected_specialization => $4,
             p_stats => $5::jsonb) AS id`,
          [
            index + 1,
            build.publishAs,
            `Build de test du compte ${dreadcastId}.`,
            SPECIALIZATION[build.archetype],
            JSON.stringify(STATS[build.archetype]),
          ],
        );
        publications.set(dreadcastId, String(rows[0]?.id));
      }
      await connection.query(
        "SELECT set_config('app.user_id', '', true), set_config('app.role', '', true)",
      );

      if (subscription) {
        await connection.query(
          `UPDATE public.subscription
              SET starts_at = now() + $2::interval,
                  ends_at = coalesce(now() + $3::interval, $4::timestamptz)
            WHERE user_id = $1`,
          [
            dreadcastId,
            subscription.startsIn,
            subscription.endsIn,
            LIFETIME_END,
          ],
        );
      }
    }

    for (const review of REVIEWS) {
      await connection.query(
        `INSERT INTO public.community_review (publication_id, reviewer_id, stars)
         VALUES ($1, $2, $3)`,
        [publications.get(review.author), review.reviewer, review.stars],
      );
    }
    for (const favorite of FAVORITES) {
      await connection.query(
        `INSERT INTO public.community_favorite (publication_id, user_id)
         VALUES ($1, $2)`,
        [publications.get(favorite.author), favorite.user],
      );
    }

    await connection.query('COMMIT');
  } catch (error) {
    await connection.query('ROLLBACK');
    throw error;
  }
};
