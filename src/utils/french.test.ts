import { describe, expect, it } from 'vite-plus/test';

import { countOf, ofName } from './french';

describe('countOf', () => {
  it('agrees the noun with the count', () => {
    expect(countOf(1, 'élément')).toBe('1 élément');
    expect(countOf(0, 'élément')).toBe('0 élément');
    expect(countOf(3, 'autre')).toBe('3 autres');
  });
});

describe('ofName', () => {
  it('elides "de" before a vowel or an h', () => {
    expect(ofName('Urgentiste')).toBe('d’Urgentiste');
    expect(ofName('Économe')).toBe('d’Économe');
    expect(ofName('Bandana')).toBe('de Bandana');
  });
});
