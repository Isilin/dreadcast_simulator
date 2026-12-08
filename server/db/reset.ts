import type { MigrationConnection } from './migrate.js';

/**
 * Hosts of the databases a reset may wipe: Neon only (a branch per preview,
 * the development branch of `.env.local`). Production (forge-pg) is never
 * one of them, whatever the caller.
 */
const DISPOSABLE_HOST = /\.neon\.tech$/;

/** Throws unless `url` is a Neon database (see DISPOSABLE_HOST). */
export const assertDisposableDatabase = (url: string): void => {
  let host = '';
  try {
    host = new URL(url).hostname;
  } catch {
    // Reported below, without the URL (it holds the password).
  }
  if (!DISPOSABLE_HOST.test(host)) {
    throw new Error(
      `Refusing to reset ${host || 'this database'}: only Neon databases (preview, development) are reset.`,
    );
  }
};

/** Schemas of the app: everything the migrations create. */
const APP_SCHEMAS = ['public', 'private', 'extensions', 'drizzle', 'auth'];

/**
 * Wipes the app's schemas: the migrations then rebuild the database from
 * scratch. The cluster-wide roles (anon, authenticated) stay, the baseline
 * reuses them. The session's temporary objects go too: migration 0007
 * creates some, and would meet them again on the same connection. Only on a disposable database (assertDisposableDatabase);
 * `url` is the one `connection` reaches.
 */
export const resetDatabase = async (
  connection: MigrationConnection,
  url: string,
): Promise<void> => {
  assertDisposableDatabase(url);
  await wipeSchemas(connection);
};

/**
 * The reset itself, without the host check: for the in-memory databases of
 * the tests. Never call it on a URL of unknown origin.
 */
export const wipeSchemas = async (
  connection: MigrationConnection,
): Promise<void> => {
  await connection.exec(`
    BEGIN;
    ${APP_SCHEMAS.map((schema) => `DROP SCHEMA IF EXISTS ${schema} CASCADE;`).join('\n')}
    CREATE SCHEMA public;
    COMMIT;
    DISCARD TEMP;
  `);
};
