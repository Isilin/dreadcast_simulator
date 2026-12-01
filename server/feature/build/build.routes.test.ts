import { beforeEach, describe, expect, it } from 'vite-plus/test';

import { DbError } from '../../platform/db-error.js';
import { makeTestApi, VALID_TOKEN } from '../../testing/test-api.js';
import type { BuildRow } from './build.rules.js';

let rows: BuildRow[] = [];
let refuseDeletion = false;
let subscriber = false;

beforeEach(() => {
  rows = [
    { id: 'a', snapshot: { name: 'first' }, saved_at: '2026-01-01T00:00:00Z' },
    // Legacy rows stored the snapshot as a JSON string.
    {
      id: 'b',
      snapshot: '{"name":"second"}',
      saved_at: '2026-01-02T00:00:00Z',
    },
  ];
  refuseDeletion = false;
  subscriber = false;
});

const addBuilds = (count: number) => {
  for (let index = 0; index < count; index += 1) {
    rows.push({
      id: `extra-${index}`,
      snapshot: {},
      saved_at: '2026-01-03T00:00:00Z',
    });
  }
};

const request = makeTestApi({
  subscriptions: { hasActive: async () => subscriber },
  builds: {
    // A copy, like a fresh query result.
    listOrdered: async () => [...rows],
    update: async (id, snapshot, savedAt) => {
      const row = rows.find((candidate) => candidate.id === id)!;
      row.snapshot = snapshot;
      row.saved_at = savedAt;
      return row;
    },
    insert: async (snapshot, savedAt) => {
      const row = { id: `new-${rows.length}`, snapshot, saved_at: savedAt };
      rows.push(row);
      return row;
    },
    remove: async (id) => {
      if (refuseDeletion) {
        return [];
      }
      if (id === 'boom') {
        throw new DbError({ message: 'db down' });
      }
      rows = rows.filter((row) => row.id !== id);
      return [id];
    },
  },
});

const auth = { token: VALID_TOKEN };

describe('authentication', () => {
  it('rejects a request without session cookie', async () => {
    const response = await request('/api/builds');

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: 'Session absente ou expirée : connectez-vous.',
    });
  });

  it('rejects a dead session and clears its cookie', async () => {
    const response = await request('/api/builds', { token: 'expired' });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: 'Session absente ou expirée : connectez-vous.',
    });
    expect(response.headers.get('set-cookie')).toMatch(
      /^dc_session=; Max-Age=0; Path=\/api; HttpOnly; Secure; SameSite=Lax/,
    );
  });

  it('checks the session before the payload', async () => {
    const response = await request('/api/builds', {
      method: 'PUT',
      body: { slot: 'nope' },
    });

    expect(response.status).toBe(401);
  });
});

describe('GET /api/builds', () => {
  it('numbers the builds by creation order, never cached', async () => {
    const response = await request('/api/builds', auth);

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe(
      'no-store, no-cache, must-revalidate',
    );
    expect(response.headers.get('pragma')).toBe('no-cache');
    expect(await response.json()).toEqual([
      {
        slot: 1,
        snapshot: { name: 'first' },
        saved_at: '2026-01-01T00:00:00Z',
      },
      {
        slot: 2,
        snapshot: { name: 'second' },
        saved_at: '2026-01-02T00:00:00Z',
      },
    ]);
  });
});

describe('PUT /api/builds', () => {
  it('updates the build of an existing slot', async () => {
    const response = await request('/api/builds', {
      ...auth,
      method: 'PUT',
      body: { slot: 2, snapshot: { name: 'renamed' } },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      slot: 2,
      snapshot: { name: 'renamed' },
    });
    expect(rows).toHaveLength(2);
  });

  it('creates a build in the next free slot', async () => {
    const response = await request('/api/builds', {
      ...auth,
      method: 'PUT',
      body: { slot: 3, snapshot: { name: 'third' } },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      slot: 3,
      snapshot: { name: 'third' },
    });
    expect(rows).toHaveLength(3);
  });

  it('refuses a slot past the next free one instead of moving the build', async () => {
    const response = await request('/api/builds', {
      ...auth,
      method: 'PUT',
      body: { slot: 7, snapshot: { name: 'seventh' } },
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Slot de build invalide.' });
    expect(rows).toHaveLength(2);
  });

  it('refuses a sixth build to a free account', async () => {
    addBuilds(3);
    const response = await request('/api/builds', {
      ...auth,
      method: 'PUT',
      body: { slot: 6, snapshot: { name: 'sixth' } },
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      error:
        'Limite de builds atteinte : abonnez-vous pour en créer davantage.',
    });
    expect(rows).toHaveLength(5);
  });

  it('lets a subscriber create more than five builds', async () => {
    addBuilds(3);
    subscriber = true;
    const response = await request('/api/builds', {
      ...auth,
      method: 'PUT',
      body: { slot: 6, snapshot: { name: 'sixth' } },
    });

    expect(response.status).toBe(200);
    expect(rows).toHaveLength(6);
  });

  it('still updates the builds past the limit of an expired subscriber', async () => {
    addBuilds(4);
    const response = await request('/api/builds', {
      ...auth,
      method: 'PUT',
      body: { slot: 6, snapshot: { name: 'renamed' } },
    });

    expect(response.status).toBe(200);
    expect(rows[5].snapshot).toEqual({ name: 'renamed' });
  });

  it('answers 400 with the legacy message on an invalid payload', async () => {
    const response = await request('/api/builds', {
      ...auth,
      method: 'PUT',
      body: { slot: 0, snapshot: {} },
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Payload build invalide.' });
  });
});

describe('DELETE /api/builds', () => {
  it('deletes the build of the slot', async () => {
    const response = await request('/api/builds?slot=1', {
      ...auth,
      method: 'DELETE',
    });

    expect(response.status).toBe(204);
    expect(response.headers.get('cache-control')).toBe(
      'no-store, no-cache, must-revalidate',
    );
    expect(rows.map((row) => row.id)).toEqual(['b']);
  });

  it('rejects an invalid slot', async () => {
    const response = await request('/api/builds?slot=abc', {
      ...auth,
      method: 'DELETE',
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Slot de build invalide.' });
  });

  it('answers 404 for an empty slot', async () => {
    const response = await request('/api/builds?slot=5', {
      ...auth,
      method: 'DELETE',
    });

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Build introuvable.' });
  });

  it('answers 403 when row level security skips the row', async () => {
    refuseDeletion = true;
    const response = await request('/api/builds?slot=1', {
      ...auth,
      method: 'DELETE',
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      error: 'Suppression du build refusée.',
    });
  });

  it('answers 500 with the database message', async () => {
    rows[0].id = 'boom';
    const response = await request('/api/builds?slot=1', {
      ...auth,
      method: 'DELETE',
    });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'db down' });
  });
});
