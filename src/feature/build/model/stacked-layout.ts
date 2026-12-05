import { useSyncExternalStore } from 'react';

/** Below this width the catalogue sits above the board (BuildWorkbench.module.css). */
const STACKED_LAYOUT_QUERY = '(max-width: 900px)';

/**
 * In the stacked layout the catalogue and the board are a screen apart, so
 * picking a slot and then an item meant scrolling back and forth by hand:
 * bring the one needed next into view. Wider, both are already on screen.
 */
export const revealInStackedLayout = (
  getElement: () => Element | null,
  block: ScrollLogicalPosition = 'start',
) => {
  if (!window.matchMedia(STACKED_LAYOUT_QUERY).matches) return;
  // After React has rendered the change (tab switch, item moved to its hand).
  requestAnimationFrame(() => {
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    getElement()?.scrollIntoView({
      block,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  });
};

export const CATALOGUE_ELEMENT_ID = 'catalogue';

export const getCatalogueElement = () =>
  document.getElementById(CATALOGUE_ELEMENT_ID);

/** A slot of the board, by its spot ("drug" for the drug slot). */
export const getSlotElement = (spot: string) =>
  document.querySelector(`[data-spot="${spot}"]`);

const subscribeToStackedLayout = (onChange: () => void) => {
  const query = window.matchMedia(STACKED_LAYOUT_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** True while the catalogue sits above the board (phones, narrow windows). */
export const useStackedLayout = () =>
  useSyncExternalStore(
    subscribeToStackedLayout,
    () => window.matchMedia(STACKED_LAYOUT_QUERY).matches,
    () => false,
  );
