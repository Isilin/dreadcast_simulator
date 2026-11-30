import { describe, expect, it } from 'vite-plus/test';

import {
  firstEnabledIndex,
  isRovingKey,
  nextRovingIndex,
} from './catalogue-roving.rules';

const all = () => true;

describe('nextRovingIndex', () => {
  it('moves one card sideways and one row up or down', () => {
    expect(nextRovingIndex('ArrowRight', 0, 6, 2, all)).toBe(1);
    expect(nextRovingIndex('ArrowLeft', 1, 6, 2, all)).toBe(0);
    expect(nextRovingIndex('ArrowDown', 1, 6, 2, all)).toBe(3);
    expect(nextRovingIndex('ArrowUp', 3, 6, 2, all)).toBe(1);
  });

  it('stays at the edges', () => {
    expect(nextRovingIndex('ArrowLeft', 0, 6, 2, all)).toBeNull();
    expect(nextRovingIndex('ArrowDown', 5, 6, 2, all)).toBeNull();
  });

  it('jumps to the first and the last card', () => {
    expect(nextRovingIndex('Home', 4, 6, 2, all)).toBe(0);
    expect(nextRovingIndex('End', 1, 6, 2, all)).toBe(5);
    expect(nextRovingIndex('Home', 0, 6, 2, all)).toBeNull();
  });

  it('passes over disabled cards', () => {
    const enabled = (index: number) => index !== 1 && index !== 3;

    expect(nextRovingIndex('ArrowRight', 0, 6, 2, enabled)).toBe(2);
    expect(nextRovingIndex('ArrowDown', 1, 6, 2, enabled)).toBe(5);
    expect(nextRovingIndex('End', 0, 4, 2, enabled)).toBe(2);
  });
});

describe('firstEnabledIndex', () => {
  it('finds the first usable card, or -1', () => {
    expect(firstEnabledIndex(3, (index) => index > 0)).toBe(1);
    expect(firstEnabledIndex(3, () => false)).toBe(-1);
  });
});

describe('isRovingKey', () => {
  it('knows the keys of the grid', () => {
    expect(isRovingKey('ArrowUp')).toBe(true);
    expect(isRovingKey('Enter')).toBe(false);
  });
});
