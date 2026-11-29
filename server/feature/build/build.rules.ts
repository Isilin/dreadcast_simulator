import type { Build } from './build.schema.js';

export interface BuildRow {
  id: string;
  snapshot: unknown;
  saved_at: string;
}

/**
 * Builds a free account can create; subscribers have no limit. Same value
 * as AUTHENTICATED_FREE_SLOTS on the front.
 */
export const FREE_BUILD_LIMIT = 5;

/** Older rows stored the snapshot as a JSON string. */
export const parseSnapshot = (snapshot: unknown): unknown =>
  typeof snapshot === 'string' ? JSON.parse(snapshot) : snapshot;

export const toBuildDto = (row: BuildRow, slot: number): Build => ({
  slot,
  snapshot: parseSnapshot(row.snapshot),
  saved_at: row.saved_at,
});

/**
 * Build occupying a 1-based slot. Slots follow the creation order, so the
 * next slots move up when a build is deleted.
 */
export const findBySlot = <Row>(
  orderedBuilds: ReadonlyArray<Row>,
  slot: number,
): Row | undefined => orderedBuilds[slot - 1];

export type SlotTarget<Row> =
  | { readonly kind: 'update'; readonly row: Row }
  | { readonly kind: 'insert' }
  /** Past the next free slot: slots have no gaps. */
  | { readonly kind: 'gap' };

/** What saving a build in `slot` does: update its build or append one. */
export const resolveSlotTarget = <Row>(
  orderedBuilds: ReadonlyArray<Row>,
  slot: number,
): SlotTarget<Row> => {
  const row = findBySlot(orderedBuilds, slot);
  if (row) {
    return { kind: 'update', row };
  }
  return slot === orderedBuilds.length + 1
    ? { kind: 'insert' }
    : { kind: 'gap' };
};
