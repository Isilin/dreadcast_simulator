import { describe, expect, it } from 'vite-plus/test';

import { DbError } from '../../platform/db-error.js';
import {
  ADMIN_TOKEN,
  makeTestApi,
  VALID_TOKEN,
} from '../../testing/test-api.js';
import type { Item, Kit, Race } from '../catalog/catalog.schema.js';
import type { ItemFields, NewKit } from './catalog-admin.schema.js';

const fields: ItemFields = {
  name: 'Casque',
  image: '/assets/items/casque.webp',
  tech: 10,
  integrity: 100,
  type: 'head',
  min_damage: null,
  max_damage: null,
  min_heal: null,
  max_heal: null,
  damage_bonus: null,
  hands: null,
  reach: null,
  hits_per_round: null,
  item_prerequisite: [],
  item_prerequisite_title: [],
  item_prerequisite_implant: [],
  item_prerequisite_race: [],
  item_effect: [{ property: 'agility', value: 2 }],
};
const stored: Item = { id: '700', ...fields };

const kit: NewKit = {
  id: '800',
  name: 'Kit',
  tech: 10,
  type: 'head',
  damage_bonus: 0,
  integrity_bonus: 0,
  reach_bonus: 0,
  kit_effect: [],
  kit_prerequisite: [],
  kit_prerequisite_title: [],
  kit_prerequisite_implant: [],
  kit_prerequisite_race: [],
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
const { type: _type, ...raceValues } = human;

const request = makeTestApi({
  catalog: { items: async () => [stored], kits: async () => [] },
  catalogAdmin: {
    createItem: async (item) =>
      item.id === stored.id
        ? Promise.reject(new DbError({ code: '23505', message: 'duplicate' }))
        : item,
    updateItem: async (id, update) =>
      id === stored.id ? { id, ...update } : null,
    deleteItem: async (id) => id === stored.id,
    createKit: async (created): Promise<Kit> => created,
    updateKit: async () =>
      Promise.reject(new DbError({ code: '23503', message: 'fk' })),
    updateRace: async (type, values) => ({ type, ...values }),
  },
});

describe('catalog admin routes', () => {
  it('keeps the routes to signed-in admins', async () => {
    expect((await request('/api/admin/items')).status).toBe(401);
    expect(
      (await request('/api/admin/items', { token: VALID_TOKEN })).status,
    ).toBe(403);
    expect(
      (
        await request('/api/admin/items/700', {
          method: 'DELETE',
          token: VALID_TOKEN,
        })
      ).status,
    ).toBe(403);
  });

  it('reads the catalogue without caching it', async () => {
    const response = await request('/api/admin/items', { token: ADMIN_TOKEN });

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(await response.json()).toEqual([stored]);
  });

  it('creates an item (201), 409 when its id is taken', async () => {
    const created = await request('/api/admin/items', {
      method: 'POST',
      token: ADMIN_TOKEN,
      body: { ...fields, id: '701' },
    });
    expect(created.status).toBe(201);
    expect(await created.json()).toEqual({ ...fields, id: '701' });

    const taken = await request('/api/admin/items', {
      method: 'POST',
      token: ADMIN_TOKEN,
      body: stored,
    });
    expect(taken.status).toBe(409);
    expect(await taken.json()).toEqual({
      error: 'Cet identifiant existe déjà.',
    });
  });

  it('rejects an invalid item with the field at fault', async () => {
    const response = await request('/api/admin/items/700', {
      method: 'PUT',
      token: ADMIN_TOKEN,
      body: {
        ...fields,
        item_effect: [
          { property: 'agility', value: 2 },
          { property: 'agility', value: 3 },
        ],
      },
    });

    expect(response.status).toBe(400);
    const body = (await response.json()) as { error: string };
    expect(body.error).toContain('item_effect');
  });

  it('rejects heals without both bounds', async () => {
    const response = await request('/api/admin/items/700', {
      method: 'PUT',
      token: ADMIN_TOKEN,
      body: { ...fields, min_heal: 3 },
    });

    expect(response.status).toBe(400);
  });

  it('updates an item, 404 when unknown', async () => {
    const updated = await request('/api/admin/items/700', {
      method: 'PUT',
      token: ADMIN_TOKEN,
      body: { ...fields, tech: 20 },
    });
    expect(updated.status).toBe(200);
    expect(await updated.json()).toMatchObject({ id: '700', tech: 20 });

    const unknown = await request('/api/admin/items/999', {
      method: 'PUT',
      token: ADMIN_TOKEN,
      body: fields,
    });
    expect(unknown.status).toBe(404);
  });

  it('deletes an item, 404 when unknown', async () => {
    const deleted = await request('/api/admin/items/700', {
      method: 'DELETE',
      token: ADMIN_TOKEN,
    });
    expect(deleted.status).toBe(200);
    expect(await deleted.json()).toEqual({ id: '700' });

    expect(
      (
        await request('/api/admin/items/999', {
          method: 'DELETE',
          token: ADMIN_TOKEN,
        })
      ).status,
    ).toBe(404);
  });

  it('creates a kit, 400 for an unknown title', async () => {
    const created = await request('/api/admin/kits', {
      method: 'POST',
      token: ADMIN_TOKEN,
      body: kit,
    });
    expect(created.status).toBe(201);

    const { id, ...kitFields } = kit;
    const unknownTitle = await request(`/api/admin/kits/${id}`, {
      method: 'PUT',
      token: ADMIN_TOKEN,
      body: { ...kitFields, kit_prerequisite_title: [{ title_id: 'x' }] },
    });
    expect(unknownTitle.status).toBe(400);
    expect(await unknownTitle.json()).toEqual({
      error: 'Titre ou implant inconnu.',
    });
  });

  it('updates the values of a race, 400 for an unknown race', async () => {
    const updated = await request('/api/admin/races/Humain', {
      method: 'PUT',
      token: ADMIN_TOKEN,
      body: { ...raceValues, strength: 120 },
    });
    expect(updated.status).toBe(200);
    expect(await updated.json()).toEqual({ ...human, strength: 120 });

    expect(
      (
        await request('/api/admin/races/Dragon', {
          method: 'PUT',
          token: ADMIN_TOKEN,
          body: raceValues,
        })
      ).status,
    ).toBe(400);
  });
});
