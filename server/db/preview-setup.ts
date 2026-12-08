/* oxlint-disable no-console -- build log */
import { rebuildNeonDatabase } from './rebuild-neon.js';

/**
 * Build step of the Vercel preview deployments (vercel.json buildCommand).
 *
 * The Neon integration gives each Git branch its own database branch
 * ("Create database branch for deployment") and injects its URLs into the
 * deployment. Every build wipes that branch and builds it again: schema,
 * catalogue, test accounts and demo data (preview.ts). Players sign in
 * through dc-auth's development client (DC_AUTH_* variables of the Preview
 * environment), or as a test account.
 *
 * Skipped outside preview builds and without a Neon database: a production
 * build never touches a database, and the reset refuses any host but Neon.
 */

const log = (message: string) => console.log(`[preview-setup] ${message}`);

const neonUrl = process.env.DATABASE_URL_UNPOOLED;

if (process.env.VERCEL_ENV !== 'preview') {
  log('skipped: not a preview build');
} else if (!neonUrl) {
  log('skipped: no Neon database (DATABASE_URL_UNPOOLED is not set)');
} else {
  await rebuildNeonDatabase(neonUrl, log);
}
