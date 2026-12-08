import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';

import { makeTestDb, type TestDb } from '../testing/test-db.js';
import { SPECIALIZATIONS } from './fixtures.js';
import { seedDevData, type DevDataReport } from './index.js';

let testDb: TestDb;
let report: DevDataReport;

const rows = async (text: string) =>
  (await testDb.admin.query<Record<string, unknown>>(text)).rows;

beforeAll(async () => {
  testDb = await makeTestDb();
  report = await seedDevData({
    query: (text, params) =>
      testDb.admin.query<Record<string, unknown>>(
        text,
        params as Array<unknown>,
      ),
    exec: (text) => testDb.admin.exec(text),
  });
}, 60_000);

afterAll(() => testDb.close());

describe('seedDevData', () => {
  it('reports what it made', async () => {
    expect(report.testAccounts).toBe(6);
    expect(report.players).toBe(16);
    expect(report.publications).toBeGreaterThanOrEqual(19);
    expect(report.reviews).toBeGreaterThanOrEqual(30);
    expect(report.favorites).toBeGreaterThanOrEqual(10);
  });

  it('publishes every specialization', async () => {
    const published = await rows(
      'SELECT DISTINCT specialization FROM public.community_build',
    );
    expect(new Set(published.map((row) => row.specialization))).toEqual(
      new Set(SPECIALIZATIONS),
    );
  });

  it('keeps the ratings in step with the reviews', async () => {
    expect(
      await rows(
        `SELECT cb.id FROM public.community_build cb
          WHERE cb.rating_count <> (SELECT count(*) FROM public.community_review r WHERE r.publication_id = cb.id)
             OR cb.rating_sum <> (SELECT coalesce(sum(stars), 0) FROM public.community_review r WHERE r.publication_id = cb.id)`,
      ),
    ).toEqual([]);
    // Different averages: the sorts by rating have something to sort.
    const [averages] = await rows(
      'SELECT count(DISTINCT rating_avg)::int AS n FROM public.community_build WHERE rating_count > 0',
    );
    expect(Number(averages?.n)).toBeGreaterThan(3);
  });

  it('never has an author review their own build', async () => {
    expect(
      await rows(
        `SELECT r.id FROM public.community_review r
           JOIN public.community_build cb ON cb.id = r.publication_id
          WHERE r.reviewer_id = cb.author_id`,
      ),
    ).toEqual([]);
  });

  it('spreads the publications over several weeks', async () => {
    const [spread] = await rows(
      `SELECT count(*) FILTER (WHERE published_at > now() - interval '7 days')::int AS week,
              count(*) FILTER (WHERE published_at < now() - interval '28 days')::int AS older
         FROM public.community_build`,
    );
    expect(Number(spread?.week)).toBeGreaterThan(0);
    expect(Number(spread?.older)).toBeGreaterThan(0);
  });

  it('has a history of subscriptions: past, current and to come', async () => {
    const [history] = await rows(
      `SELECT count(*) FILTER (WHERE ends_at < now())::int AS past,
              count(*) FILTER (WHERE starts_at <= now() AND ends_at > now())::int AS current,
              count(*) FILTER (WHERE starts_at > now())::int AS coming
         FROM public.subscription`,
    );
    expect(Number(history?.past)).toBeGreaterThan(2);
    expect(Number(history?.current)).toBeGreaterThan(10);
    expect(Number(history?.coming)).toBe(1);
    expect(
      await rows(
        "SELECT id FROM public.subscription WHERE plan_name = '__seed_publishing__' OR granted_by IS DISTINCT FROM '00001'",
      ),
    ).toEqual([]);
  });

  it('gives the demo builds kits and drugs from the catalogue', async () => {
    const [mix] = await rows(
      `SELECT count(*) FILTER (WHERE snapshot->>'drug' IS NOT NULL)::int AS drugs,
              count(*) FILTER (WHERE jsonb_path_exists(snapshot, '$.kits.*[*]'))::int AS kits
         FROM public.build WHERE user_id >= '00010' AND user_id <= '00025'`,
    );
    expect(Number(mix?.drugs)).toBeGreaterThan(0);
    expect(Number(mix?.kits)).toBeGreaterThan(0);
    expect(
      await rows(
        `SELECT b.id FROM public.build b
          WHERE snapshot->>'drug' IS NOT NULL
            AND NOT EXISTS (SELECT 1 FROM public.drug d WHERE d.id = snapshot->>'drug')`,
      ),
    ).toEqual([]);
  });
});
