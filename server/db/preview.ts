import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { seedDevData, type DevDataReport } from './dev-data/index.js';
import { migrate, type MigrationConnection } from './migrate.js';

/** Admin of the simulator (Pelagia), as in production. */
export const PREVIEW_ADMIN = { dreadcastId: '76113', name: 'Pelagia' };

export interface PreviewSetupReport {
  readonly reset: boolean;
  readonly applied: ReadonlyArray<string>;
  readonly seeds: ReadonlyArray<string>;
  readonly devData: DevDataReport;
}

/** Same key as migrate.ts: one setup or migration at a time. */
const LOCK_KEY = 4_727_201;

/**
 * Database of a preview deployment (or of development), rebuilt from
 * scratch: `reset` wipes it (reset.ts, Neon only), the migrations recreate
 * the schema, the seeds the catalogue as they define it, then come the
 * admin of the simulator (Pelagia, so the admin pages can be checked), the
 * test accounts and the demo data (dev-data/). Whatever was made by hand on
 * the previous deployment is gone; a real player is created again at their
 * next sign-in through dc-auth.
 *
 * Without `reset` (a database known to be empty), the same steps run on
 * the database as it is. Each seed file runs on its own, since some manage
 * their own transaction.
 */
export const setupPreviewDatabase = async (
  connection: MigrationConnection,
  {
    migrationsDir,
    seedsDir,
    reset,
  }: {
    migrationsDir: string;
    seedsDir: string;
    reset?: (connection: MigrationConnection) => Promise<void>;
  },
): Promise<PreviewSetupReport> => {
  // Two builds of one branch must not rebuild the same database at once.
  await connection.query('SELECT pg_advisory_lock($1)', [LOCK_KEY]);
  try {
    if (reset) {
      await reset(connection);
    }

    const applied = await migrate(connection, migrationsDir);

    const seeds = (await readdir(seedsDir))
      .filter((file) => file.endsWith('.sql'))
      .sort();
    for (const file of seeds) {
      await connection.exec(await readFile(join(seedsDir, file), 'utf8'));
    }

    // Production gets its admin from migration 0007; a preview database
    // starts without players.
    await connection.query(
      `INSERT INTO public.player (dreadcast_id, name, role)
       VALUES ($1, $2, 'admin')
       ON CONFLICT (dreadcast_id) DO UPDATE SET role = 'admin'`,
      [PREVIEW_ADMIN.dreadcastId, PREVIEW_ADMIN.name],
    );

    const devData = await seedDevData(connection);

    return { reset: Boolean(reset), applied, seeds, devData };
  } finally {
    await connection.query('SELECT pg_advisory_unlock($1)', [LOCK_KEY]);
  }
};
