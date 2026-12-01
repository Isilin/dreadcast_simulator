import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { migrate, type MigrationConnection } from './migrate.js';

export interface PreviewSetupReport {
  readonly applied: ReadonlyArray<string>;
  readonly seeds: ReadonlyArray<string>;
}

/**
 * Database of a preview deployment: migrated and seeded with the catalogue.
 * Players sign in through dc-auth (its development client): each one is
 * created at their first sign-in.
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

  return { applied, seeds };
};
