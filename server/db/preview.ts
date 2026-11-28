import bcrypt from 'bcryptjs';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { migrate, type MigrationConnection } from './migrate.js';

/** Account to sign in with on preview deployments. */
export interface PreviewAccount {
  readonly email: string;
  readonly password: string;
}

export interface PreviewSetupReport {
  readonly applied: ReadonlyArray<string>;
  readonly seeds: ReadonlyArray<string>;
  readonly account: string | null;
}

const APP_METADATA = JSON.stringify({
  provider: 'email',
  providers: ['email'],
});

/**
 * Database of a preview deployment: migrated, seeded with the catalogue, and
 * given the preview account when one is configured.
 *
 * The seeds run on every build: they are replayable (ON CONFLICT), so a new
 * database branch gets the whole catalogue and an interrupted run completes
 * on the next build. Each file runs on its own, since some manage their own
 * transaction.
 */
export const setupPreviewDatabase = async (
  connection: MigrationConnection,
  {
    migrationsDir,
    seedsDir,
    account,
  }: {
    migrationsDir: string;
    seedsDir: string;
    account?: PreviewAccount;
  },
): Promise<PreviewSetupReport> => {
  const applied = await migrate(connection, migrationsDir);

  const seeds = (await readdir(seedsDir))
    .filter((file) => file.endsWith('.sql'))
    .sort();
  for (const file of seeds) {
    await connection.exec(await readFile(join(seedsDir, file), 'utf8'));
  }

  if (account) {
    await connection.query(
      `INSERT INTO auth.users (email, encrypted_password, raw_app_meta_data)
       VALUES (lower($1), $2, $3::jsonb)
       ON CONFLICT (email) DO UPDATE
         SET encrypted_password = EXCLUDED.encrypted_password,
             updated_at = now()`,
      [account.email, await bcrypt.hash(account.password, 10), APP_METADATA],
    );
  }

  return {
    applied,
    seeds,
    account: account ? account.email.toLowerCase() : null,
  };
};
