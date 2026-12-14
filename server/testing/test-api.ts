import { memorySessionStore } from '@isilin/dc-auth-client';
import { createHash } from 'node:crypto';

import { createApp } from '../app.js';
import { TEST_ACCOUNTS } from '../db/dev-data/test-accounts.js';
import type { Deps } from '../deps.js';
import type { BuildRepo } from '../feature/build/build.repo.js';
import type { CatalogAdminRepo } from '../feature/catalog-admin/catalog-admin.repo.js';
import type { CatalogRepo } from '../feature/catalog/catalog.repo.js';
import type {
  CommunityPublicRepo,
  CommunityRepo,
  ReviewRepo,
} from '../feature/community/community.repo.js';
import type {
  SubscriptionAdminRepo,
  SubscriptionRepo,
} from '../feature/subscription/subscription.repo.js';
import type { User } from '../platform/auth.js';
import { makeDcAuth } from '../platform/dc-auth.js';

export const TEST_USER: User = {
  dreadcastId: '12345',
  name: 'Testeur',
  role: 'user',
};
export const TEST_ADMIN: User = {
  dreadcastId: '54321',
  name: 'Admine',
  role: 'admin',
};
/** Session cookie of TEST_USER. */
export const VALID_TOKEN = 'valid-token';
/** Session cookie of TEST_ADMIN. */
export const ADMIN_TOKEN = 'admin-token';
const SESSION_COOKIE = 'dc_session';

const notFaked = (name: string) => () =>
  Promise.reject(new Error(`${name} is not faked in this test`));

const sha256 = (token: string) =>
  createHash('sha256').update(token).digest('hex');

/**
 * dc-auth's real client over an in-memory session store: VALID_TOKEN and
 * ADMIN_TOKEN are live sessions. dc-auth itself is never reached (only the
 * sign-in routes would).
 */
const makeTestAuth = async () => {
  const sessions = memorySessionStore();
  const players = new Map<string, User>(
    [TEST_USER, TEST_ADMIN, ...TEST_ACCOUNTS].map(
      ({ dreadcastId, name, role }) => [
        dreadcastId,
        { dreadcastId, name, role },
      ],
    ),
  );
  for (const [token, user] of [
    [VALID_TOKEN, TEST_USER],
    [ADMIN_TOKEN, TEST_ADMIN],
  ] as const) {
    await sessions.create(sha256(token), {
      userId: user.dreadcastId,
      subject: `sub-${user.dreadcastId}`,
      idToken: null,
      expiresAt: new Date(Date.now() + 3_600_000),
    });
  }
  const playerRepo = {
    signedIn: () => Promise.reject(new Error('signedIn is not faked')),
    find: async (dreadcastId: string) => players.get(dreadcastId) ?? null,
  };
  const auth = makeDcAuth({
    config: {
      issuer: 'https://dc-auth.test/api/auth',
      clientId: 'test-client',
      clientSecret: 'test-client-secret',
      secret: 'x'.repeat(32),
      origin: undefined,
    },
    sessions,
    players: playerRepo,
  });
  return { auth, sessions, players: playerRepo };
};

const catalogStub: CatalogRepo = {
  items: notFaked('items'),
  kits: notFaked('kits'),
  implants: notFaked('implants'),
  races: notFaked('races'),
  titles: notFaked('titles'),
  drugs: notFaked('drugs'),
  drug: notFaked('drug'),
};

const catalogAdminStub: CatalogAdminRepo = {
  createItem: notFaked('createItem'),
  updateItem: notFaked('updateItem'),
  deleteItem: notFaked('deleteItem'),
  createKit: notFaked('createKit'),
  updateKit: notFaked('updateKit'),
  deleteKit: notFaked('deleteKit'),
  updateRace: notFaked('updateRace'),
};

const buildStub: Omit<BuildRepo, 'locked'> = {
  listOrdered: notFaked('listOrdered'),
  update: notFaked('update'),
  insert: notFaked('insert'),
  remove: notFaked('remove'),
};

/** The fake queries, run directly by `locked` unless a test fakes it. */
const fakeBuildRepo = (fakes: Partial<BuildRepo> = {}): BuildRepo => {
  const queries = { ...buildStub, ...fakes };
  return { locked: (work) => work(queries), ...queries };
};

const subscriptionStub: SubscriptionRepo = {
  listMine: notFaked('listMine'),
  hasActive: notFaked('hasActive'),
};

