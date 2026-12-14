import {
  APP_LOADED_ATTRIBUTE,
  APP_READY_ATTRIBUTE,
  APP_READY_EVENT,
} from './app-ready';
import { startRain } from './boot.rain';
import {
  BOOT_GAUGE_HOLD,
  BOOT_GAUGE_UNLOADED,
  BOOT_TIMELINE,
  BOOT_TIMELINE_REDUCED,
  BOOT_TIMELINE_SHORT,
  bootGauge,
  bootTimecode,
  decodeLabel,
  lineStart,
  phaseProgress,
  remainingBootTime,
  stepGauge,
} from './boot.rules';

/**
 * Grid connection screen (index.html, #boot). A script of its own: served as
 * a module in development, inlined into index.html at build time (see
 * vite.config.ts), so the sequence and its skip start while the page parses,
 * not once the app bundle has arrived. The app announces itself on screen
 * with `signalAppReady()` (app-ready.ts); the inline script of index.html
 * decides whether the screen plays at all (`data-boot` on the root).
 */

/** No app yet: a last line says the link is slow, and the screen waits. */
const SLOW_MS = 7000;
/** Still nothing: the screen gives way to whatever the page shows. */
const GIVE_UP_MS = 20_000;
/**
 * The gauge closes from where it stood to 100 % as the screen leaves, then
 * the last line reads OK (boot.css holds the readout that long).
 */
const GAUGE_CLOSE_MS = 180;
/** Keys that alone do not skip the screen. */
const MODIFIER_KEYS = new Set([
  'Alt',
  'AltGraph',
  'CapsLock',
  'Control',
  'Fn',
  'Meta',
  'NumLock',
  'OS',
  'ScrollLock',
  'Shift',
]);
/** Removal waits for the exit animations, never longer than this margin. */
const EXIT_MARGIN_MS = 250;

interface Line {
  label: HTMLElement;
  text: string;
  leader: HTMLElement;
  status: HTMLElement;
  shown: string;
}

const readLines = (screen: HTMLElement): Line[] =>
  [...screen.querySelectorAll<HTMLElement>('.boot__line')].map((line) => {
    // The text waits in data-text, so no full line shows before it decodes;
    // boot.css lays it out unseen, holding the label's final size, and the
    // decoding text is written over it.
    const label = line.querySelector<HTMLElement>('.boot__label')!;
    const decoding = document.createElement('span');
    decoding.className = 'boot__text';
    label.append(decoding);
    return {
      label: decoding,
      text: label.dataset.text ?? '',
      leader: line.querySelector<HTMLElement>('.boot__leader')!,
      status: line.querySelector<HTMLElement>('.boot__status')!,
      shown: '',
    };
  });

/** Exit animations that end (the grain loops forever: not waited for). */
const finiteAnimations = (screen: HTMLElement): Promise<unknown>[] =>
  screen
    .getAnimations({ subtree: true })
    .filter((animation) => {
      const timing = animation.effect?.getComputedTiming();
      return timing !== undefined && Number.isFinite(timing.endTime);
    })
    .map((animation) => animation.finished.catch(() => undefined));

