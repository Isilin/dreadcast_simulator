import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';

import { migrate } from './migrate.js';
import { MIGRATIONS_DIR } from './testing/test-db.js';

let client: PGlite;

beforeEach(async () => {
  client = await PGlite.create({ extensions: { pg_trgm } });
});

afterEach(() => client.close());

const connection = () => ({
  query: (text: string, params?: ReadonlyArray<unknown>) =>
    client.query<Record<string, unknown>>(text, params as Array<unknown>),
  exec: (text: string) => client.exec(text),
});

describe('migrations', () => {
  it('let a non-superuser owner that creates the roles switch to them (Neon)', async () => {
    // Neon: the database belongs to a CREATEROLE role that is not superuser,
    // and the migrations create anon / authenticated themselves.
    await client.exec(`
      CREATE ROLE app_owner LOGIN CREATEROLE NOSUPERUSER;
      ALTER DATABASE postgres OWNER TO app_owner;
      SET ROLE app_owner;
    `);

    await migrate(connection(), MIGRATIONS_DIR);

    const { rows } = await client.query<{ anon: boolean; auth: boolean }>(
      `SELECT pg_has_role('anon', 'SET') AS anon,
              pg_has_role('authenticated', 'SET') AS auth`,
    );
    expect(rows[0]).toEqual({ anon: true, auth: true });
    await client.exec(`
      BEGIN;
      SET LOCAL ROLE anon;
      SELECT count(*) FROM public.item;
      SET LOCAL ROLE authenticated;
      SELECT count(*) FROM public.build;
      ROLLBACK;
    `);
  }, 60_000);
});
