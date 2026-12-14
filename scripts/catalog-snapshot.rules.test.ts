import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';

import { makeTestDb, type TestDb } from '../server/db/testing/test-db.js';
import { makeCatalogRepo } from '../server/feature/catalog/catalog.repo.postgres.js';
import {
  literal,
  renderCatalogSnapshot,
  type CatalogSnapshot,
} from './catalog-snapshot.rules.js';

let testDb: TestDb;

beforeAll(async () => {
  testDb = await makeTestDb();
}, 60_000);

afterAll(() => testDb.close());

/** The catalogue of the test database, as the public API serves it. */
const readCatalog = async (): Promise<CatalogSnapshot> => {
  const catalog = makeCatalogRepo(testDb.db);
  const [items, kits, races, titles, implants] = await Promise.all([
    catalog.items(),
    catalog.kits(),
    catalog.races(),
    catalog.titles(),
    catalog.implants(),
  ]);
  return { items, kits, races, titles, implants };
};

/** By id: names are not unique, and Postgres sorts them its own way. */
const sortedById = <E extends { id: string }>(entries: ReadonlyArray<E>) =>
  [...entries].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

/** Effect rows with their generated ids, to see what a replay rewrote. */
const effectIds = async () =>
  (
    await testDb.admin.query<{ id: string }>(
      'SELECT id FROM public.item_effect ORDER BY id',
    )
  ).rows;

describe('catalogue snapshot', () => {
  it('quotes strings and writes NULL', () => {
    expect(literal("Peau d'acier")).toBe("'Peau d''acier'");
    expect(literal(null)).toBe('NULL');
    expect(literal(-3)).toBe('-3');
  });

  it('gives back the catalogue it was made from, removals included', async () => {
    const source = await readCatalog();
    const [kept, changed, removed] = source.items;
    const [firstKit, removedKit] = source.kits;
    if (!kept || !changed || !removed || !firstKit || !removedKit) {
      throw new Error('Seeded catalogue expected');
    }
    const target: CatalogSnapshot = {
      ...source,
      titles: [{ id: 'garde', name: "Garde d'élite" }],
      items: [
        kept,
        {
          ...changed,
          name: "Nom d'essai",
          tech: changed.tech + 7,
          item_effect: [{ property: 'stealth', value: -2 }],
          item_prerequisite_title: [{ title_id: 'garde' }],
          item_prerequisite_implant: [{ implant: { name: 'Geek' } }],
          item_prerequisite_race: [{ race: 'Elfe' }],
        },
        ...source.items.slice(3),
      ],
      kits: [
        { ...firstKit, reach_bonus: 1, kit_prerequisite: [] },
        ...source.kits.slice(2),
      ],
      races: source.races.map((race) =>
        race.type === 'Humain' ? { ...race, health: race.health + 1 } : race,
      ),
    };

    await testDb.admin.exec(renderCatalogSnapshot(target));
    const after = await readCatalog();

    expect(sortedById(after.items)).toEqual(sortedById(target.items));
    expect(sortedById(after.kits)).toEqual(sortedById(target.kits));
    expect(after.races).toEqual(target.races);
    expect(after.titles).toEqual(target.titles);
  });

  it('keeps the rows already right on replay', async () => {
    const snapshot = renderCatalogSnapshot(await readCatalog());
    await testDb.admin.exec(snapshot);
    const before = await effectIds();

    await testDb.admin.exec(snapshot);

    expect(await effectIds()).toEqual(before);
  });

  it('refuses an implant it does not know', async () => {
    const source = await readCatalog();
    const [item] = source.items;
    if (!item) throw new Error('Seeded catalogue expected');

    expect(() =>
      renderCatalogSnapshot({
        ...source,
        implants: [],
        items: [
          {
            ...item,
            item_prerequisite_implant: [{ implant: { name: 'Geek' } }],
          },
        ],
      }),
    ).toThrow('Unknown implant: Geek');
  });
});
