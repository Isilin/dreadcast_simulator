import { describe, expect, it } from 'vite-plus/test';

import {
  BOOT_MIN_VISIBLE_MS,
  BOOT_MIN_VISIBLE_REDUCED_MS,
  remainingBootTime,
} from './boot.rules';

describe('remainingBootTime', () => {
  it('waits for the readout to finish when the app is ready early', () => {
    expect(remainingBootTime(300, false)).toBe(BOOT_MIN_VISIBLE_MS - 300);
  });

  it('adds no delay once the readout has played', () => {
    expect(remainingBootTime(BOOT_MIN_VISIBLE_MS + 500, false)).toBe(0);
  });

  it('holds a shorter time without movement', () => {
    expect(remainingBootTime(0, true)).toBe(BOOT_MIN_VISIBLE_REDUCED_MS);
  });
});
