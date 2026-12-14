/** The readout's four lines resolve in this long, from the first paint. */
export const BOOT_MIN_VISIBLE_MS = 1200;
/** Without movement the lines simply appear: a shorter hold is enough. */
export const BOOT_MIN_VISIBLE_REDUCED_MS = 600;
/** The scan that wipes the screen away (`boot-wipe` in boot.css). */
export const BOOT_EXIT_MS = 380;
/** Without movement, the screen dissolves instead (`boot-dissolve`). */
export const BOOT_EXIT_REDUCED_MS = 160;

/**
 * Time left before the connection screen may leave, counted from the page's
 * first paint (`performance.now()` starts with the navigation), so a slow
 * script never adds its own delay on top of the readout.
 */
export const remainingBootTime = (
  elapsedMs: number,
  prefersReducedMotion: boolean,
): number => {
  const minimum = prefersReducedMotion
    ? BOOT_MIN_VISIBLE_REDUCED_MS
    : BOOT_MIN_VISIBLE_MS;
  return Math.max(0, Math.round(minimum - elapsedMs));
};
