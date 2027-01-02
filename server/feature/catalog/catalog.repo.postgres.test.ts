import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';

import { stat_property } from '../../db/schema.js';
import { makeTestDb, type TestDb } from '../../db/testing/test-db.js';
import { makeCatalogRepo } from './catalog.repo.postgres.js';

/** Stats come back in the stat_property enum order, whatever the plan. */
const expectEnumOrder = (
  lists: ReadonlyArray<ReadonlyArray<{ property: string }>>,
) => {
  const rank = (property: string) =>
    stat_property.enumValues.indexOf(property as never);
  const multi = lists.filter((list) => list.length > 1);
  expect(multi.length).toBeGreaterThan(0);
  for (const list of multi) {
    const ranks = list.map(({ property }) => rank(property));
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  }
};

let testDb: TestDb;

/** Rows of a table: the catalogue follows production (seed 900), so no
 *  test counts its entries by heart. */
const countOf = async (table: 'item' | 'kit') =>
  (
    await testDb.admin.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM public.${table}`,
    )
  ).rows[0]?.n;

beforeAll(async () => {
  testDb = await makeTestDb();
}, 60_000);

afterAll(() => testDb.close());

describe('catalog repository (Postgres, seeded)', () => {
  it('reads every item with its nested prerequisites and effects', async () => {
    // The seeds have no implant prerequisite.
    const { rows } = await testDb.admin.query<{
      item_id: string;
      name: string;
    }>(`
      INSERT INTO public.item_prerequisite_implant (item_id, implant_id)
      SELECT (SELECT id FROM public.item ORDER BY id LIMIT 1), 3
      RETURNING item_id, (SELECT name FROM public.implant WHERE id = 3) AS name
    `);
    const [prerequisite] = rows;

    const items = await makeCatalogRepo(testDb.db).items();

    expect(items).toHaveLength((await countOf('item')) ?? -1);
    const names = items.map((item) => item.name);
    expect(names).toEqual(
      [...names].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)),
    );
    const withEffects = items.find((item) => item.item_effect.length > 0);
    expect(withEffects?.item_effect[0]).toEqual({
      property: expect.any(String),
      value: expect.any(Number),
    });
    expect(
      items.find((item) => item.id === prerequisite?.item_id)
        ?.item_prerequisite_implant,
    ).toEqual([{ implant: { name: prerequisite?.name } }]);
    expectEnumOrder(items.map((item) => item.item_prerequisite));
    expectEnumOrder(items.map((item) => item.item_effect));
  });

  it('reads kits, implants (numeric values as numbers) and races', async () => {
    const catalog = makeCatalogRepo(testDb.db);

    const kits = await catalog.kits();
    expect(kits).toHaveLength((await countOf('kit')) ?? -1);
    expectEnumOrder(kits.map((kit) => kit.kit_effect));

    const implants = await catalog.implants();
    expect(implants).toHaveLength(30);
    expect(implants.map((implant) => implant.id)).toEqual(
      implants.map((implant) => implant.id).sort((a, b) => a - b),
    );
    const withValues = implants.find((implant) => implant.implant_value.length);
    expect(typeof withValues?.implant_value[0]?.value).toBe('number');
    for (const { implant_value } of implants) {
      const levels = implant_value.map(({ level }) => level);
      expect(levels).toEqual([...levels].sort((a, b) => a - b));
    }

    const races = await catalog.races();
    expect(races).toHaveLength(11);
    expect(races[0]?.type).toBe('Humain');
  });

  it('reads drugs, one drug, and fails on an unknown one', async () => {
    const catalog = makeCatalogRepo(testDb.db);
    const drugs = await catalog.drugs();
    expect(drugs).toHaveLength(9);

    const [first] = drugs;
    if (!first) {
      throw new Error('No drug');
    }
    expect(await catalog.drug(first.id)).toEqual(first);
    expect(first.stat_modifier[0]).toEqual({
      property: expect.any(String),
      value: expect.any(Number),
    });

    await expect(catalog.drug('unknown')).rejects.toMatchObject({
      code: 'NO_ROWS',
    });
    expect(await catalog.titles()).toEqual([]);
  });

  it('carries the Dreadcast v4.17.2 balance', async () => {
    const catalog = makeCatalogRepo(testDb.db);
    const items = new Map(
      (await catalog.items()).map((item) => [item.id, item]),
    );
    const kits = new Map((await catalog.kits()).map((kit) => [kit.id, kit]));
    const effect = (
      list: ReadonlyArray<{ property: string; value: number }> | undefined,
      property: string,
    ) => list?.find((entry) => entry.property === property)?.value;

    expect(items.get('606')).toMatchObject({
      type: '2handsShot',
      min_heal: 25,
      max_heal: 75,
    });
    expect(items.get('590')?.type).toBe('1handMelee');
    expect(items.get('553')).toMatchObject({
      min_damage: 12,
      max_damage: 16,
      reach: 4,
      tech: 260,
    });
    const blouse = items.get('134')?.item_effect;
    expect(effect(blouse, 'medicine')).toBe(15);
    expect(effect(blouse, 'stamina')).toBeUndefined();
    expect(items.get('163')).toBeUndefined();
    expect(effect(items.get('107')?.item_effect, 'medicine')).toBe(25);
    expect(effect(items.get('108')?.item_effect, 'engineering')).toBe(17);
    expect(effect(items.get('446')?.item_effect, 'engineering')).toBe(8);
    expect(effect(items.get('409')?.item_effect, 'engineering')).toBe(8);
    expect(items.get('311')?.name).toBe('Bottes à piques');
    expect(items.get('608')).toMatchObject({
      name: 'Viper F-142',
      min_heal: 20,
      max_heal: 40,
      item_prerequisite: [{ property: 'medicine', value: 150 }],
    });

    expect(kits.get('514')).toMatchObject({ damage_bonus: 3 });
    expect(effect(kits.get('514')?.kit_effect, 'strength')).toBe(15);
    expect(kits.get('508')).toMatchObject({ tech: 120, damage_bonus: -1 });
    expect(kits.get('537')?.kit_effect).toEqual([
      { property: 'perception', value: 8 },
    ]);
  });

  it('carries the December patch', async () => {
    const catalog = makeCatalogRepo(testDb.db);
    const items = new Map(
      (await catalog.items()).map((item) => [item.id, item]),
    );
    const kits = new Map((await catalog.kits()).map((kit) => [kit.id, kit]));
    const implants = new Map(
      (await catalog.implants()).map((implant) => [implant.name, implant]),
    );
    const penalties = (await catalog.drugs()).flatMap(({ stat_modifier }) =>
      stat_modifier.filter(({ value }) => value < 0).map(({ value }) => value),
    );

    for (const name of [
      'Ninja',
      'Polyvalent',
      "Tireur d'élite",
      'Oeil de lynx',
      'Enragé',
    ] as const) {
      expect(implants.get(name)?.level_max).toBe(9);
      expect(implants.get(name)?.implant_value).toHaveLength(9);
    }
    const steelSkin = implants.get("Peau d'acier");
    expect(steelSkin?.implant_attribute).toEqual([{ attribute: 'protection' }]);
    expect(steelSkin?.implant_value.at(-1)).toEqual({ level: 10, value: 20 });

    expect(items.get('525')?.integrity).toBe(320);
    const sword = items.get('525')?.item_effect ?? [];
    expect(sword.filter(({ value }) => value < 0)).toEqual([]);
    expect(items.get('327')?.item_effect).toContainEqual({
      property: 'agility',
      value: 5,
    });
    expect(items.get('512')).toMatchObject({ type: '1handMelee', hands: 1 });

    expect(kits.get('523')?.tech).toBe(200);
    expect(kits.get('520')?.damage_bonus).toBe(2);
    expect(kits.get('521')).toMatchObject({ damage_bonus: -1, kit_effect: [] });
    expect(kits.get('527')?.integrity_bonus).toBe(25);
    expect(kits.get('526')).toMatchObject({ damage_bonus: 2, reach_bonus: 1 });
    expect(kits.get('515')?.tech).toBe(180);

    expect(penalties).not.toHaveLength(0);
    expect(new Set(penalties)).toEqual(new Set([-30]));
  });

  it('has the damage bonus of the kits no patch note cites', async () => {
    const kits = new Map(
      (await makeCatalogRepo(testDb.db).kits()).map((kit) => [kit.id, kit]),
    );

    const bonuses = {
      '505': 3, // Imposant
      '509': 1, // Bricolé
      '512': 8, // Forgé en apesanteur
      '515': 1, // Rétropropulsé
      '516': 4, // Tranchant
      '524': 4, // Interfacé
      '534': 8, // De bonne facture
      '536': 5, // Elfique (two-handed shot)
      '537': 2, // En titane
      '539': 8, // instable
    };
    for (const [id, damage_bonus] of Object.entries(bonuses)) {
      expect(kits.get(id)).toMatchObject({ damage_bonus });
    }
  });

  it('caps Chameau and Monsieur Clone at 5 levels', async () => {
    const implants = new Map(
      (await makeCatalogRepo(testDb.db).implants()).map((implant) => [
        implant.name,
        implant,
      ]),
    );

    expect(implants.get('Chameau')?.level_max).toBe(5);
    expect(implants.get('Monsieur Clone')?.level_max).toBe(5);
  });

  it('drops the AXXXP speed penalty and sets the Orc kit to 120 tech', async () => {
    const catalog = makeCatalogRepo(testDb.db);
    const items = new Map(
      (await catalog.items()).map((item) => [item.id, item]),
    );
    const kits = new Map((await catalog.kits()).map((kit) => [kit.id, kit]));

    expect(items.get('516')?.item_effect).toEqual([
      { property: 'robustness', value: 40 },
    ]);
    expect(kits.get('514')?.tech).toBe(120);
  });
});
