/**
 * Keyboard moves inside the catalogue grid: one tab stop for the whole grid,
 * the arrow keys between the cards (disabled cards are skipped).
 */
export const ROVING_KEYS = [
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
] as const;
export type RovingKey = (typeof ROVING_KEYS)[number];

export const isRovingKey = (key: string): key is RovingKey =>
  (ROVING_KEYS as readonly string[]).includes(key);

/** First usable card, or -1 when there is none. */
export const firstEnabledIndex = (
  count: number,
  isEnabled: (index: number) => boolean,
): number => {
  for (let index = 0; index < count; index += 1) {
    if (isEnabled(index)) return index;
  }
  return -1;
};

const lastEnabledIndex = (
  count: number,
  isEnabled: (index: number) => boolean,
): number => {
  for (let index = count - 1; index >= 0; index -= 1) {
    if (isEnabled(index)) return index;
  }
  return -1;
};

/**
 * Card the key moves to, or null to stay put. Up and down jump a whole row;
 * a disabled card is passed over in the same direction.
 */
export const nextRovingIndex = (
  key: RovingKey,
  current: number,
  count: number,
  columns: number,
  isEnabled: (index: number) => boolean,
): number | null => {
  if (key === 'Home') {
    const first = firstEnabledIndex(count, isEnabled);
    return first === -1 || first === current ? null : first;
  }
  if (key === 'End') {
    const last = lastEnabledIndex(count, isEnabled);
    return last === -1 || last === current ? null : last;
  }

  const row = Math.max(1, columns);
  const step = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -row,
    ArrowDown: row,
  }[key];
  for (let index = current + step; index >= 0 && index < count; index += step) {
    if (isEnabled(index)) return index;
  }
  return null;
};
