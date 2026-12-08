import { describe, expect, it } from 'vite-plus/test';

import { assertDisposableDatabase, resetDatabase } from './reset.js';

const NEON =
  'postgresql://app:secret@ep-quiet-sky-a1b2c3.eu-central-1.aws.neon.tech/neondb?sslmode=require';

describe('assertDisposableDatabase', () => {
  it('accepts Neon databases (previews, development)', () => {
    expect(() => assertDisposableDatabase(NEON)).not.toThrow();
    expect(() =>
      assertDisposableDatabase(
        'postgres://app:secret@ep-x-pooler.eu-central-1.aws.neon.tech/neondb',
      ),
    ).not.toThrow();
  });

  it('refuses production and anything else', () => {
    for (const url of [
      'postgres://dc_app:secret@d4jjmp4le1wnqrxbcmwazvbr:5432/dc_simulateur',
      'postgres://postgres:secret@localhost:5432/postgres',
      'postgres://app:secret@neon.tech.example.com/db',
      'postgres://app:secret@evilneon.tech.attacker.io/db',
      'not a url',
      '',
    ]) {
      expect(() => assertDisposableDatabase(url)).toThrow(/Refusing to reset/);
    }
  });

  it('never shows the password', () => {
    expect(() =>
      assertDisposableDatabase('postgres://dc_app:hunter2@forge:5432/db'),
    ).toThrow(
      expect.objectContaining({
        message: expect.not.stringContaining('hunter2'),
      }),
    );
  });
});

describe('resetDatabase', () => {
  it('touches nothing on a database it refuses', async () => {
    const calls: Array<string> = [];
    const connection = {
      query: async (text: string) => {
        calls.push(text);
        return { rows: [] };
      },
      exec: async (text: string) => {
        calls.push(text);
      },
    };

    await expect(
      resetDatabase(connection, 'postgres://dc_app:secret@forge:5432/db'),
    ).rejects.toThrow(/Refusing to reset/);
    expect(calls).toEqual([]);
  });
});
