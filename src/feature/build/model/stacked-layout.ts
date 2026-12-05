import { useSyncExternalStore } from 'react';

/** Below this width the workbench shows one panel at a time (BuildWorkbench.module.css). */
const STACKED_LAYOUT_QUERY = '(max-width: 900px)';

/** The panel a phone shows: one at a time, switched from the bottom bar. */
export type StackedView = 'catalogue' | 'board' | 'stats';

export const CATALOGUE_ELEMENT_ID = 'catalogue';

const subscribeToStackedLayout = (onChange: () => void) => {
  const query = window.matchMedia(STACKED_LAYOUT_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** True while the workbench shows one panel at a time (phones, narrow windows). */
export const useStackedLayout = () =>
  useSyncExternalStore(
    subscribeToStackedLayout,
    () => window.matchMedia(STACKED_LAYOUT_QUERY).matches,
    () => false,
  );
