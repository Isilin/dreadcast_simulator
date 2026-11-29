import { describe, expect, it } from 'vite-plus/test';

import { readDatabaseConfig } from './config.js';

describe('readDatabaseConfig', () => {
  it('reads DATABASE_URL only, never the old Supabase integration URL', () => {
    expect(
      readDatabaseConfig({
        DATABASE_URL: 'postgres://app@db:5432/app',
        SIMULATOR_POSTGRES_URL: 'postgres://other@pooler:6543/postgres',
      }).url,
    ).toBe('postgres://app@db:5432/app');
    expect(() =>
      readDatabaseConfig({
        SIMULATOR_POSTGRES_URL: 'postgres://other@pooler:6543/postgres',
      }),
    ).toThrow('Missing environment variable DATABASE_URL');
  });

  it('gives sslmode=require its libpq meaning', () => {
    expect(
      readDatabaseConfig({
        DATABASE_URL:
          'postgres://u:p@pooler:6543/postgres?sslmode=require&channel_binding=require',
      }).url,
    ).toBe(
      'postgres://u:p@pooler:6543/postgres?sslmode=require&channel_binding=require&uselibpqcompat=true',
    );
    expect(
      readDatabaseConfig({
        DATABASE_URL: 'postgres://u@h/db?sslmode=verify-full',
      }).url,
    ).toBe('postgres://u@h/db?sslmode=verify-full');
  });

  it('refuses a URL that is not postgres://, without showing it', () => {
    expect(() =>
      readDatabaseConfig({ DATABASE_URL: 'https://db.example.com' }),
    ).toThrow(
      'DATABASE_URL must be a postgres:// URL, got https://db.example.com',
    );
    expect(() =>
      readDatabaseConfig({ DATABASE_URL: 'secret-password-not-a-url' }),
    ).toThrow(/^DATABASE_URL is not a valid URL$/);
    expect(
      readDatabaseConfig({ DATABASE_URL: 'postgresql://u@h:5432/db' }).url,
    ).toBe('postgresql://u@h:5432/db');
  });

  it('fails without database URL or with a bad pool size', () => {
    expect(() => readDatabaseConfig({})).toThrow(
      'Missing environment variable DATABASE_URL',
    );
    expect(() =>
      readDatabaseConfig({
        DATABASE_URL: 'postgres://h/db',
        DATABASE_POOL_MAX: '0',
      }),
    ).toThrow('DATABASE_POOL_MAX');
  });
});
