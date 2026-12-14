import type { Item, Kit, Race } from '../catalog/catalog.schema.js';
import type {
  ItemFields,
  KitFields,
  NewItem,
  NewKit,
  RaceFields,
} from './catalog-admin.schema.js';

/**
 * The game catalogue as an admin edits it (/admin/catalogue). Writes run
 * under the admin's identity: row level security lets admins only.
 * A nested list sent replaces the stored one.
 */
export interface CatalogAdminRepo {
  /** Fails with 23505 when the id is taken. */
  readonly createItem: (item: NewItem) => Promise<Item>;
  /** null when no item has this id. */
  readonly updateItem: (id: string, fields: ItemFields) => Promise<Item | null>;
  /** false when no item has this id. */
  readonly deleteItem: (id: string) => Promise<boolean>;
  /** Fails with 23505 when the id is taken. */
  readonly createKit: (kit: NewKit) => Promise<Kit>;
  /** null when no kit has this id. */
  readonly updateKit: (id: string, fields: KitFields) => Promise<Kit | null>;
  /** false when no kit has this id. */
  readonly deleteKit: (id: string) => Promise<boolean>;
  /** null when the race has no row. */
  readonly updateRace: (
    type: Race['type'],
    fields: RaceFields,
  ) => Promise<Race | null>;
}
