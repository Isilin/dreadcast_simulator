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
  SPECIALIZATIONS,
  statsFor,
  type Specialization,
} from './fixtures.js';
import { TEST_ADMIN_ID } from './test-accounts.js';

/**
 * Demo data of the previews and of the local API: a Communauté with
 * authors, builds, ratings and favourites, and a history of subscriptions,
 * so every page has something to show. Same data on every run (fixed seed);
 * the dates follow now(). The authors (00010 to 00025) are not in the
 * account switcher.
 */

const AUTHOR_NAMES = [
  'Kael Voss',
  'Mira Sablenoir',
  'Doran Feld',
  'Lysa Korr',
  'Bastien Ombrelune',
  'Tessa Varn',
  'Hugo Rivecendre',
  'Nayla Drak',
  'Orin Mazel',
  'Selma Quist',
  'Pavel Strom',
  'Iris Calder',
  'Yorick Dunn',
  'Zelie Marrow',
  'Corentin Ash',
  'Ludmila Fray',
];

export const DEMO_AUTHOR_IDS = AUTHOR_NAMES.map((_, index) =>
  String(10 + index).padStart(5, '0'),
);

/**
 * Subscriptions of each author, in order (SQL intervals from now()): a
 * current one for most, expired ones, a renewal waiting for the end of the
 * current one, and lifetime plans.
 */
type Grant = readonly [
  planCode: string,
  startsIn: string,
  endsIn: string | null,
];

const SUBSCRIPTIONS: ReadonlyArray<ReadonlyArray<Grant>> = [
  [['annual_1', '-10 days', '1 month -10 days']],
  [
    ['annual_1', '-20 days', '1 month -20 days'],
    ['annual_6', '1 month -20 days', '7 months -20 days'],
  ],
  [['annual_6', '-2 months', '4 months']],
  [['lifetime', '-5 months', null]],
  [['annual_12', '-3 months', '9 months']],
  [
    ['annual_1', '-3 months', '-2 months'],
    ['annual_1', '-2 months', '-1 month'],
  ],
  [['annual_1', '-5 days', '1 month -5 days']],
  [['lifetime', '-1 month', null]],
  [
    ['annual_1', '-4 months', '-3 months'],
    ['annual_6', '-1 month', '5 months'],
  ],
  [['annual_1', '-15 days', '1 month -15 days']],
  [['annual_1', '-2 months -10 days', '-1 month -10 days']],
  [['annual_6', '-10 days', '6 months -10 days']],
  [['annual_1', '-25 days', '1 month -25 days']],
  [['annual_12', '-1 month', '11 months']],
  [['annual_1', '-1 day', '1 month -1 day']],
  [['annual_6', '-3 months', '3 months']],
];

const TITLES: Record<Specialization, ReadonlyArray<string>> = {
  medecin: ['Médecin de terrain', 'Soins à distance'],
  informaticien: ['Pirate des réseaux', 'Hackeur prudent'],
  ingenieur: ['Ingénieur blindé', 'Mécano de choc'],
  combattant_cac: ['Lame lourde', 'Brute à deux mains'],
  tireur: ['Sniper patient', 'Tireur de couverture'],
  furtif: ['Ombre des ruelles', 'Assassin silencieux'],
  tank: ['Mur vivant', 'Rempart de raid'],
  soutien: ['Soutien de groupe', 'Endurance de raid'],
  polyvalent: ['Couteau suisse', 'Touche-à-tout'],
};

const DESCRIPTIONS = [
  'Pensé pour tenir en raid sans changer d’équipement.',
  'Équilibré entre dégâts et survie, facile à prendre en main.',
  'Mise tout sur la spécialité, à jouer en groupe.',
  null,
  'Variante économique : pièces faciles à trouver.',
];

export interface DemoReport {
  readonly players: number;
  readonly builds: number;
  readonly publications: number;
  readonly reviews: number;
  readonly favorites: number;
}

const count = async (connection: MigrationConnection, text: string) =>
  Number((await connection.query(text)).rows[0]?.n ?? 0);

/**
 * Puts the demo data back: the demo authors and everything they own are
 * deleted then created again. Reviews and favourites also reach the test
 * accounts' publications: seed those first (seedTestAccounts).
 */
