import { beforeEach, describe, expect, it } from 'vite-plus/test';

import { DbError } from '../../platform/db-error.js';
import { makeTestApi, TEST_USER, VALID_TOKEN } from '../../testing/test-api.js';
import type { BuildRow } from '../build/build.rules.js';
import type {
  PreviewRow,
  ReviewRow,
  SearchParams,
  SearchRow,
} from './community.rules.js';
import { STAT_KEYS, type ShowcaseResponse } from './community.schema.js';

const PUBLICATION_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_ID = '33333333-3333-4333-8333-333333333333';
const AUTHOR_ID = '44444';
const TEST_USER_ID = TEST_USER.dreadcastId;

const previewRow = (overrides: Partial<PreviewRow> = {}): PreviewRow => ({
  id: PUBLICATION_ID,
  title: 'Tank de base',
  description: null,
  specialization: 'tank',
  detected_specialization: 'tank',
  game_version: 'v15',
  race: 'Orc',
  gender: 'male',
  weapon_types: null,
  has_heal_weapon: false,
  key_stats: [{ stat: 'strength', value: '120.5' }],
  rating_count: 2,
  rating_avg: '4.50',
  published_at: '2026-09-01T00:00:00Z',
  content_updated_at: '2026-09-10T00:00:00Z',
  author_id: AUTHOR_ID,
  author_name: 'Zoé',
  ...overrides,
});

const searchRow = (overrides: Partial<SearchRow> = {}): SearchRow => ({
  ...previewRow(),
  stats: { strength: 120.5 },
  is_mine: false,
  is_favorite: false,
  total_count: '1',
  ...overrides,
});

const zeroStats = () =>
  Object.fromEntries(STAT_KEYS.map((key) => [key, 0.123]));

// --- Mutable fake state, reset before each test ------------------------------

let subscriber = true;
let searchRows: SearchRow[] = [];
let lastSearch: SearchParams | undefined;
let publishedStats: Readonly<Record<string, number>> | undefined;
let publishedDescription: string | null | undefined;
let header: { author_id: string; content_updated_at: string } | null = null;
let myReviewRow: ReviewRow | null = null;
let insertFails23505 = false;
let favoriteError: DbError | null = null;
let ownBuilds: BuildRow[] = [];
let insertedSnapshot: unknown;
let showcaseLimit: number | undefined;

beforeEach(() => {
  subscriber = true;
  searchRows = [searchRow()];
  lastSearch = undefined;
  publishedStats = undefined;
  publishedDescription = undefined;
  header = { author_id: AUTHOR_ID, content_updated_at: '2026-09-10T00:00:00Z' };
  myReviewRow = null;
  insertFails23505 = false;
  favoriteError = null;
  ownBuilds = [{ id: 'b1', snapshot: {}, saved_at: '2026-01-01T00:00:00Z' }];
  insertedSnapshot = undefined;
});

const reviewRow = (overrides: Partial<ReviewRow> = {}): ReviewRow => ({
  id: 'r1',
  reviewer_id: TEST_USER_ID,
  stars: 4,
  created_at: '2026-09-05T00:00:00Z',
  updated_at: '2026-09-05T00:00:00Z',
  ...overrides,
});

