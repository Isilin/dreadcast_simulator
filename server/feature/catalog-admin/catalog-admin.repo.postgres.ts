import { eq, inArray, sql } from 'drizzle-orm';

import { withUser, type Db, type Tx } from '../../db/client.js';
import { firstOrNull, single } from '../../db/rows.js';
import {
  implant,
  item,
  item_effect,
  item_prerequisite,
  item_prerequisite_implant,
  item_prerequisite_race,
  item_prerequisite_title,
  kit,
  kit_effect,
  kit_prerequisite,
  kit_prerequisite_implant,
  kit_prerequisite_race,
  kit_prerequisite_title,
  race,
} from '../../db/schema.js';
import type { User } from '../../platform/auth.js';
import { DbError } from '../../platform/db-error.js';
import {
  queryItems,
  queryKits,
  queryRaces,
} from '../catalog/catalog.repo.postgres.js';
import type { CatalogAdminRepo } from './catalog-admin.repo.js';
import type { ItemFields, KitFields } from './catalog-admin.schema.js';

/** Ids of the implants named, in the same order. */
const implantIds = async (
  tx: Tx,
  prerequisites: ReadonlyArray<{ implant: { name: string } }>,
): Promise<Array<number>> => {
  const names = prerequisites.map(({ implant: { name } }) => name);
  if (names.length === 0) {
    return [];
  }
  const rows = await tx
    .select({ id: implant.id, name: implant.name })
    .from(implant)
    .where(inArray(implant.name, names));
  const byName = new Map(rows.map(({ id, name }) => [name, id]));
  return names.map((name) => {
    const id = byName.get(name);
    if (id === undefined) {
      // Same answer as a foreign key: an unknown reference.
      throw new DbError({ code: '23503', message: `Unknown implant ${name}` });
    }
    return id;
  });
};

const itemColumns = (fields: ItemFields) => ({
  name: fields.name,
  image: fields.image,
  tech: fields.tech,
  integrity: fields.integrity,
  type: fields.type,
  min_damage: fields.min_damage,
  max_damage: fields.max_damage,
  min_heal: fields.min_heal,
  max_heal: fields.max_heal,
  damage_bonus: fields.damage_bonus,
  hands: fields.hands,
  reach: fields.reach,
  hits_per_round: fields.hits_per_round,
});

/** Replaces the effects and prerequisites of an item. */
const writeItemLists = async (tx: Tx, id: string, fields: ItemFields) => {
  await tx.delete(item_effect).where(eq(item_effect.item_id, id));
  await tx.delete(item_prerequisite).where(eq(item_prerequisite.item_id, id));
  await tx
    .delete(item_prerequisite_title)
    .where(eq(item_prerequisite_title.item_id, id));
  await tx
    .delete(item_prerequisite_implant)
    .where(eq(item_prerequisite_implant.item_id, id));
  await tx
    .delete(item_prerequisite_race)
    .where(eq(item_prerequisite_race.item_id, id));

  if (fields.item_effect.length > 0) {
    await tx
      .insert(item_effect)
      .values(fields.item_effect.map((stat) => ({ item_id: id, ...stat })));
  }
  if (fields.item_prerequisite.length > 0) {
    await tx
      .insert(item_prerequisite)
      .values(
        fields.item_prerequisite.map((stat) => ({ item_id: id, ...stat })),
      );
  }
  if (fields.item_prerequisite_title.length > 0) {
    await tx.insert(item_prerequisite_title).values(
      fields.item_prerequisite_title.map(({ title_id }) => ({
        item_id: id,
        title_id,
      })),
    );
  }
  const implants = await implantIds(tx, fields.item_prerequisite_implant);
  if (implants.length > 0) {
    await tx
      .insert(item_prerequisite_implant)
      .values(implants.map((implant_id) => ({ item_id: id, implant_id })));
  }
  if (fields.item_prerequisite_race.length > 0) {
    await tx.insert(item_prerequisite_race).values(
      fields.item_prerequisite_race.map(({ race }) => ({
        item_id: id,
        race,
      })),
    );
  }
};

const kitColumns = (fields: KitFields) => ({
  name: fields.name,
  tech: fields.tech,
  type: fields.type,
  damage_bonus: fields.damage_bonus,
  integrity_bonus: fields.integrity_bonus,
  reach_bonus: fields.reach_bonus,
});

