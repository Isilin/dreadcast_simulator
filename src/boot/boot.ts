import { startRain } from './boot.rain';
import {
  BOOT_GAUGE_HOLD,
  BOOT_TIMELINE,
  BOOT_TIMELINE_REDUCED,
  bootGauge,
  bootTimecode,
  decodeLabel,
  lineStart,
  phaseProgress,
  remainingBootTime,
} from './boot.rules';

/**
 * Grid connection screen (index.html, #boot). This module is its own entry,
 * so the sequence starts before the app bundle arrives; main.tsx calls
 * `releaseBootScreen()` once the app has mounted. The inline script of
 * index.html decides whether it plays at all (`data-boot` on the root).
 */

/** If the app never mounts, the screen steps aside (and boot.css hides it). */
const FAILSAFE_MS = 10_000;
/** The gauge closes from where it stood to 100 % as the screen leaves. */
const GAUGE_CLOSE_MS = 220;

interface Line {
  label: HTMLElement;
  text: string;
  leader: HTMLElement;
  status: HTMLElement;
  shown: string;
}

const root = document.documentElement;
const screen = document.getElementById('boot');
const playing = screen !== null && root.hasAttribute('data-boot');
const reducedMotion = window.matchMedia(
  '(prefers-reduced-motion: reduce)',
).matches;
const timeline = reducedMotion ? BOOT_TIMELINE_REDUCED : BOOT_TIMELINE;
// `?boot=hold` keeps the screen until a click or a key, to work on it.
const holding =
  new URLSearchParams(window.location.search).get('boot') === 'hold';
if (holding) screen?.setAttribute('data-hold', '');

let leavingAt: number | null = null;
let gaugeAtLeave = 0;
let frame = 0;
let stopRain = (): void => {};

const readLines = (element: HTMLElement): Line[] =>
  [...element.querySelectorAll<HTMLElement>('.boot__line')].map((line) => {
    const label = line.querySelector<HTMLElement>('.boot__label')!;
    const text = label.textContent?.trim() ?? '';
    label.textContent = '';
    return {
      label,
      text,
      leader: line.querySelector<HTMLElement>('.boot__leader')!,
      status: line.querySelector<HTMLElement>('.boot__status')!,
      shown: '',
    };
  });

const play = (element: HTMLElement): void => {
  const lines = readLines(element);
  const timecode = element.querySelector<HTMLElement>('.boot__timecode');
  const bar = element.querySelector<HTMLElement>('.boot__bar > span');
  const percent = lines.at(-1)?.status;
  const rain = element.querySelector<HTMLCanvasElement>('.boot__rain');
  if (rain && !reducedMotion) stopRain = startRain(rain);

  let lastCode = '';
  let lastPercent = -1;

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

    const gauge =
      leavingAt === null
        ? bootGauge(now, timeline)
        : gaugeAtLeave +
          (1 - gaugeAtLeave) * phaseProgress(now, leavingAt, GAUGE_CLOSE_MS);
    const rounded = Math.round(gauge * 100);
    if (rounded !== lastPercent && percent) {
      percent.textContent = `${rounded} %`;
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
    if (now > FAILSAFE_MS && !holding) {
      stopRain();
      return;
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
};

if (screen && playing) play(screen);
else screen?.remove();

/**
 * Lets the screen leave once the app has mounted: after its readout has
 * played, or at once on a click or a key. The terminal fades, the workbench
 * shows through in sepia, then its colour returns.
 */
export const releaseBootScreen = (): void => {
  if (!playing || !screen?.isConnected) return;

  const leave = (): void => {
    if (leavingAt !== null) return;
    window.clearTimeout(timer);
    window.removeEventListener('pointerdown', leave);
    window.removeEventListener('keydown', leave);

    const now = performance.now();
    gaugeAtLeave = Math.min(bootGauge(now, timeline), BOOT_GAUGE_HOLD);
    leavingAt = now;
    // The workbench takes the pointer back at once.
    screen.dataset.state = 'leaving';
    window.setTimeout(() => {
      cancelAnimationFrame(frame);
      stopRain();
      screen.remove();
      root.removeAttribute('data-boot');
    }, timeline.exitMs);
  };

  const timer = holding
    ? undefined
    : window.setTimeout(leave, remainingBootTime(performance.now(), timeline));
  window.addEventListener('pointerdown', leave);
  window.addEventListener('keydown', leave);
};