const request = makeTestApi({
  subscriptions: { hasActive: async () => subscriber },
  builds: {
    listOrdered: async () => [...ownBuilds],
    insert: async (snapshot, savedAt) => {
      insertedSnapshot = snapshot;
      const row = { id: 'b-new', snapshot, saved_at: savedAt };
      ownBuilds.push(row);
      return row;
    },
  },
  community: {
    gameVersions: async () => [
      { code: 'v14', label: 'V14', released_at: null, is_current: false },
      { code: 'v15', label: 'V15', released_at: null, is_current: true },
    ],
    preview: async (id) => (id === PUBLICATION_ID ? previewRow() : null),
    showcase: async (limit) => {
      showcaseLimit = limit;
      const {
        description: _description,
        author_id: _authorId,
        author_name: _authorName,
        ...row
      } = previewRow();
      return [row];
    },
    showcaseFigures: async () => ({
      build_count: 42,
      author_count: 17,
      week_count: 5,
    }),
    search: async (params) => {
      lastSearch = params;
      const rows = params.ids
        ? searchRows.filter((row) => params.ids!.includes(row.id))
        : searchRows;
      return { rows, total: rows.length };
    },
    publish: async (payload, stats) => {
      publishedStats = stats;
      publishedDescription = payload.description;
      return PUBLICATION_ID;
    },
    unpublish: async (id) => (id === PUBLICATION_ID ? [id] : []),
    content: async (id) =>
      id === PUBLICATION_ID
        ? { snapshot: '{"name":"Tank"}', stats: { strength: 120.5 } }
        : null,
    title: async (id) => (id === PUBLICATION_ID ? 'Tank de base' : null),
    header: async () => header,
    addFavorite: async () => {
      if (favoriteError) {
        throw favoriteError;
      }
    },
    removeFavorite: async () => undefined,
    similar: async () => [
      { publication_id: OTHER_ID, similarity: 0.9 },
      { publication_id: PUBLICATION_ID, similarity: 0.8 },
    ],
    forYou: async () => [],
  },
  reviews: {
    mine: async () => myReviewRow,
    page: async () => ({
      rows: [
        {
          ...reviewRow({ id: 'r1', reviewer_id: '55555' }),
          reviewer_name: 'Connu',
        },
        {
          ...reviewRow({ id: 'r2', reviewer_id: '66666' }),
          reviewer_name: 'Autre',
        },
      ],
      total: 2,
    }),
    update: async (_, stars) =>
      myReviewRow ? (myReviewRow = { ...myReviewRow, stars }) : null,
    insert: async (_, stars) => {
      if (insertFails23505) {
        // Another tab created it meanwhile.
        myReviewRow = reviewRow({ stars: 1 });
        throw new DbError({ code: '23505', message: 'dup' });
      }
      return (myReviewRow = reviewRow({ stars }));
    },
    remove: async () => undefined,
  },
});

const auth = { token: VALID_TOKEN };
const json = (response: Response) => response.json();

describe('GET /api/community/meta', () => {
  it('is public and cached', async () => {
    const response = await request('/api/community/meta');

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toContain('public');
    expect(await json(response)).toMatchObject({ current_version: 'v15' });
  });
});

describe('GET /api/community/showcase', () => {
  it('shows guests three publications and the figures, cached', async () => {
    const response = await request('/api/community/showcase');

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toContain('public');
    expect(showcaseLimit).toBe(3);
    const body = (await json(response)) as ShowcaseResponse;
    expect(body.figures).toEqual({ builds: 42, authors: 17, this_week: 5 });
    expect(body.builds).toEqual([
      expect.objectContaining({
        id: PUBLICATION_ID,
        title: 'Tank de base',
        key_stats: [{ stat: 'strength', value: 120.5 }],
        rating_avg: 4.5,
        weapon_types: [],
      }),
    ]);
  });

  it('never names the author', async () => {
    const body = (await json(
      await request('/api/community/showcase'),
    )) as ShowcaseResponse;

    expect(body.builds[0]).not.toHaveProperty('author_id');
    expect(body.builds[0]).not.toHaveProperty('author_name');
    expect(body.builds[0]).not.toHaveProperty('stats');
  });
});

describe('GET /api/community/builds (search)', () => {
  it('requires a session', async () => {
    expect((await request('/api/community/builds')).status).toBe(401);
  });

  it('maps the rows and paginates', async () => {
    const response = await request(
      '/api/community/builds?page=2&pageSize=10',
      auth,
    );

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({
      total: 1,
      page: 2,
      page_size: 10,
      items: [
        {
          rating_avg: 4.5,
          key_stats: [{ stat: 'strength', value: 120.5 }],
          weapon_types: [],
        },
      ],
    });
    expect(lastSearch).toMatchObject({
      limit: 10,
      offset: 10,
      sort: 'trending',
    });
  });

  it('rejects invalid filters', async () => {
    const response = await request('/api/community/builds?spec=wizard', auth);

    expect(response.status).toBe(400);
    expect(await json(response)).toEqual({
      error: 'Filtres de recherche invalides.',
      code: 'INVALID_FILTERS',
    });
  });

  it('reserves advanced filters to subscribers', async () => {
    subscriber = false;
    const response = await request('/api/community/builds?favorites=1', auth);

    expect(response.status).toBe(403);
    expect(await json(response)).toMatchObject({
      code: 'SUBSCRIPTION_REQUIRED',
    });
  });
});