const boot = (): void => {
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
  // The inline script of index.html plays the full readout once a day, a
  // short reconnection otherwise.
  const short = root.getAttribute('data-boot') === 'short';
  const timeline = short
    ? BOOT_TIMELINE_SHORT
    : reducedMotion
      ? BOOT_TIMELINE_REDUCED
      : BOOT_TIMELINE;
  // `?boot=hold` keeps the screen until a click or a key, to work on it.
  const holding =
    new URLSearchParams(window.location.search).get('boot') === 'hold';
  if (holding) screen.setAttribute('data-hold', '');
  screen.setAttribute('data-playing', '');

  const lines = readLines(screen);
  const timecode = screen.querySelector<HTMLElement>('.boot__timecode');
  const bar = screen.querySelector<HTMLElement>('.boot__bar > span');
  const percent = lines.at(-1)?.status;
  const rain = screen.querySelector<HTMLCanvasElement>('.boot__rain');
  const stopRain =
    rain && !reducedMotion ? startRain(rain) : (): void => undefined;

  let leavingAt: number | null = null;
  let gaugeAtLeave = 0;
  // The gauge as shown: timed, but never past what has really loaded.
  let shownGauge = 0;
  let lastFrame = 0;
  let frame = 0;
  let lastCode = '';
  let lastPercent = -1;
  const timers: number[] = [];

  const render = (now: number): void => {
    lines.forEach((line, index) => {
      const start = lineStart(index, timeline);
      const decoded = phaseProgress(now, start, timeline.decodeMs);
      const text =
        now < start ? '' : decodeLabel(line.text, reducedMotion ? 1 : decoded);
      if (text !== line.shown) {
        line.label.textContent = text;
        line.shown = text;
      }
      line.leader.style.setProperty(
        '--reveal',
        String(
          phaseProgress(now, start + timeline.decodeMs, timeline.leaderMs),
        ),
      );
      line.status.classList.toggle(
        'is-on',
        now >= start + timeline.statusDelayMs,
      );
    });

    const closed =
      leavingAt === null ? 0 : phaseProgress(now, leavingAt, GAUGE_CLOSE_MS);
    if (leavingAt === null) {
      shownGauge = stepGauge(
        shownGauge,
        {
          now: bootGauge(now, timeline),
          before: bootGauge(lastFrame, timeline),
        },
        root.hasAttribute(APP_LOADED_ATTRIBUTE)
          ? BOOT_GAUGE_HOLD
          : BOOT_GAUGE_UNLOADED,
        now - lastFrame,
      );
    }
    lastFrame = now;
    const gauge =
      leavingAt === null
        ? shownGauge
        : gaugeAtLeave + (1 - gaugeAtLeave) * closed;
    const rounded = Math.round(gauge * 100);
    if (percent && closed === 1) {
      // Loaded: the last line gets its verdict, like the others.
      if (!percent.classList.contains('is-done')) {
        percent.textContent = 'OK';
        percent.classList.add('is-done');
      }
    } else if (percent && rounded !== lastPercent) {
      percent.textContent = `${rounded}\u00a0%`;
      lastPercent = rounded;
    }
    bar?.style.setProperty('transform', `scaleX(${gauge})`);

    const code = bootTimecode(now);
    if (timecode && code !== lastCode) {
      timecode.textContent = code;
      lastCode = code;
    }
  };

  const tick = (now: number): void => {
    render(now);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  const finish = (): void => {
    cancelAnimationFrame(frame);
    stopRain();
    screen.remove();
    root.removeAttribute('data-boot');
    // The browser bar takes the app's colour back (set by index.html).
    const bar = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"][data-app-color]',
    );
    if (bar) bar.content = bar.dataset.appColor ?? bar.content;
  };

  /**
   * The readout holds on its last OK, then recedes; the film fades on the
   * workbench in sepia, and its colour returns. Skipped, the readout
   * recedes at once.
   */
  const leave = (skipped = false): void => {
    if (leavingAt !== null) return;
    timers.forEach((timer) => window.clearTimeout(timer));
    window.removeEventListener('pointerdown', skip);
    window.removeEventListener('wheel', skip);
    window.removeEventListener('keydown', onKey);
    document.removeEventListener(APP_READY_EVENT, onReady);

    const now = performance.now();
    gaugeAtLeave = shownGauge;
    leavingAt = now;
    if (skipped) screen.dataset.exit = 'skip';
    // The workbench takes the pointer back at once.
    screen.dataset.state = 'leaving';

    // Removed when the exit animations end, whatever their CSS durations.
    const cap = new Promise((resolve) => {
      window.setTimeout(resolve, timeline.exitMs + EXIT_MARGIN_MS);
    });
    requestAnimationFrame(() => {
      void Promise.race([Promise.all(finiteAnimations(screen)), cap]).then(
        finish,
      );
    });
  };

  /** A key skips, not a modifier alone, a held key or a composition. */
  function onKey(event: KeyboardEvent): void {
    if (event.repeat || event.isComposing || MODIFIER_KEYS.has(event.key)) {
      return;
    }
    skip();
  }

  function skip(): void {
    leave(true);
  }

  function onReady(): void {
    if (holding) return;
    timers.push(
      window.setTimeout(leave, remainingBootTime(performance.now(), timeline)),
    );
  }

  // A click, a key or the wheel skips the screen from its first frame.
  window.addEventListener('pointerdown', skip);
  window.addEventListener('wheel', skip, { passive: true });
  window.addEventListener('keydown', onKey);

  if (root.hasAttribute(APP_READY_ATTRIBUTE)) onReady();
  else document.addEventListener(APP_READY_EVENT, onReady, { once: true });

  if (!holding) {
    timers.push(
      window.setTimeout(() => {
        if (!root.hasAttribute(APP_READY_ATTRIBUTE)) {
          screen.setAttribute('data-slow', '');
        }
      }, SLOW_MS),
      window.setTimeout(leave, GIVE_UP_MS),
    );
  }
};

boot();
