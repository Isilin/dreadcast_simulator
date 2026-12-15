/**
 * The app tells the connection screen it is on screen. Kept apart from the
 * screen's own script (inlined in index.html at build time), so main.tsx
 * imports these few lines and nothing of the screen.
 */
export const APP_READY_EVENT = 'dreadcast:app-ready';
export const APP_READY_ATTRIBUTE = 'data-app-ready';
/** The app's code has arrived and runs: the screen's gauge may pass 60 %. */
export const APP_LOADED_ATTRIBUTE = 'data-app-loaded';

/** Marks the app's code as loaded (main.tsx, before the first render). */
export const signalAppLoaded = (): void => {
  document.documentElement.setAttribute(APP_LOADED_ATTRIBUTE, '');
};

/** Marks the app as shown, once: the screen may then leave. */
export const signalAppReady = (): void => {
  const root = document.documentElement;
  if (root.hasAttribute(APP_READY_ATTRIBUTE)) return;
  root.setAttribute(APP_READY_ATTRIBUTE, '');
  document.dispatchEvent(new Event(APP_READY_EVENT));
};

/**
 * Resolves once the connection screen is gone, at once if it never played:
 * for what should not show over it, like the development tools' button.
 */
export const whenBootScreenGone = (): Promise<void> =>
  new Promise((resolve) => {
    const root = document.documentElement;
    if (!root.hasAttribute('data-boot')) {
      resolve();
      return;
    }
    const observer = new MutationObserver(() => {
      if (root.hasAttribute('data-boot')) return;
      observer.disconnect();
      resolve();
    });
    observer.observe(root, {
      attributes: true,
      attributeFilter: ['data-boot'],
    });
  });