/** Replaces the effects and prerequisites of a kit. */
const writeKitLists = async (tx: Tx, id: string, fields: KitFields) => {
  await tx.delete(kit_effect).where(eq(kit_effect.kit_id, id));
  await tx.delete(kit_prerequisite).where(eq(kit_prerequisite.kit_id, id));
  await tx
    .delete(kit_prerequisite_title)
    .where(eq(kit_prerequisite_title.kit_id, id));
  await tx
    .delete(kit_prerequisite_implant)
    .where(eq(kit_prerequisite_implant.kit_id, id));
  await tx
    .delete(kit_prerequisite_race)
    .where(eq(kit_prerequisite_race.kit_id, id));

  if (fields.kit_effect.length > 0) {
    await tx
      .insert(kit_effect)
      .values(fields.kit_effect.map((stat) => ({ kit_id: id, ...stat })));
  }
  if (fields.kit_prerequisite.length > 0) {
    await tx
      .insert(kit_prerequisite)
      .values(fields.kit_prerequisite.map((stat) => ({ kit_id: id, ...stat })));
  }
  if (fields.kit_prerequisite_title.length > 0) {
    await tx.insert(kit_prerequisite_title).values(
      fields.kit_prerequisite_title.map(({ title_id }) => ({
        kit_id: id,
        title_id,
      })),
    );
  }
  const implants = await implantIds(tx, fields.kit_prerequisite_implant);
  if (implants.length > 0) {
    await tx
      .insert(kit_prerequisite_implant)
      .values(implants.map((implant_id) => ({ kit_id: id, implant_id })));
  }
  if (fields.kit_prerequisite_race.length > 0) {
    await tx
      .insert(kit_prerequisite_race)
      .values(
        fields.kit_prerequisite_race.map(({ race }) => ({ kit_id: id, race })),
      );
  }
};

const NOW = sql`CURRENT_TIMESTAMP`;

export const makeCatalogAdminRepo =
  (db: Db) =>
  (admin: User): CatalogAdminRepo => ({
    createItem: ({ id, ...fields }) =>
      withUser(db, admin, async (tx) => {
        await tx.insert(item).values({ id, ...itemColumns(fields) });
        await writeItemLists(tx, id, fields);
        return single(await queryItems(tx, eq(item.id, id)));
      }),
    updateItem: (id, fields) =>
      withUser(db, admin, async (tx) => {
        const updated = await tx
          .update(item)
          .set({ ...itemColumns(fields), updated_at: NOW })
          .where(eq(item.id, id))
          .returning({ id: item.id });
        if (updated.length === 0) {
          return null;
        }
        await writeItemLists(tx, id, fields);
        return single(await queryItems(tx, eq(item.id, id)));
      }),
    deleteItem: (id) =>
      withUser(db, admin, async (tx) => {
        const deleted = await tx
          .delete(item)
          .where(eq(item.id, id))
          .returning({ id: item.id });
        return deleted.length > 0;
      }),
    createKit: ({ id, ...fields }) =>
      withUser(db, admin, async (tx) => {
        await tx.insert(kit).values({ id, ...kitColumns(fields) });
        await writeKitLists(tx, id, fields);
        return single(await queryKits(tx, eq(kit.id, id)));
      }),
    updateKit: (id, fields) =>
      withUser(db, admin, async (tx) => {
        const updated = await tx
          .update(kit)
          .set({ ...kitColumns(fields), updated_at: NOW })
          .where(eq(kit.id, id))
          .returning({ id: kit.id });
        if (updated.length === 0) {
          return null;
        }
        await writeKitLists(tx, id, fields);
        return single(await queryKits(tx, eq(kit.id, id)));
      }),
    deleteKit: (id) =>
      withUser(db, admin, async (tx) => {
        const deleted = await tx
          .delete(kit)
          .where(eq(kit.id, id))
          .returning({ id: kit.id });
        return deleted.length > 0;
      }),
    updateRace: (type, fields) =>
      withUser(db, admin, async (tx) => {
        const updated = await tx
          .update(race)
          .set({ ...fields, updated_at: NOW })
          .where(eq(race.type, type))
          .returning({ type: race.type });
        if (updated.length === 0) {
          return null;
        }
        return firstOrNull(await queryRaces(tx, eq(race.type, type)));
      }),
  });
