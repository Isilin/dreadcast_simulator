/**
 * The app tells the connection screen it is on screen. Kept apart from the
 * screen's own script (inlined in index.html at build time), so main.tsx
 * imports these few lines and nothing of the screen.
 */
export const APP_READY_EVENT = 'dreadcast:app-ready';
export const APP_READY_ATTRIBUTE = 'data-app-ready';

/** Marks the app as shown, once: the screen may then leave. */
export const signalAppReady = (): void => {
  const root = document.documentElement;
  if (root.hasAttribute(APP_READY_ATTRIBUTE)) return;
  root.setAttribute(APP_READY_ATTRIBUTE, '');
  document.dispatchEvent(new Event(APP_READY_EVENT));
};
