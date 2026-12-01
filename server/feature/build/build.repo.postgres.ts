import { and, asc, eq, sql } from 'drizzle-orm';

import { withUser, type Db, type Tx } from '../../db/client.js';
import { single } from '../../db/rows.js';
import { build } from '../../db/schema.js';
import type { User } from '../../platform/auth.js';
import type { BuildQueries, BuildRepo } from './build.repo.js';

const BUILD_COLUMNS = {
  id: build.id,
  snapshot: build.snapshot,
  saved_at: build.saved_at,
};

const queries = (tx: Tx, user: User): BuildQueries => {
  const mine = eq(build.user_id, user.dreadcastId);
  return {
    listOrdered: async () =>
      tx
        .select(BUILD_COLUMNS)
        .from(build)
        .where(mine)
        .orderBy(asc(build.created_at), asc(build.id)),
    update: async (id, snapshot, savedAt) =>
      single(
        await tx
          .update(build)
          .set({ snapshot, saved_at: savedAt })
          .where(and(eq(build.id, id), mine))
          .returning(BUILD_COLUMNS),
      ),
    insert: async (snapshot, savedAt) =>
      single(
        await tx
          .insert(build)
          .values({ user_id: user.dreadcastId, snapshot, saved_at: savedAt })
          .returning(BUILD_COLUMNS),
      ),
    remove: async (id) => {
      const rows = await tx
        .delete(build)
        .where(and(eq(build.id, id), mine))
        .returning({ id: build.id });
      return rows.map((row) => row.id);
    },
  };
};

/** Lock on the builds of one user, released at the end of the transaction. */
const lockBuildsOf = (tx: Tx, user: User) =>
  tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`build:${user.dreadcastId}`}, 0))`,
  );

export const makeBuildRepo =
  (db: Db) =>
  (user: User): BuildRepo => {
    const run = <A>(work: (builds: BuildQueries) => Promise<A>) =>
      withUser(db, user, (tx) => work(queries(tx, user)));
    const locked = <A>(work: (builds: BuildQueries) => Promise<A>) =>
      withUser(db, user, async (tx) => {
        await lockBuildsOf(tx, user);
        return work(queries(tx, user));
      });

    return {
      listOrdered: () => run((builds) => builds.listOrdered()),
      update: (id, snapshot, savedAt) =>
        run((builds) => builds.update(id, snapshot, savedAt)),
      // A new build takes the next slot: same lock as the saves by slot.
      insert: (snapshot, savedAt) =>
        locked((builds) => builds.insert(snapshot, savedAt)),
      remove: (id) => run((builds) => builds.remove(id)),
      locked,
    };
  };
