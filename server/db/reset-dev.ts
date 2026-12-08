/* oxlint-disable no-console -- command output */
import { rebuildNeonDatabase } from './rebuild-neon.js';

/**
 * `pnpm db:reset --yes`: wipes the development database of `.env.local`
 * (the main Neon branch) and builds it again as a preview build does:
 * schema, catalogue, test accounts and demo data. Neon only: any other host
 * is refused (reset.ts).
 */

const log = (message: string) => console.log(`[db:reset] ${message}`);

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

if (!process.argv.includes('--yes')) {
  log('wipes the development database and builds it again: run it with --yes');
  process.exitCode = 1;
} else if (!url) {
  log('no database: DATABASE_URL_UNPOOLED or DATABASE_URL (.env.local)');
  process.exitCode = 1;
} else {
  await rebuildNeonDatabase(url, log);
}
