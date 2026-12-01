import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';

import { isDbError } from '../platform/db-error.js';
import { withAnon, withUser } from './client.js';
import { build, game_version } from './schema.js';
import { createPlayer, makeTestDb, type TestDb } from './testing/test-db.js';

let testDb: TestDb;
let alice: string;
let bob: string;

beforeAll(async () => {
  testDb = await makeTestDb();
  alice = await createPlayer(testDb, '10001');
  bob = await createPlayer(testDb, '10002');
}, 60_000);

afterAll(() => testDb.close());

const as = (dreadcastId: string) => ({ dreadcastId, role: 'user' as const });

describe('withAnon / withUser', () => {
  it('runs as the anon role without user', async () => {
    const row = await withAnon(testDb.db, async (tx) => {
      const result = await tx.execute<{ role: string; uid: string | null }>(
        sql`select current_user as role, nullif(current_setting('app.user_id', true), '') as uid`,
      );
      return result.rows[0];
    });
    expect(row).toEqual({ role: 'anon', uid: null });
  });

  it('runs as the authenticated role with private.user_id()', async () => {
    const row = await withUser(testDb.db, as(alice), async (tx) => {
      const result = await tx.execute<{
        role: string;
        uid: string;
        admin: boolean;
      }>(
        sql`select current_user as role, private.user_id() as uid, private.is_admin() as admin`,
      );
      return result.rows[0];
    });
    expect(row).toEqual({ role: 'authenticated', uid: alice, admin: false });
  });

  it('tells admins apart (private.is_admin())', async () => {
    const admin = await withUser(
      testDb.db,
      { dreadcastId: alice, role: 'admin' },
      async (tx) => {
        const result = await tx.execute<{ admin: boolean }>(
          sql`select private.is_admin() as admin`,
        );
        return result.rows[0]?.admin;
      },
    );
    expect(admin).toBe(true);
  });

  it('applies row level security: a user only sees their builds', async () => {
    await withUser(testDb.db, as(alice), (tx) =>
      tx.insert(build).values({ user_id: alice, snapshot: { v: 1 } }),
    );

    const mine = await withUser(testDb.db, as(alice), (tx) =>
      tx.select({ id: build.id }).from(build).where(eq(build.user_id, alice)),
    );
    const others = await withUser(testDb.db, as(bob), (tx) =>
      tx.select({ id: build.id }).from(build).where(eq(build.user_id, alice)),
    );

    expect(mine).toHaveLength(1);
    expect(others).toHaveLength(0);
  });

  it('refuses to write a row for someone else', async () => {
    const error = await withUser(testDb.db, as(bob), (tx) =>
      tx.insert(build).values({ user_id: alice, snapshot: {} }),
    ).catch((cause: unknown) => cause);

    expect(isDbError(error) && error.code).toBe('42501');
  });

  it('reads timestamps in their JSON form', async () => {
    const [row] = await withAnon(testDb.db, (tx) =>
      tx.select({ created_at: game_version.created_at }).from(game_version),
    );
    expect(row?.created_at).toMatch(
      /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?\+00:00$/,
    );
  });

  it('does not leak the caller into the next transaction', async () => {
    await withUser(testDb.db, as(alice), async () => undefined);
    const uid = await withAnon(testDb.db, async (tx) => {
      const result = await tx.execute<{ uid: string | null }>(
        sql`select nullif(current_setting('app.user_id', true), '') as uid`,
      );
      return result.rows[0]?.uid;
    });
    expect(uid).toBeNull();
  });
});
