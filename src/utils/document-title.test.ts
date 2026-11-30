import { describe, expect, it } from 'vite-plus/test';

import { formatDocumentTitle } from './document-title';

describe('formatDocumentTitle', () => {
  it('names the page before the app', () => {
    expect(formatDocumentTitle('Communauté')).toBe(
      'Communauté · Dreadcast Simulator',
    );
  });

  it('falls back to the app name', () => {
    expect(formatDocumentTitle()).toBe('Dreadcast Simulator');
    expect(formatDocumentTitle('')).toBe('Dreadcast Simulator');
  });
});
