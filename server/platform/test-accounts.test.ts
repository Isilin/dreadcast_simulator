import { describe, expect, it } from 'vite-plus/test';

import { makeTestApi } from '../testing/test-api.js';
import { testAccountsEnabled } from './test-accounts.js';

/** Token of the session cookie a response sets. */
const sessionToken = (response: Response) =>
  /dc_session=([^;]+)/.exec(response.headers.get('Set-Cookie') ?? '')?.[1];

describe('testAccountsEnabled', () => {
  it('holds on the Vercel previews only', () => {
    expect(testAccountsEnabled({ VERCEL_ENV: 'preview' })).toBe(true);
    expect(testAccountsEnabled({})).toBe(false);
    expect(testAccountsEnabled({ VERCEL_ENV: 'production' })).toBe(false);
    expect(testAccountsEnabled({ VERCEL_ENV: 'development' })).toBe(false);
    // Production (forge) sets its public origin.
    expect(
      testAccountsEnabled({
        VERCEL_ENV: 'preview',
        APP_ORIGIN: 'https://dc-simulator.isilinbn.fr',
      }),
    ).toBe(false);
  });
});

describe('without the test accounts (production)', () => {
  const request = makeTestApi({});

  it('has no route to list them or sign in as one', async () => {
    expect((await request('/api/auth/test-accounts')).status).toBe(404);
    expect(
      (
        await request('/api/auth/test-accounts/00001/session', {
          method: 'POST',
        })
      ).status,
    ).toBe(404);
  });
});

describe('with the test accounts (preview)', () => {
  const request = makeTestApi({ testAccounts: true });

  it('lists them, never cached', async () => {
    const response = await request('/api/auth/test-accounts');

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    const { accounts } = (await response.json()) as {
      accounts: Array<Record<string, string>>;
    };
    expect(accounts.map((account) => account.dreadcastId)).toEqual([
      '00001',
      '00002',
      '00003',
      '00004',
      '00005',
      '00006',
    ]);
    expect(accounts[0]).toEqual({
      dreadcastId: '00001',
      name: 'Admin test',
      role: 'admin',
      description: expect.any(String),
    });
  });

  it('signs in as one of them', async () => {
    const response = await request('/api/auth/test-accounts/00003/session', {
      method: 'POST',
    });

    expect(response.status).toBe(204);
    expect(response.headers.get('Set-Cookie')).toMatch(
      /dc_session=.+; Max-Age=2592000; Path=\/api; HttpOnly; Secure; SameSite=Lax/,
    );
    const me = await request('/api/auth/me', { token: sessionToken(response) });
    expect(await me.json()).toEqual({
      user: { dreadcast_id: '00003', name: 'Abonné 1 an', role: 'user' },
    });
  });

  it('refuses any other account', async () => {
    const response = await request('/api/auth/test-accounts/12345/session', {
      method: 'POST',
    });

    expect(response.status).toBe(404);
    expect(response.headers.get('Set-Cookie')).toBeNull();
  });

  it('signs a test session out without dc-auth', async () => {
    const signIn = await request('/api/auth/test-accounts/00001/session', {
      method: 'POST',
    });
    const token = sessionToken(signIn);

    const response = await request('/api/auth/logout', {
      method: 'POST',
      token,
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ endSessionUrl: '/' });
    expect(response.headers.get('Set-Cookie')).toMatch(/^dc_session=;/);
    expect((await request('/api/auth/me', { token })).status).toBe(401);
  });
});
