import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';

import {
  createPlayer,
  makeTestDb,
  playerUser,
  type TestDb,
} from '../../db/testing/test-db.js';
import { isDbError } from '../../platform/db-error.js';
import { makeCatalogRepo } from '../catalog/catalog.repo.postgres.js';
import { makeCatalogAdminRepo } from './catalog-admin.repo.postgres.js';
import type { NewItem, NewKit } from './catalog-admin.schema.js';

let testDb: TestDb;
const ADMIN = '90000';
const ALICE = '10001';

beforeAll(async () => {
  testDb = await makeTestDb();
  await createPlayer(testDb, ADMIN, { role: 'admin' });
  await createPlayer(testDb, ALICE);
  await testDb.admin.exec(
    `INSERT INTO public.title (id, name) VALUES ('t1', 'Gardien')`,
  );
}, 60_000);

afterAll(() => testDb.close());

const adminRepo = () =>
  makeCatalogAdminRepo(testDb.db)(playerUser(ADMIN, 'admin'));
const notAdmin = () => makeCatalogAdminRepo(testDb.db)(playerUser(ALICE));
const catalog = () => makeCatalogRepo(testDb.db);

const errorCode = (error: unknown) => (isDbError(error) ? error.code : error);

const newItem: NewItem = {
  id: 'test-1',
  name: 'Casque de test',
  image: '/assets/items/test.webp',
  tech: 40,
  integrity: 200,
  type: 'head',
  min_damage: null,
  max_damage: null,
  min_heal: null,
  max_heal: null,
  damage_bonus: null,
  hands: null,
  reach: null,
  hits_per_round: null,
  item_prerequisite: [{ property: 'strength', value: 50 }],
  item_prerequisite_title: [{ title_id: 't1' }],
  item_prerequisite_implant: [{ implant: { name: 'Geek' } }],
  item_prerequisite_race: [{ race: 'Elfe' }],
  item_effect: [
    { property: 'agility', value: 5 },
    { property: 'speed', value: -1 },
  ],
};

const newKit: NewKit = {
  id: 'kit-test-1',
  name: 'Kit de test',
  tech: 80,
  type: '2handsMelee',
  damage_bonus: 2,
  integrity_bonus: 10,
  reach_bonus: 1,
  kit_effect: [{ property: 'strength', value: 3 }],
  kit_prerequisite: [{ property: 'engineering', value: 60 }],
  kit_prerequisite_title: [],
  kit_prerequisite_implant: [],
  kit_prerequisite_race: [{ race: 'Orc' }],
};

describe('catalog admin repository (Postgres)', () => {
  it('creates an item with its lists, read back by the public catalogue', async () => {
    const created = await adminRepo().createItem(newItem);

    const { id, ...fields } = newItem;
    expect(created).toEqual({ id, ...fields });
    expect((await catalog().items()).find((item) => item.id === id)).toEqual(
      created,
    );
  });

  it('refuses an id already taken', async () => {
    await expect(
      adminRepo()
        .createItem(newItem)
        .catch((error: unknown) => Promise.reject(errorCode(error))),
    ).rejects.toBe('23505');
  });

  it('replaces the fields and every list of an item', async () => {
    const { id, ...fields } = newItem;
    const updated = await adminRepo().updateItem(id, {
      ...fields,
      tech: 60,
      item_prerequisite: [],
      item_prerequisite_title: [],
      item_prerequisite_implant: [],
      item_prerequisite_race: [{ race: 'Nain' }, { race: 'Orc' }],
      item_effect: [{ property: 'stealth', value: 2 }],
    });

    expect(updated).toMatchObject({
      id,
      tech: 60,
      item_prerequisite: [],
      item_prerequisite_title: [],
      item_prerequisite_implant: [],
      item_prerequisite_race: [{ race: 'Nain' }, { race: 'Orc' }],
      item_effect: [{ property: 'stealth', value: 2 }],
    });
  });

  it('answers null when updating an unknown item', async () => {
    const { id: _id, ...fields } = newItem;
    expect(await adminRepo().updateItem('nope', fields)).toBeNull();
  });

  it('refuses an unknown title', async () => {
    const { id, ...fields } = newItem;
    await expect(
      adminRepo()
        .updateItem(id, {
          ...fields,
          item_prerequisite_title: [{ title_id: 'unknown' }],
        })
        .catch((error: unknown) => Promise.reject(errorCode(error))),
    ).rejects.toBe('23503');
  });

  it('keeps the catalogue to admins', async () => {
    const { id, ...fields } = newItem;
    await expect(
      notAdmin()
        .createItem({ ...newItem, id: 'test-2' })
        .catch((error: unknown) => Promise.reject(errorCode(error))),
    ).rejects.toBe('42501');
    expect(await notAdmin().updateItem(id, fields)).toBeNull();
    expect(await notAdmin().deleteItem(id)).toBe(false);
    expect(
      await notAdmin().updateRace('Humain', {
        strength: 1,
        agility: 1,
        robustness: 1,
        perception: 1,
        stealth: 1,
        computing: 1,
        medicine: 1,
        engineering: 1,
        health: 1,
        stamina: 1,
      }),
    ).toBeNull();
  });

  it('deletes an item with its lists', async () => {
    expect(await adminRepo().deleteItem(newItem.id)).toBe(true);
    expect(await adminRepo().deleteItem(newItem.id)).toBe(false);

    const { rows } = await testDb.admin.query(
      'SELECT 1 FROM public.item_effect WHERE item_id = $1',
      [newItem.id],
    );
    expect(rows).toEqual([]);
  });

  it('creates, updates and deletes a kit', async () => {
    const { id, ...fields } = newKit;
    expect(await adminRepo().createKit(newKit)).toEqual(newKit);

    expect(
      await adminRepo().updateKit(id, {
        ...fields,
        damage_bonus: -1,
        kit_effect: [],
      }),
    ).toMatchObject({ id, damage_bonus: -1, kit_effect: [] });

    expect(await adminRepo().deleteKit(id)).toBe(true);
    expect((await catalog().kits()).some((kit) => kit.id === id)).toBe(false);
  });

  it('changes the values of a race', async () => {
    const values = {
      strength: 110,
      agility: 90,
      robustness: 100,
      perception: 100,
      stealth: 100,
      computing: 100,
      medicine: 100,
      engineering: 100,
      health: 500,
      stamina: 120,
    };

    expect(await adminRepo().updateRace('Nain', values)).toEqual({
      type: 'Nain',
      ...values,
    });
  });
});