const subscriptionAdminStub: SubscriptionAdminRepo = {
  players: notFaked('players'),
  subscriptions: notFaked('subscriptions'),
  plans: notFaked('plans'),
  player: notFaked('player'),
  createPlayer: notFaked('createPlayer'),
  endsOf: notFaked('endsOf'),
  grant: notFaked('grant'),
  revoke: notFaked('revoke'),
  setPurchaseUrl: notFaked('setPurchaseUrl'),
};

const communityPublicStub: CommunityPublicRepo = {
  gameVersions: notFaked('gameVersions'),
  preview: notFaked('preview'),
  showcase: notFaked('showcase'),
  showcaseFigures: notFaked('showcaseFigures'),
};

const communityStub: CommunityRepo = {
  search: notFaked('search'),
  publish: notFaked('publish'),
  update: notFaked('update'),
  unpublish: notFaked('unpublish'),
  mine: notFaked('mine'),
  content: notFaked('content'),
  title: notFaked('title'),
  header: notFaked('header'),
  addFavorite: notFaked('addFavorite'),
  removeFavorite: notFaked('removeFavorite'),
  similar: notFaked('similar'),
  forYou: notFaked('forYou'),
};

const reviewStub: ReviewRepo = {
  mine: notFaked('mine'),
  page: notFaked('page'),
  update: notFaked('update'),
  insert: notFaked('insert'),
  remove: notFaked('remove'),
};

/** Partial fakes: unlisted methods reject when called (500). */
export interface Fakes {
  catalog?: Partial<CatalogRepo>;
  catalogAdmin?: Partial<CatalogAdminRepo>;
  builds?: Partial<BuildRepo>;
  subscriptions?: Partial<SubscriptionRepo>;
  /** Public plans (GET /subscription-plans). */
  subscriptionPlans?: Deps['subscriptionPlans']['activePlans'];
  subscriptionAdmin?: Partial<SubscriptionAdminRepo>;
  community?: Partial<CommunityPublicRepo & CommunityRepo>;
  reviews?: Partial<ReviewRepo>;
  checkDatabase?: () => Promise<void>;
  /** Turns the account switcher's routes on, as on a preview. */
  testAccounts?: boolean;
}

const makeDeps = async (fakes: Fakes): Promise<Deps> => {
  const { gameVersions, preview, showcase, showcaseFigures, ...community } =
    fakes.community ?? {};
  const publicFakes: Partial<CommunityPublicRepo> = {
    ...(gameVersions && { gameVersions }),
    ...(preview && { preview }),
    ...(showcase && { showcase }),
    ...(showcaseFigures && { showcaseFigures }),
  };

  const { auth, sessions, players } = await makeTestAuth();

  return {
    auth,
    ...(fakes.testAccounts && { testAccounts: { sessions, players } }),
    catalog: { ...catalogStub, ...fakes.catalog },
    catalogAdmin: () => ({ ...catalogAdminStub, ...fakes.catalogAdmin }),
    communityPublic: { ...communityPublicStub, ...publicFakes },
    community: () => ({ ...communityStub, ...community }),
    reviews: () => ({ ...reviewStub, ...fakes.reviews }),
    builds: () => fakeBuildRepo(fakes.builds),
    subscriptions: () => ({ ...subscriptionStub, ...fakes.subscriptions }),
    subscriptionPlans: {
      activePlans: fakes.subscriptionPlans ?? notFaked('activePlans'),
    },
    subscriptionAdmin: () => ({
      ...subscriptionAdminStub,
      ...fakes.subscriptionAdmin,
    }),
    checkDatabase: fakes.checkDatabase ?? (async () => undefined),
  };
};

/**
 * The whole API over fake services. Returns a `request(path, init)` helper
 * resolving to the Response.
 */
export const makeTestApi = (fakes: Fakes) => {
  const app = makeDeps(fakes).then(createApp);

  return (
    path: string,
    init: {
      method?: string;
      /** Session token, sent as the session cookie. */
      token?: string;
      body?: unknown;
      /** Sent as is (e.g. malformed JSON), instead of `body`. */
      rawBody?: string;
    } = {},
  ) => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (init.token) {
      headers.Cookie = `${SESSION_COOKIE}=${init.token}`;
    }

    return app.then((ready) =>
      ready.request(`http://api.test${path}`, {
        method: init.method ?? 'GET',
        headers,
        body:
          init.rawBody ??
          (init.body === undefined ? undefined : JSON.stringify(init.body)),
      }),
    );
  };
};
