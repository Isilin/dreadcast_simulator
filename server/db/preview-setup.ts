/* oxlint-disable no-console -- build log */
import { fileURLToPath } from 'node:url';
import pg from 'pg';

import { readDatabaseConfig } from '../platform/config.js';
import { setupPreviewDatabase } from './preview.js';

/**
 * Build step of the Vercel preview deployments (vercel.json buildCommand).
 *
 * The Neon integration gives each Git branch its own database branch
 * ("Create database branch for deployment") and injects its URLs into the
 * deployment. This migrates that branch and seeds the catalogue. Players
 * sign in through dc-auth's development client (DC_AUTH_* variables of the
 * Preview environment).
 *
 * Skipped outside preview builds and without a Neon database: a production
 * build never touches a database.
 */

const log = (message: string) => console.log(`[preview-setup] ${message}`);

const dir = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const neonUrl = process.env.DATABASE_URL_UNPOOLED;

if (process.env.VERCEL_ENV !== 'preview') {
  log('skipped: not a preview build');
} else if (!neonUrl) {
  log('skipped: no Neon database (DATABASE_URL_UNPOOLED is not set)');
} else {
  const { url } = readDatabaseConfig({ DATABASE_URL: neonUrl });
  const client = new pg.Client({
    connectionString: url,
    connectionTimeoutMillis: 10_000,
  });
  await client.connect();
  try {
    const report = await setupPreviewDatabase(
      {
        query: (text, params) => client.query(text, params as Array<unknown>),
        exec: (text) => client.query(text),
      },
      {
        migrationsDir: dir('./migrations'),
        seedsDir: dir('./seeds'),
      },
    );
    log(
      report.applied.length > 0
        ? `migrations applied: ${report.applied.join(', ')}`
        : 'database up to date',
    );
    log(`seeds replayed: ${report.seeds.length}`);
    log(`test accounts: ${report.testAccounts}`);
  } finally {
    await client.end();
  }
}
