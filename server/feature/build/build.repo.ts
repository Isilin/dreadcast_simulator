import type { BuildRow } from './build.rules.js';
import type { Json } from '../../platform/json.js';

/** Queries on the builds of one user. */
export interface BuildQueries {
  /** Ordered by creation: the index is the slot. */
  readonly listOrdered: () => Promise<ReadonlyArray<BuildRow>>;
  readonly update: (
    id: string,
    snapshot: Json,
    savedAt: string,
  ) => Promise<BuildRow>;
  readonly insert: (snapshot: Json, savedAt: string) => Promise<BuildRow>;
  /** Ids actually deleted: empty when row level security refused it. */
  readonly remove: (id: string) => Promise<ReadonlyArray<string>>;
}

/** Builds of one user (row level security applies through their session). */
export interface BuildRepo extends BuildQueries {
  /**
   * Runs `work` in one transaction holding the lock on the user's builds:
   * the saves and deletions of a user run one after the other, so reading
   * the slots and writing a build never interleave with another request.
   */
  readonly locked: <A>(
    work: (builds: BuildQueries) => Promise<A>,
  ) => Promise<A>;
}