export const seedDemoData = async (
  connection: MigrationConnection,
): Promise<DemoReport> => {
  const catalog = await readCatalog(connection);
  const random = makeRandom(2423);

  await inTransaction(connection, async () => {
    await connection.query(
      'DELETE FROM public.player WHERE dreadcast_id = ANY($1::text[])',
      [DEMO_AUTHOR_IDS],
    );

    let variant = 100;
    let specializationIndex = 0;
    for (const [index, dreadcastId] of DEMO_AUTHOR_IDS.entries()) {
      await insertPlayer(connection, {
        dreadcastId,
        name: AUTHOR_NAMES[index] ?? dreadcastId,
        role: 'user',
      });

      const buildCount = random.int(1, 3);
      const published = index % 3 === 0 ? Math.min(2, buildCount) : 1;
      for (let order = 0; order < buildCount; order += 1) {
        const specialization =
          order < published
            ? (SPECIALIZATIONS[
                specializationIndex++ % SPECIALIZATIONS.length
              ] ?? 'polyvalent')
            : random.pick(SPECIALIZATIONS);
        const spec = {
          name: `${TITLES[specialization][order % 2]}`,
          specialization,
          race:
            catalog.races[(index + order) % catalog.races.length] ?? 'Humain',
          gender: random.next() < 0.5 ? ('male' as const) : ('female' as const),
          withKits: random.next() < 0.6,
          withDrug: random.next() < 0.4,
        };
        await insertBuild(
          connection,
          dreadcastId,
          buildSnapshot(spec, variant, catalog),
          order,
        );
        variant += 1;

        if (order < published) {
          const id = await publishBuild(connection, {
            authorId: dreadcastId,
            slot: order + 1,
            title: `${spec.name} ${spec.race.toLowerCase()}`,
            description: random.pick(DESCRIPTIONS),
            specialization,
            stats: statsFor(specialization, random),
          });
          // Spread over eight weeks: recent, trending and weekly figures.
          const daysAgo = random.int(0, 56);
          await connection.query(
            `UPDATE public.community_build
                SET published_at = now() - make_interval(days => $2),
                    content_updated_at = now() - make_interval(days => $3)
              WHERE id = $1`,
            [id, daysAgo, random.int(0, daysAgo)],
          );
        }
      }

      for (const [planCode, startsIn, endsIn] of SUBSCRIPTIONS[index] ?? []) {
        await grantSubscription(connection, {
          userId: dreadcastId,
          planCode,
          startsIn,
          endsIn,
          grantedBy: TEST_ADMIN_ID,
        });
      }
    }

    // Ratings: each publication gets a level, its reviewers rate around it.
    // In a stable order (not the random ids): same ratings on every run.
    const { rows: publications } = await connection.query(
      `SELECT cb.id, cb.author_id
         FROM public.community_build cb
         JOIN public.build b ON b.id = cb.source_build_id
        ORDER BY cb.author_id, b.created_at`,
    );
    const reviewers = [...DEMO_AUTHOR_IDS, '00003', '00004'];
    for (const publication of publications) {
      const level = random.int(2, 5);
      const others = reviewers.filter(
        (reviewer) => reviewer !== publication.author_id,
      );
      const reviewCount = random.int(0, 6);
      const chosen = new Set<string>();
      while (chosen.size < Math.min(reviewCount, others.length)) {
        chosen.add(random.pick(others));
      }
      for (const reviewer of chosen) {
        const stars = Math.max(1, Math.min(5, level + random.int(-1, 1)));
        await connection.query(
          `INSERT INTO public.community_review (publication_id, reviewer_id, stars)
           VALUES ($1, $2, $3)
           ON CONFLICT (publication_id, reviewer_id) DO NOTHING`,
          [publication.id, reviewer, stars],
        );
      }
    }
    await connection.query(
      `UPDATE public.community_review r
          SET created_at = cb.published_at + (now() - cb.published_at) * 0.5,
              updated_at = cb.published_at + (now() - cb.published_at) * 0.5
         FROM public.community_build cb
        WHERE cb.id = r.publication_id`,
    );

    for (const user of reviewers) {
      const others = publications.filter(
        (publication) => publication.author_id !== user,
      );
      const favoriteCount = random.int(0, 3);
      for (let index = 0; index < favoriteCount; index += 1) {
        await connection.query(
          `INSERT INTO public.community_favorite (publication_id, user_id)
           VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [random.pick(others).id, user],
        );
      }
    }
  });

  return {
    players: DEMO_AUTHOR_IDS.length,
    builds: await count(
      connection,
      `SELECT count(*)::int AS n FROM public.build WHERE user_id = ANY('{${DEMO_AUTHOR_IDS.join(',')}}')`,
    ),
    publications: await count(
      connection,
      'SELECT count(*)::int AS n FROM public.community_build',
    ),
    reviews: await count(
      connection,
      'SELECT count(*)::int AS n FROM public.community_review',
    ),
    favorites: await count(
      connection,
      'SELECT count(*)::int AS n FROM public.community_favorite',
    ),
  };
};