describe('POST /api/community/builds (publish)', () => {
  const payload = {
    slot: 1,
    title: 'Mon tank',
    description: '',
    specialization: 'tank',
    detected_specialization: 'tank',
    stats: zeroStats(),
  };

  it('publishes with rounded stats and an empty description as null', async () => {
    const response = await request('/api/community/builds', {
      ...auth,
      method: 'POST',
      body: payload,
    });

    expect(response.status).toBe(201);
    expect(await json(response)).toEqual({ id: PUBLICATION_ID });
    expect(publishedStats?.strength).toBe(0.12);
    expect(publishedDescription).toBeNull();
  });

  it.each([
    [{ title: 'ab' }, 422, 'INVALID_TITLE'],
    [{ specialization: 'mage' }, 422, 'INVALID_SPECIALIZATION'],
    [{ stats: { strength: 1 } }, 422, 'INVALID_STATS'],
    [{ slot: 0 }, 400, 'INVALID_PAYLOAD'],
  ])('maps %o to its error code', async (override, status, code) => {
    const response = await request('/api/community/builds', {
      ...auth,
      method: 'POST',
      body: { ...payload, ...override },
    });

    expect(response.status).toBe(status);
    expect(await json(response)).toMatchObject({ code });
  });
});

describe('GET /api/community/builds/:id (detail)', () => {
  it('serves the locked preview to guests', async () => {
    const response = await request(`/api/community/builds/${PUBLICATION_ID}`);

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({
      locked: true,
      content: null,
      is_subscriber: false,
      summary: {
        title: 'Tank de base',
        stats: null,
        is_mine: false,
        author_id: null,
        author_name: null,
      },
    });
  });

  it('rejects an invalid id, even for guests', async () => {
    const response = await request('/api/community/builds/not-a-uuid');

    expect(response.status).toBe(400);
    expect(await json(response)).toMatchObject({ code: 'INVALID_ID' });
  });

  it('answers 404 for an unknown publication', async () => {
    const response = await request(`/api/community/builds/${OTHER_ID}`);

    expect(response.status).toBe(404);
    expect(await json(response)).toMatchObject({
      code: 'PUBLICATION_NOT_FOUND',
    });
  });

  it('reads a dead session as a guest and clears its cookie', async () => {
    const response = await request(`/api/community/builds/${PUBLICATION_ID}`, {
      token: 'expired',
    });

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({
      locked: true,
      is_subscriber: false,
    });
    expect(response.headers.get('set-cookie')).toMatch(
      /^dc_session=; Max-Age=0/,
    );
  });

  it('opens the content to signed-in subscribers', async () => {
    myReviewRow = reviewRow({ updated_at: '2026-09-01T00:00:00Z' });
    const response = await request(
      `/api/community/builds/${PUBLICATION_ID}`,
      auth,
    );

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({
      locked: false,
      is_subscriber: true,
      content: { snapshot: { name: 'Tank' } },
      my_review: {
        reviewer_id: TEST_USER_ID,
        reviewer_name: TEST_USER.name,
        is_mine: true,
        outdated: true,
      },
    });
  });
});

describe('publication management', () => {
  it('refuses to refresh without stats', async () => {
    const response = await request(`/api/community/builds/${PUBLICATION_ID}`, {
      ...auth,
      method: 'PUT',
      body: { title: 'Titre', specialization: 'tank', refresh: true },
    });

    expect(response.status).toBe(400);
    expect(await json(response)).toMatchObject({ code: 'INVALID_PAYLOAD' });
  });

  it('answers 404 when unpublishing a publication of someone else', async () => {
    const response = await request(`/api/community/builds/${OTHER_ID}`, {
      ...auth,
      method: 'DELETE',
    });

    expect(response.status).toBe(404);
  });

  it('copies a publication into a new build', async () => {
    const response = await request(
      `/api/community/builds/${PUBLICATION_ID}/copy`,
      { ...auth, method: 'POST' },
    );

    expect(response.status).toBe(201);
    expect(await json(response)).toEqual({ slot: 2 });
    expect(insertedSnapshot).toMatchObject({ name: 'Tank de base (copie)' });
  });

  it('reserves copies to subscribers', async () => {
    subscriber = false;
    const response = await request(
      `/api/community/builds/${PUBLICATION_ID}/copy`,
      { ...auth, method: 'POST' },
    );

    expect(response.status).toBe(403);
  });
});

