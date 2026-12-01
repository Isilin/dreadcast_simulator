import { sql } from 'drizzle-orm';
import type { NodePgQueryResultHKT } from 'drizzle-orm/node-postgres';
import type { PgDatabase } from 'drizzle-orm/pg-core';

import { DbError } from '../platform/db-error.js';
import * as relations from './relations.js';
import * as tables from './schema.js';

export const dbSchema = { ...tables, ...relations };
export type DbSchema = typeof dbSchema;

/**
 * A Drizzle database: node-postgres in production, PGlite in tests (raw
 * results have the same `rows`).
 */
export type Db = PgDatabase<NodePgQueryResultHKT, DbSchema>;

/** Transaction of withAnon / withUser: queries run under its role. */
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

/** The caller of a transaction, read by the policies. */
export interface Caller {
  /** Dreadcast id of the player: private.user_id(). */
  readonly dreadcastId: string;
  /** 'admin' unlocks private.is_admin(). */
  readonly role: 'admin' | 'user';
}

/**
 * The transaction runs as the anon or authenticated role with the caller in
 * `app.user_id` / `app.role` (private.user_id(), private.is_admin()), so row
 * level security applies. The session time zone is UTC: timestamps keep
 * their JSON form (columns.ts).
 */
const actAs = (role: 'anon' | 'authenticated', caller: Caller | null) => sql`
  select
    set_config('role', ${role}, true),
    set_config('app.user_id', ${caller?.dreadcastId ?? ''}, true),
    set_config('app.role', ${caller?.role ?? ''}, true),
    set_config('TimeZone', 'UTC', true)
`;

interface PgErrorLike {
  readonly code?: unknown;
  readonly message: string;
}

const isPgErrorLike = (value: unknown): value is PgErrorLike =>
  value instanceof Error;

/**
 * Database failures as DbError, with the Postgres error code (23505...):
 * Drizzle wraps them, the driver error is the cause.
 */
export const toDbError = (error: unknown): DbError => {
  if (error instanceof DbError) {
    return error;
  }
  const cause =
    error instanceof Error && isPgErrorLike(error.cause) ? error.cause : error;
  if (isPgErrorLike(cause)) {
    return new DbError({
      code: typeof cause.code === 'string' ? cause.code : undefined,
      message: cause.message,
    });
  }
  return new DbError({ message: 'Unknown database error' });
};

const runAs = async <A>(
  db: Db,
  role: 'anon' | 'authenticated',
  caller: Caller | null,
  work: (tx: Tx) => Promise<A>,
): Promise<A> => {
  try {
    return await db.transaction(async (tx) => {
      await tx.execute(actAs(role, caller));
      return work(tx);
    });
  } catch (error) {
    throw toDbError(error);
  }
};

/** Runs `work` as a visitor (role anon). */
export const withAnon = <A>(db: Db, work: (tx: Tx) => Promise<A>) =>
  runAs(db, 'anon', null, work);

/** Runs `work` as the signed-in player (role authenticated). */
export const withUser = <A>(
  db: Db,
  caller: Caller,
  work: (tx: Tx) => Promise<A>,
) => runAs(db, 'authenticated', caller, work);
