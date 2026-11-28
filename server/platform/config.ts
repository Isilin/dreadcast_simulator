type Env = Readonly<Record<string, string | undefined>>;

const required = (env: Env, name: string): string => {
  const value = env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}`);
  }
  return value;
};

export interface DatabaseConfig {
  readonly url: string;
  /** Connections of the pool (DATABASE_POOL_MAX, 10 by default). */
  readonly poolMax: number;
}

/**
 * A postgres:// URL, checked at startup: any other URL (an HTTP API URL for
 * instance) would leave connections hanging. Errors never show the password.
 */
const parsePostgresUrl = (name: string, value: string): URL => {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} is not a valid URL`);
  }
  if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') {
    throw new Error(
      `${name} must be a postgres:// URL, got ${url.protocol}//${url.host}`,
    );
  }
  return url;
};

/**
 * `sslmode=require` as libpq means it (encrypted, certificate not checked):
 * node-postgres would check the certificate otherwise, and fail on servers
 * signed by a private CA.
 */
const withLibpqSslModes = (url: URL): string => {
  if (
    url.searchParams.get('sslmode') === 'require' &&
    !url.searchParams.has('uselibpqcompat')
  ) {
    url.searchParams.set('uselibpqcompat', 'true');
  }
  return url.toString();
};

/**
 * Postgres connection: DATABASE_URL (forge-pg in production, set in Coolify;
 * Neon on Vercel, set by its integration).
 */
export const readDatabaseConfig = (env: Env = process.env): DatabaseConfig => {
  const poolMax = Number(env.DATABASE_POOL_MAX ?? 10);
  if (!Number.isInteger(poolMax) || poolMax < 1) {
    throw new Error('DATABASE_POOL_MAX must be a positive integer');
  }
  const url = parsePostgresUrl('DATABASE_URL', required(env, 'DATABASE_URL'));
  return { url: withLibpqSslModes(url), poolMax };
};
