import type { MigrationConnection } from '../migrate.js';
import {
  buildSnapshot,
  grantSubscription,
  inTransaction,
  insertBuild,
  insertPlayer,
  makeRandom,
  publishBuild,
  readCatalog,
  statsFor,
  type BuildSpec,
} from './fixtures.js';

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

export const TEST_ACCOUNT_IDS = TEST_ACCOUNTS.map(
  (account) => account.dreadcastId,
);

interface AccountBuild extends BuildSpec {
  /** Published in the Communauté under this title. */
  readonly publishAs?: string;
}

interface AccountSeed {
  readonly subscription?: {
    readonly planCode: string;
    /** SQL intervals from now(); `endsIn` null for a lifetime plan. */
    readonly startsIn: string;
    readonly endsIn: string | null;
  };
  readonly builds: ReadonlyArray<AccountBuild>;
}

const SEEDS: Record<string, AccountSeed> = {
  '00001': {
    builds: [
      {
        name: 'Tireur admin',
        specialization: 'tireur',
        race: 'Humain',
        gender: 'female',
      },
    ],
  },
  '00002': {
    builds: [
      {
        name: 'Tireur',
        specialization: 'tireur',
        race: 'Elfe',
        gender: 'female',
      },
      {
        name: 'Bagarreur',
        specialization: 'combattant_cac',
        race: 'Orc',
        gender: 'male',
      },
      {
        name: 'Rempart',
        specialization: 'tank',
        race: 'Nain',
        gender: 'male',
        withKits: true,
      },
      {
        name: 'Soigneur',
        specialization: 'medecin',
        race: 'Humain',
        gender: 'male',
      },
      {
        name: 'Ombre',
        specialization: 'furtif',
        race: 'Troll',
        gender: 'female',
      },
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
        specialization: 'tireur',
        race: 'Elfe',
        gender: 'female',
        withKits: true,
        publishAs: 'Tireuse elfe de précision',
      },
      {
        name: 'Essai CAC',
        specialization: 'combattant_cac',
        race: 'Humain',
        gender: 'male',
      },
    ],
  },
  '00004': {
    subscription: { planCode: 'lifetime', startsIn: '-60 days', endsIn: null },
    builds: [
      {
        name: 'Orc au corps à corps',
        specialization: 'combattant_cac',
        race: 'Orc',
        gender: 'male',
        withKits: true,
        withDrug: true,
        publishAs: 'Orc frappeur au corps à corps',
      },
      {
        name: 'Tank nain',
        specialization: 'tank',
        race: 'Nain',
        gender: 'female',
      },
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
        specialization: 'tank',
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
        specialization: 'tireur',
        race: 'Humain',
        gender: 'male',
      },
    ],
  },
};

/** Reviews and favourites, once every publication exists. */
const REVIEWS = [{ reviewer: '00003', author: '00004', stars: 4 }];
const FAVORITES = [{ user: '00003', author: '00004' }];

/**
 * Puts the test accounts back as described above: they and everything they
 * own (builds, subscriptions, publications, reviews, sessions) are deleted
 * then created again.
 */
export const seedTestAccounts = async (
  connection: MigrationConnection,
): Promise<void> => {
  const catalog = await readCatalog(connection);
  const random = makeRandom(1);

  await inTransaction(connection, async () => {
    await connection.query(
      'DELETE FROM public.player WHERE dreadcast_id = ANY($1::text[])',
      [TEST_ACCOUNT_IDS],
    );
    for (const account of TEST_ACCOUNTS) {
      await insertPlayer(connection, account);
    }

    const publications = new Map<string, string>();
    let variant = 0;
    for (const [dreadcastId, seed] of Object.entries(SEEDS)) {
      for (const [index, build] of seed.builds.entries()) {
        await insertBuild(
          connection,
          dreadcastId,
          buildSnapshot(build, variant, catalog),
          index,
        );
        variant += 1;
      }
      for (const [index, build] of seed.builds.entries()) {
        if (build.publishAs) {
          publications.set(
            dreadcastId,
            await publishBuild(connection, {
              authorId: dreadcastId,
              slot: index + 1,
              title: build.publishAs,
              description: `Build de test du compte ${dreadcastId}.`,
              specialization: build.specialization,
              stats: statsFor(build.specialization, random),
            }),
          );
        }
      }
      if (seed.subscription) {
        await grantSubscription(connection, {
          userId: dreadcastId,
          grantedBy: TEST_ADMIN_ID,
          ...seed.subscription,
        });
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
  });
};
