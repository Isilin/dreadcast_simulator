import { describe, expect, it } from 'vite-plus/test';

import { computeDiveActive, computeDiveStorage } from './dive.rules';

describe('computeDiveStorage', () => {
  it.each([
    [0, 0],
    [149, 0],
    [150, 3],
    [200, 3],
    [201, 4],
    [250, 4],
    [251, 5],
    [301, 6],
    [351, 7],
    [401, 8],
    [451, 9],
    // In both the 9 and the 10 classes of the scale: the lower one.
    [500, 9],
    [501, 10],
    [525, 10],
    [600, 10],
  ])('gives %i computing in all %i classes of storage', (total, classes) => {
    expect(computeDiveStorage(total)).toBe(classes);
  });
});

describe('computeDiveActive', () => {
  it.each([
    [149, 0],
    [150, 1],
    [179, 1],
    [180, 2],
    [224, 2],
    [225, 3],
    [257, 3],
    // In both the 3 and the 4 classes of the scale: the lower one.
    [258, 3],
    [259, 4],
    [297, 4],
    [320, 4],
  ])('gives %i natural computing %i active classes', (natural, classes) => {
    expect(computeDiveActive(natural)).toBe(classes);
  });
});
