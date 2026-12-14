import { z } from '@hono/zod-openapi';
import { asc, eq, type AnyColumn, type SQL } from 'drizzle-orm';

import { withAnon, type Db, type Tx } from '../../db/client.js';
import { decodeRows, single } from '../../db/rows.js';
import {
  drug,
  implant,
  implant_attribute,
  implant_value,
  item,
  kit,
  race,
  title,
} from '../../db/schema.js';
import type { CatalogRepo } from './catalog.repo.js';
import { Drug, Implant, Item, Kit, Race } from './catalog.schema.js';

// Implant names are plain text in the database: validate them (and the
// bounds) against the contract. Parsing also drops the join columns the
// nested queries bring along.
const decodeItems = decodeRows(z.array(Item));
const decodeKits = decodeRows(z.array(Kit));
const decodeImplants = decodeRows(z.array(Implant));
const decodeRaces = decodeRows(z.array(Race));
// The stat_property enum also holds internal stats (protection), which no
// drug may carry: the contract checks it.
const decodeDrugs = decodeRows(z.array(Drug));

// Every nested list has an explicit order: without ORDER BY, Postgres returns
// rows in whatever order the plan reads them, which differs from one database
// to another. Stats follow the stat_property enum (strength, agility, ...),
// unique per parent.
const PROPERTY_VALUE = {
  columns: { property: true, value: true },
  orderBy: (table: { property: AnyColumn }) => asc(table.property),
} as const;
const IMPLANT_NAME = {
  columns: { implant_id: true },
  with: { implant: { columns: { name: true } } },
  orderBy: (table: { implant_id: AnyColumn }) => asc(table.implant_id),
} as const;
const TITLE_ID = {
  columns: { title_id: true },
  orderBy: (table: { title_id: AnyColumn }) => asc(table.title_id),
} as const;
const RACE = {
  columns: { race: true },
  orderBy: (table: { race: AnyColumn }) => asc(table.race),
} as const;

const DRUG_QUERY = {
  columns: { id: true, name: true, image: true },
  with: { stat_modifier: PROPERTY_VALUE },
} as const;

/** Items with their nested lists, by name; `where` narrows them. */
export const queryItems = async (tx: Tx, where?: SQL) =>
  decodeItems(
    await tx.query.item.findMany({
      columns: {
        id: true,
        name: true,
        image: true,
        tech: true,
        integrity: true,
        type: true,
        min_damage: true,
        max_damage: true,
        min_heal: true,
        max_heal: true,
        damage_bonus: true,
        hands: true,
        reach: true,
        hits_per_round: true,
      },
      with: {
        item_prerequisite: PROPERTY_VALUE,
        item_prerequisite_title: TITLE_ID,
        item_prerequisite_implant: IMPLANT_NAME,
        item_prerequisite_race: RACE,
        item_effect: PROPERTY_VALUE,
      },
      orderBy: asc(item.name),
      where,
    }),
  );

/** Kits with their nested lists, by name; `where` narrows them. */
export const queryKits = async (tx: Tx, where?: SQL) =>
  decodeKits(
    await tx.query.kit.findMany({
      columns: {
        id: true,
        name: true,
        tech: true,
        type: true,
        damage_bonus: true,
        integrity_bonus: true,
        reach_bonus: true,
      },
      with: {
        kit_effect: PROPERTY_VALUE,
        kit_prerequisite: PROPERTY_VALUE,
        kit_prerequisite_title: TITLE_ID,
        kit_prerequisite_implant: IMPLANT_NAME,
        kit_prerequisite_race: RACE,
      },
      orderBy: asc(kit.name),
      where,
    }),
  );

/** Races, by type; `where` narrows them. */
export const queryRaces = async (tx: Tx, where?: SQL) =>
  decodeRaces(
    await tx
      .select({
        type: race.type,
        strength: race.strength,
        agility: race.agility,
        robustness: race.robustness,
        perception: race.perception,
        stealth: race.stealth,
        computing: race.computing,
        medicine: race.medicine,
        engineering: race.engineering,
        health: race.health,
        stamina: race.stamina,
      })
      .from(race)
      .where(where)
      .orderBy(asc(race.type)),
  );

export const makeCatalogRepo = (db: Db): CatalogRepo => ({
  items: () => withAnon(db, (tx) => queryItems(tx)),
  kits: () => withAnon(db, (tx) => queryKits(tx)),
  implants: () =>
    withAnon(db, async (tx) =>
      decodeImplants(
        await tx.query.implant.findMany({
          columns: { id: true, name: true, level_max: true },
          with: {
            implant_attribute: {
              columns: { attribute: true },
              orderBy: asc(implant_attribute.attribute),
            },
            implant_value: {
              columns: { level: true, value: true },
              orderBy: asc(implant_value.level),
            },
          },
          orderBy: asc(implant.id),
        }),
      ),
    ),
  races: () => withAnon(db, (tx) => queryRaces(tx)),
  titles: () =>
    withAnon(db, (tx) =>
      tx
        .select({ id: title.id, name: title.name })
        .from(title)
        .orderBy(asc(title.name)),
    ),
  drugs: () =>
    withAnon(db, async (tx) =>
      decodeDrugs(
        await tx.query.drug.findMany({ ...DRUG_QUERY, orderBy: asc(drug.id) }),
      ),
    ),
  drug: (id) =>
    withAnon(db, async (tx) =>
      single(
        decodeDrugs(
          await tx.query.drug.findMany({
            ...DRUG_QUERY,
            where: eq(drug.id, id),
          }),
        ),
      ),
    ),
});
