import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { migrate, type MigrationConnection } from './migrate.js';
import { seedTestAccounts, TEST_ACCOUNTS } from './test-accounts.js';

/** Admin of the simulator (Pelagia), as in production. */
export const PREVIEW_ADMIN = { dreadcastId: '76113', name: 'Pelagia' };

export interface PreviewSetupReport {
  readonly applied: ReadonlyArray<string>;
  readonly seeds: ReadonlyArray<string>;
  /** Test accounts put back (test-accounts.ts). */
  readonly testAccounts: number;
}

/**
 * Database of a preview deployment: migrated and seeded with the catalogue.
 * Players sign in through dc-auth (its development client): each one is
 * created at their first sign-in, except the admin of the simulator, made
 * admin here so the admin pages can be checked on every preview. The test
 * accounts (one per profile, signed in from the account switcher) are put
 * back afresh on every build.
 *
 * The seeds run on every build: they are replayable (ON CONFLICT), so a new
 * database branch gets the whole catalogue and an interrupted run completes
 * on the next build. Each file runs on its own, since some manage their own
 * transaction.
 */
export const setupPreviewDatabase = async (
  connection: MigrationConnection,
  { migrationsDir, seedsDir }: { migrationsDir: string; seedsDir: string },
): Promise<PreviewSetupReport> => {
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

  await seedTestAccounts(connection);

  return { applied, seeds, testAccounts: TEST_ACCOUNTS.length };
};
