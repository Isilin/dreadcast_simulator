import { describe, expect, it } from 'vite-plus/test';

import { sanitizeRedirect } from './redirect';

describe('sanitizeRedirect', () => {
  it('keeps a path of the site, with its search', () => {
    expect(sanitizeRedirect('/communaute/abc')).toBe('/communaute/abc');
    expect(sanitizeRedirect('/communaute?spec=tank')).toBe(
      '/communaute?spec=tank',
    );
  });

  it('refuses other origins, the sign-in page and anything else', () => {
    expect(sanitizeRedirect('//evil.example')).toBeUndefined();
    expect(sanitizeRedirect('https://evil.example')).toBeUndefined();
    expect(sanitizeRedirect('/connection')).toBeUndefined();
    expect(sanitizeRedirect(42)).toBeUndefined();
    expect(sanitizeRedirect(undefined)).toBeUndefined();
  });
});