describe('reviews', () => {
  it('lists the reviews with the names of the reviewers', async () => {
    const response = await request(
      `/api/community/builds/${PUBLICATION_ID}/reviews?page=abc`,
      auth,
    );

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({
      total: 2,
      page: 1,
      page_size: 20,
      items: [
        { reviewer_id: '55555', reviewer_name: 'Connu' },
        { reviewer_id: '66666', reviewer_name: 'Autre' },
      ],
    });
  });

  it('lets the author read the reviews without subscription', async () => {
    subscriber = false;
    header = {
      author_id: TEST_USER_ID,
      content_updated_at: '2026-09-10T00:00:00Z',
    };
    const response = await request(
      `/api/community/builds/${PUBLICATION_ID}/reviews`,
      auth,
    );

    expect(response.status).toBe(200);
  });

  const saveReview = (body: unknown) =>
    request(`/api/community/builds/${PUBLICATION_ID}/review`, {
      ...auth,
      method: 'PUT',
      body,
    });

  it('creates the review of the user', async () => {
    const response = await saveReview({ stars: 5 });

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({ stars: 5 });
  });

  it('falls back to an update when another tab created it', async () => {
    insertFails23505 = true;
    const response = await saveReview({ stars: 3 });

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({ stars: 3 });
  });

  it.each([
    [
      'SELF_REVIEW',
      () => (header = { author_id: TEST_USER_ID, content_updated_at: '' }),
    ],
    ['SUBSCRIPTION_REQUIRED', () => (subscriber = false)],
  ])('refuses with %s', async (code, arrange) => {
    arrange();
    const response = await saveReview({ stars: 4 });

    expect(response.status).toBe(403);
    expect(await json(response)).toMatchObject({ code });
  });

  it('rejects an invalid rating', async () => {
    const response = await saveReview({ stars: 6 });

    expect(response.status).toBe(422);
    expect(await json(response)).toMatchObject({ code: 'INVALID_REVIEW' });
  });
});

describe('favorites', () => {
  const addFavorite = () =>
    request(`/api/community/builds/${PUBLICATION_ID}/favorite`, {
      ...auth,
      method: 'PUT',
    });

  it('ignores a favorite that already exists', async () => {
    favoriteError = new DbError({ code: '23505', message: 'dup' });
    const response = await addFavorite();

    expect(response.status).toBe(200);
    expect(await json(response)).toEqual({ is_favorite: true });
  });

  it('answers 404 for a publication that no longer exists', async () => {
    favoriteError = new DbError({ code: '23503', message: 'fk' });
    const response = await addFavorite();

    expect(response.status).toBe(404);
    expect(await json(response)).toMatchObject({
      code: 'PUBLICATION_NOT_FOUND',
    });
  });
});

describe('recommendations', () => {
  it('keeps the similarity order', async () => {
    searchRows = [
      searchRow({ id: PUBLICATION_ID }),
      searchRow({ id: OTHER_ID, title: 'Autre' }),
    ];
    const response = await request('/api/community/similar', {
      ...auth,
      method: 'POST',
      body: { stats: zeroStats() },
    });

    expect(response.status).toBe(200);
    expect(await json(response)).toMatchObject({
      strategy: 'similar',
      items: [{ id: OTHER_ID }, { id: PUBLICATION_ID }],
    });
  });

  it('falls back to trending builds of others without signal', async () => {
    searchRows = [
      searchRow({ id: PUBLICATION_ID, is_mine: true }),
      searchRow({ id: OTHER_ID }),
    ];
    const response = await request('/api/community/for-you', auth);

    // Arrays in toMatchObject must have the same length.
    expect(await json(response)).toMatchObject({
      strategy: 'trending',
      items: [{ id: OTHER_ID, similarity: null }],
    });
  });

  it('maps a database community code', async () => {
    const failing = makeTestApi({
      subscriptions: { hasActive: async () => true },
      community: {
        forYou: () =>
          Promise.reject(new DbError({ code: 'P0001', message: 'FROZEN' })),
      },
    });
    const response = await failing('/api/community/for-you', auth);

    expect(response.status).toBe(403);
    expect(await json(response)).toMatchObject({ code: 'FROZEN' });
  });
});
