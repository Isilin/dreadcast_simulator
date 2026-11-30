import { useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';

import {
  firstEnabledIndex,
  isRovingKey,
  nextRovingIndex,
} from '../../model/catalogue-roving.rules';

const indexOf = (element: EventTarget): number | null => {
  const value = (element as HTMLElement).dataset?.catalogueIndex;
  const index = value === undefined ? Number.NaN : Number(value);
  return Number.isInteger(index) ? index : null;
};

/** Cards on the first row of the grid, whatever its responsive columns. */
const countColumns = (grid: HTMLElement | null): number => {
  const cards = grid?.querySelectorAll<HTMLElement>('[data-catalogue-index]');
  const first = cards?.[0];
  if (!cards || !first) return 1;
  const top = first.getBoundingClientRect().top;
  let columns = 0;
  for (const card of cards) {
    if (Math.abs(card.getBoundingClientRect().top - top) > 2) break;
    columns += 1;
  }
  return Math.max(1, columns);
};

/**
 * One tab stop for the catalogue grid (the last card used, else the first
 * usable one) and the arrow keys inside it. Off while a card is dragged with
 * the keyboard: the arrows then move the drag.
 */
export const useCatalogueRoving = (
  count: number,
  isEnabled: (index: number) => boolean,
  isDragging: boolean,
) => {
  const gridRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const stop =
    activeIndex < count && isEnabled(activeIndex)
      ? activeIndex
      : firstEnabledIndex(count, isEnabled);

  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    const index = indexOf(event.target);
    if (index !== null) setActiveIndex(index);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (isDragging || !isRovingKey(event.key)) return;
    const index = indexOf(event.target);
    if (index === null) return;
    const next = nextRovingIndex(
      event.key,
      index,
      count,
      countColumns(gridRef.current),
      isEnabled,
    );
    if (next === null) return;
    event.preventDefault();
    gridRef.current
      ?.querySelector<HTMLElement>(`[data-catalogue-index="${next}"]`)
      ?.focus();
  };

  return {
    gridRef,
    tabIndexOf: (index: number) => (index === stop ? 0 : -1),
    onFocus,
    onKeyDown,
  };
};
