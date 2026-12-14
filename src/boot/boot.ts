import {
  BOOT_EXIT_MS,
  BOOT_EXIT_REDUCED_MS,
  remainingBootTime,
} from './boot.rules';

/**
 * Lets the grid connection screen (index.html, #boot) leave once the app has
 * mounted: after its readout has played, or at once on a click or a key.
 * The inline script of index.html decides whether it plays at all
 * (`data-boot` on the root); when it does not, the markup is only removed.
 */
export const releaseBootScreen = (): void => {
  const root = document.documentElement;
  const screen = document.getElementById('boot');
  if (!screen) return;

  if (!root.hasAttribute('data-boot')) {
    screen.remove();
    return;
  }

  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  let left = false;

  const leave = (): void => {
    if (left) return;
    left = true;
    window.clearTimeout(timer);
    window.removeEventListener('pointerdown', leave);
    window.removeEventListener('keydown', leave);

    // The page underneath takes the pointer back at once; the scan only
    // finishes the picture.
    screen.dataset.state = 'leaving';
    window.setTimeout(
      () => {
        screen.remove();
        root.removeAttribute('data-boot');
      },
      reducedMotion ? BOOT_EXIT_REDUCED_MS : BOOT_EXIT_MS,
    );
  };

  const timer = window.setTimeout(
    leave,
    remainingBootTime(performance.now(), reducedMotion),
  );
  window.addEventListener('pointerdown', leave);
  window.addEventListener('keydown', leave);
};
