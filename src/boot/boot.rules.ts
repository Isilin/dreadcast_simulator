/**
 * Timeline of the grid connection screen, in ms from the page's first paint
 * (`performance.now()` starts with the navigation).
 */
export interface BootTimeline {
  /** The first line starts decoding. */
  firstLineMs: number;
  /** Between the starts of two lines. */
  lineGapMs: number;
  /** A line's scrambled characters settle into its label. */
  decodeMs: number;
  /** Then its leader dots run to the status. */
  leaderMs: number;
  /** From the start of a line to its status. */
  statusDelayMs: number;
  /** The load gauge reaches its holding point. */
  gaugeMs: number;
  /** The screen stays at least this long, readout complete. */
  minVisibleMs: number;
  /**
   * The way into colour: the longest exit phase set in boot.css (`--boot-*`
   * durations). The screen goes when those animations end; this only caps it.
   */
  exitMs: number;
}

export const BOOT_TIMELINE: BootTimeline = {
  firstLineMs: 450,
  lineGapMs: 430,
  decodeMs: 420,
  leaderMs: 180,
  statusDelayMs: 640,
  gaugeMs: 2400,
  minVisibleMs: 2650,
  exitMs: 1360,
};

/** Without movement the lines simply appear, one after the other. */
export const BOOT_TIMELINE_REDUCED: BootTimeline = {
  firstLineMs: 150,
  lineGapMs: 220,
  decodeMs: 0,
  leaderMs: 0,
  statusDelayMs: 0,
  gaugeMs: 1000,
  minVisibleMs: 1300,
  exitMs: 600,
};

/**
 * The short reconnection, when the full readout already played today: the
 * lines appear in quick succession and the screen is gone within 0.8 s.
 */
export const BOOT_TIMELINE_SHORT: BootTimeline = {
  firstLineMs: 40,
  lineGapMs: 50,
  decodeMs: 0,
  leaderMs: 100,
  statusDelayMs: 120,
  gaugeMs: 360,
  minVisibleMs: 360,
  exitMs: 440,
};

/** The gauge holds here until the app has mounted, then closes. */
export const BOOT_GAUGE_HOLD = 0.9;

/** Nor does it pass this point before the app's code has arrived and run. */
export const BOOT_GAUGE_UNLOADED = 0.6;

/** A lifted ceiling is caught up at most this fast (ms for the full gauge). */
export const BOOT_GAUGE_CATCH_UP_MS = 900;

/** Film frames per second of the timecode and of the rain. */
export const BOOT_FPS = 24;

/** Time left before the screen may leave; a slow script adds no delay. */
export const remainingBootTime = (
  elapsedMs: number,
  timeline: BootTimeline,
): number => Math.max(0, Math.round(timeline.minVisibleMs - elapsedMs));

/** When line `index` starts decoding. */
export const lineStart = (index: number, timeline: BootTimeline): number =>
  timeline.firstLineMs + index * timeline.lineGapMs;

/** Share (0 to 1) of a phase of `durationMs` that started at `startMs`. */
export const phaseProgress = (
  elapsedMs: number,
  startMs: number,
  durationMs: number,
): number => {
  if (elapsedMs < startMs) return 0;
  if (durationMs <= 0) return 1;
  return Math.min(1, (elapsedMs - startMs) / durationMs);
};

/** The load gauge while the app loads: eases out to the holding point. */
export const bootGauge = (
  elapsedMs: number,
  timeline: BootTimeline,
): number => {
  const t = phaseProgress(elapsedMs, 0, timeline.gaugeMs);
  return BOOT_GAUGE_HOLD * (1 - (1 - t) ** 3);
};

/**
 * The gauge as shown, one frame on: it follows the timed gauge, never past
 * what has really loaded (`ceiling`), and never goes back. When the ceiling
 * lifts it catches up smoothly rather than jumping.
 */
export const stepGauge = (
  shown: number,
  timed: { now: number; before: number },
  ceiling: number,
  frameMs: number,
): number => {
  const target = Math.min(timed.now, ceiling);
  if (target <= shown) return shown;
  const step = Math.max(
    timed.now - timed.before,
    frameMs / BOOT_GAUGE_CATCH_UP_MS,
  );
  return Math.min(target, shown + step);
};

const pad = (value: number): string => String(value).padStart(2, '0');

/** A film timecode, `HH:MM:SS:FF`, at `BOOT_FPS`. */
export const bootTimecode = (elapsedMs: number): string => {
  const frames = Math.floor((Math.max(0, elapsedMs) / 1000) * BOOT_FPS);
  const seconds = Math.floor(frames / BOOT_FPS);
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
    frames % BOOT_FPS,
  ]
    .map(pad)
    .join(':');
};

/** Characters a decoding label scrambles through: all drawn by the font. */
const SCRAMBLE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=<>/\\';

/**
 * A label as it decodes: the settled part, then a few scrambled characters
 * ahead of it (spaces stay spaces, so the words keep their shape).
 */
export const decodeLabel = (
  label: string,
  progress: number,
  random: () => number = Math.random,
): string => {
  if (progress >= 1) return label;
  const settled = Math.floor(label.length * progress);
  const ahead = Math.min(label.length, settled + 4);
  let scrambled = '';
  for (let i = settled; i < ahead; i += 1) {
    scrambled +=
      label[i] === ' ' ? ' ' : SCRAMBLE[Math.floor(random() * SCRAMBLE.length)];
  }
  return label.slice(0, settled) + scrambled;
};
