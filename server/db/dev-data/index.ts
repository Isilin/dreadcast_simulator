import type { MigrationConnection } from '../migrate.js';
import { seedDemoData, type DemoReport } from './demo.js';
import { seedTestAccounts, TEST_ACCOUNTS } from './test-accounts.js';

export interface DevDataReport extends DemoReport {
  readonly testAccounts: number;
}

/**
 * Development data (previews, local API, development database): the test
 * accounts, then the demo authors who rate and like their publications.
 * Never in production.
 */
export const seedDevData = async (
  connection: MigrationConnection,
): Promise<DevDataReport> => {
  await seedTestAccounts(connection);
  const demo = await seedDemoData(connection);
  return { ...demo, testAccounts: TEST_ACCOUNTS.length };
};
