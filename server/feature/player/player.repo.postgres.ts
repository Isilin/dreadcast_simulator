import { eq, sql } from 'drizzle-orm';

import { toDbError, type Db } from '../../db/client.js';
import { single } from '../../db/rows.js';
import { player } from '../../db/schema.js';
import type { Role, User } from '../../platform/auth.js';
import type { PlayerRepo } from './player.repo.js';

const USER_COLUMNS = {
  dreadcastId: player.dreadcast_id,
  name: player.name,
  role: player.role,
};

const toUser = (row: {
  dreadcastId: string;
  name: string;
  role: string;
}): User => {
  const role: Role = row.role === 'admin' ? 'admin' : 'user';
  return { ...row, role };
};

/**
 * Runs as the server's own role, the owner of the table: row level security
 * does not apply (there is no caller before the session exists).
 */
export const makePlayerRepo = (db: Db): PlayerRepo => ({
  signedIn: async ({ dreadcastId, name }): Promise<User> => {
    try {
      return toUser(
        single(
          await db
            .insert(player)
            .values({
              dreadcast_id: dreadcastId,
              name,
              last_seen_at: sql`now()`,
            })
            .onConflictDoUpdate({
              target: player.dreadcast_id,
              set: { name, last_seen_at: sql`now()` },
            })
            .returning(USER_COLUMNS),
        ),
      );
    } catch (error) {
      throw toDbError(error);
    }
  },
  find: async (dreadcastId) => {
    try {
      const [row] = await db
        .select(USER_COLUMNS)
        .from(player)
        .where(eq(player.dreadcast_id, dreadcastId));
      return row ? toUser(row) : null;
    } catch (error) {
      throw toDbError(error);
    }
  },
});
