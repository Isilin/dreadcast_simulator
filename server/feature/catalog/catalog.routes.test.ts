import { describe, expect, it } from 'vite-plus/test';

import { DbError, NO_ROWS } from '../../platform/db-error.js';
import { makeTestApi } from '../../testing/test-api.js';
import type { Drug, Race } from './catalog.schema.js';

const caducee: Drug = {
  id: '0',
  name: 'Caducée',
  image: '/assets/drugs/caducee.webp',
  stat_modifier: [{ property: 'medicine', value: 20 }],
};

const human: Race = {
  type: 'Humain',
  strength: 100,
  agility: 100,
  robustness: 100,
  perception: 100,
  stealth: 100,
  computing: 100,
  medicine: 100,
  engineering: 100,
  health: 480,
  stamina: 100,
};

const request = makeTestApi({
  catalog: {
    items: async () => [],
    kits: async () => [],
    implants: () => Promise.reject(new DbError({ message: 'connection lost' })),
    races: async () => [human],
    titles: async () => [],
    drugs: async () => [caducee],
    drug: (id) =>
      id === caducee.id
        ? Promise.resolve(caducee)
        : Promise.reject(new DbError({ code: NO_ROWS, message: '0 rows' })),
  },
});

describe('catalog', () => {
  it('serves reference data with the public cache policy', async () => {
    const response = await request('/api/races');

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe(
      'public, max-age=3600, stale-while-revalidate=86400',
    );
    expect(await response.json()).toEqual([human]);
  });

  it('returns one drug with ?id=', async () => {
    const response = await request('/api/drugs?id=0');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(caducee);
  });

  it('returns the list when ?id= is blank', async () => {
    const response = await request('/api/drugs?id=%20');

    expect(await response.json()).toEqual([caducee]);
  });

  it('answers 404 with the legacy body for an unknown drug', async () => {
    const response = await request('/api/drugs?id=unknown');

    expect(response.status).toBe(404);
    expect(response.headers.get('cache-control')).toBeNull();
    expect(await response.json()).toEqual({ error: 'Drug not found' });
  });

  it('answers 500 with the database message', async () => {
    const response = await request('/api/implants');

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'connection lost' });
  });
});
