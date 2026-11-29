/* oxlint-disable no-console -- build log */
import { fileURLToPath } from 'node:url';
import pg from 'pg';

import { readDatabaseConfig } from '../platform/config.js';
import { setupPreviewDatabase, type PreviewAccount } from './preview.js';

/**
 * Build step of the Vercel preview deployments (vercel.json buildCommand).
 *
 * The Neon integration gives each Git branch its own database branch
 * ("Create database branch for deployment") and injects its URLs into the
 * deployment. This migrates that branch, seeds the catalogue, and creates the
 * preview account from PREVIEW_ACCOUNT_EMAIL / PREVIEW_ACCOUNT_PASSWORD (set
 * in Vercel, Preview environment).
 *
 * Skipped outside preview builds and without a Neon database: a production
 * build never touches a database.
 */

const log = (message: string) => console.log(`[preview-setup] ${message}`);

const dir = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const previewAccount = (): PreviewAccount | undefined => {
  const email = process.env.PREVIEW_ACCOUNT_EMAIL;
  const password = process.env.PREVIEW_ACCOUNT_PASSWORD;
  if (email && password) {
    return { email, password };
  }
  if (email || password) {
    log('PREVIEW_ACCOUNT_EMAIL and PREVIEW_ACCOUNT_PASSWORD go together');
  }
  return undefined;
};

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
        account: previewAccount(),
      },
    );
    log(
      report.applied.length > 0
        ? `migrations applied: ${report.applied.join(', ')}`
        : 'database up to date',
    );
    log(`seeds replayed: ${report.seeds.length}`);
    log(`preview account: ${report.account ?? 'none'}`);
  } finally {
    await client.end();
  }
}
