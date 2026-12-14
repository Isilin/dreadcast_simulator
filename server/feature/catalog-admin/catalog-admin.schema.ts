import { z } from '@hono/zod-openapi';

import {
  ImplantName,
  ItemType,
  RaceType,
  StatProperty,
} from '../catalog/catalog.schema.js';

/**
 * What an admin sends to create or change a catalogue entry: the shape the
 * catalogue reads (GET /items, /kits), with the bounds of the database
 * checks. Nested lists replace the stored ones.
 */

const Int = z.number().int();
const NonNegativeInt = Int.min(0);
const NullableNonNegativeInt = NonNegativeInt.nullable();

/** Dreadcast's id of the item or kit (digits in the game). */
export const CatalogId = z
  .string()
  .trim()
  .regex(/^[\w-]{1,32}$/u, 'Identifiant : lettres, chiffres, - ou _')
  .openapi({ example: '516' });

const Name = z.string().trim().min(1).max(120);

/** Each property at most once in a list (unique key of the table). */
const uniqueBy =
  <T>(key: (entry: T) => string, label: string) =>
  (entries: ReadonlyArray<T>, ctx: z.RefinementCtx) => {
    const seen = new Set<string>();
    for (const entry of entries) {
      const value = key(entry);
      if (seen.has(value)) {
        ctx.addIssue({
          code: 'custom',
          message: `${label} en double : ${value}`,
        });
      }
      seen.add(value);
    }
  };

/** Effects: a non-zero bonus or penalty per stat. */
const Effects = z
  .array(
    z.object({ property: StatProperty, value: Int.refine((v) => v !== 0) }),
  )
  .superRefine(uniqueBy(({ property }) => property, 'Stat'));

/** Stat prerequisites: a positive minimum per stat. */
const StatPrerequisites = z
  .array(z.object({ property: StatProperty, value: Int.min(1) }))
  .superRefine(uniqueBy(({ property }) => property, 'Stat'));

const TitlePrerequisites = z
  .array(z.object({ title_id: z.string().min(1) }))
  .superRefine(uniqueBy(({ title_id }) => title_id, 'Titre'));

const ImplantPrerequisites = z
  .array(z.object({ implant: z.object({ name: ImplantName }) }))
  .superRefine(uniqueBy(({ implant }) => implant.name, 'Implant'));

const RacePrerequisites = z
  .array(z.object({ race: RaceType }))
  .superRefine(uniqueBy(({ race }) => race, 'Race'));

export const ItemFields = z
  .object({
    name: Name,
    image: z.string().trim().min(1).max(300),
    tech: NonNegativeInt,
    integrity: NonNegativeInt,
    type: ItemType,
    min_damage: NullableNonNegativeInt,
    max_damage: NullableNonNegativeInt,
    min_heal: NullableNonNegativeInt,
    max_heal: NullableNonNegativeInt,
    damage_bonus: Int.min(0).max(5).nullable(),
    hands: Int.min(1).max(2).nullable(),
    reach: Int.min(0).max(14).nullable(),
    hits_per_round: Int.min(1).nullable(),
    item_prerequisite: StatPrerequisites,
    item_prerequisite_title: TitlePrerequisites,
    item_prerequisite_implant: ImplantPrerequisites,
    item_prerequisite_race: RacePrerequisites,
    item_effect: Effects,
  })
  .refine(
    ({ min_heal, max_heal }) =>
      (min_heal === null) === (max_heal === null) &&
      (min_heal === null || max_heal === null || min_heal <= max_heal),
    { message: 'Soins : minimum et maximum ensemble, minimum ≤ maximum' },
  )
  .openapi('ItemFields');

export const NewItem = z
  .object({ id: CatalogId })
  .and(ItemFields)
  .openapi('NewItem');

export const KitFields = z
  .object({
    name: Name,
    tech: NonNegativeInt,
    type: ItemType,
    damage_bonus: Int.min(-10).max(10),
    integrity_bonus: Int.min(-100).max(100),
    reach_bonus: Int.min(-5).max(5),
    kit_effect: Effects,
    kit_prerequisite: StatPrerequisites,
    kit_prerequisite_title: TitlePrerequisites,
    kit_prerequisite_implant: ImplantPrerequisites,
    kit_prerequisite_race: RacePrerequisites,
  })
  .openapi('KitFields');

export const NewKit = z
  .object({ id: CatalogId })
  .and(KitFields)
  .openapi('NewKit');

export const RaceFields = z
  .object({
    strength: NonNegativeInt,
    agility: NonNegativeInt,
    robustness: NonNegativeInt,
    perception: NonNegativeInt,
    stealth: NonNegativeInt,
    computing: NonNegativeInt,
    medicine: NonNegativeInt,
    engineering: NonNegativeInt,
    health: NonNegativeInt,
    stamina: NonNegativeInt,
  })
  .openapi('RaceFields');

export const CatalogIdParams = z.object({
  id: CatalogId.openapi({ param: { name: 'id', in: 'path' } }),
});

export const RaceParams = z.object({
  type: RaceType.openapi({ param: { name: 'type', in: 'path' } }),
});

export const Deleted = z.object({ id: z.string() }).openapi('Deleted');

export type ItemFields = z.infer<typeof ItemFields>;
export type NewItem = z.infer<typeof NewItem>;
export type KitFields = z.infer<typeof KitFields>;
export type NewKit = z.infer<typeof NewKit>;
export type RaceFields = z.infer<typeof RaceFields>;
