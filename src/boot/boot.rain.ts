import { BOOT_FPS } from './boot.rules';

/**
 * The rain falls in the game's own material: the stat abbreviations of the
 * workbench, figures and modifiers, read top to bottom. Glyphs stay in place
 * and the falling light reveals them, so a column spells « FOR 12 AGI +3 ».
 * A few mirrored half-width katakana slip in between, for the mystery.
 */
const TOKENS = [
  'FOR',
  'AGI',
  'RES',
  'PER',
  'FUR',
  'INF',
  'MED',
  'ING',
  'FORM',
  'VIT',
  'SANT',
  'CRIT',
  'CAC',
  'DS',
] as const;

const KANA = 'ｦｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ';
const isKana = (glyph: string): boolean => KANA.includes(glyph);
const KANA_SCALE = 1.15;
/** Off where the system has no face for them (set by `startRain`). */
let kanaShown = true;

/** Three planes of depth: far columns are smaller, dimmer and slower. */
const DEPTHS = [0.62, 0.8, 1] as const;
const BASE_SIZE = 17;
/** Sparse: one column every 24px, about 40 % of the first version. */
const COLUMN_PITCH = 24;
const FRAME_MS = 1000 / BOOT_FPS;
const FONT_STACK = '"IBM Plex Mono", Consolas, monospace';

/** Lead glyph and trail, read from boot.css (`--boot-rain-*`). */
interface RainColors {
  lead: string;
  trail: string;
}

interface Column {
  x: number;
  depth: number;
  size: number;
  rows: number;
  /** Row of the lead glyph; negative while the column waits its turn. */
  head: number;
  speed: number;
  length: number;
  glyphs: string[];
}

const randomInt = (max: number): number => Math.floor(Math.random() * max);

const randomKana = (): string => KANA[randomInt(KANA.length)];

/** A stat, a figure, a modifier, or now and then one to three kana. */
const randomToken = (): string => {
  const roll = Math.random();
  if (roll < 0.52) return TOKENS[randomInt(TOKENS.length)];
  if (roll < 0.72) return String(randomInt(100));
  if (roll < 0.84) {
    return `${Math.random() < 0.7 ? '+' : '-'}${1 + randomInt(9)}`;
  }
  if (!kanaShown) return TOKENS[randomInt(TOKENS.length)];
  return Array.from({ length: 1 + randomInt(3) }, randomKana).join('');
};

/** A column's glyphs: tokens one letter per row, a blank row between them. */
const makeStream = (rows: number): string[] => {
  const glyphs: string[] = [];
  while (glyphs.length < rows) glyphs.push(...randomToken().split(''), ' ');
  return glyphs.slice(0, rows);
};

const resetColumn = (column: Column, first: boolean): void => {
  column.speed = (0.26 + Math.random() * 0.36) * column.depth;
  column.length = 7 + randomInt(14);
  // At first about half the columns are already falling, anywhere on the
  // screen; afterwards a column rests a while before it falls again.
  column.head = first
    ? column.rows * (Math.random() * 1.8 - 0.9)
    : -Math.random() * column.rows * 1.2 - 4;
};

const makeColumn = (x: number, height: number): Column => {
  const depth = DEPTHS[randomInt(DEPTHS.length)];
  const size = Math.round(BASE_SIZE * depth);
  const rows = Math.ceil(height / size) + 1;
  const column: Column = {
    x,
    depth,
    size,
    rows,
    head: 0,
    speed: 0,
    length: 0,
    glyphs: makeStream(rows),
  };
  resetColumn(column, true);
  return column;
};

const readColors = (canvas: HTMLCanvasElement): RainColors => {
  const style = getComputedStyle(canvas);
  return {
    lead: style.getPropertyValue('--boot-rain-lead').trim() || '#cfe8b0',
    trail: style.getPropertyValue('--boot-rain-trail').trim() || '#a49d7e',
  };
};

/**
 * Whether this system can draw the kana. Without a Japanese face (many Linux
 * desktops) they would fall as empty boxes: drawn, a kana must leave ink and
 * differ from the box of a character no face has.
 */
const canDrawKana = (): boolean => {
  const probe = document.createElement('canvas');
  probe.width = 24;
  probe.height = 24;
  const context = probe.getContext('2d', { willReadFrequently: true });
  if (!context) return false;
  context.font = `20px ${FONT_STACK}`;
  context.textBaseline = 'top';
  const ink = (glyph: string): string => {
    context.clearRect(0, 0, 24, 24);
    context.fillText(glyph, 2, 2);
    return context
      .getImageData(0, 0, 24, 24)
      .data.filter((_, index) => index % 4 === 3)
      .join(',');
  };
  const kana = ink(KANA[1]);
  return /[1-9]/.test(kana) && kana !== ink('\uffff');
};

/**
 * Digital rain on a canvas, at film rate. Returns the function that stops it.
 */
export const startRain = (canvas: HTMLCanvasElement): (() => void) => {
  const context = canvas.getContext('2d');
  if (!context) return () => {};

  const colors = readColors(canvas);
  kanaShown = canDrawKana();
  let ratio = 1;
  let width = 0;
  let height = 0;
  let columns: Column[] = [];

  const resize = (): void => {
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(nextWidth * ratio);
    canvas.height = Math.round(nextHeight * ratio);

    if (nextWidth !== width || columns.length === 0) {
      columns = [];
      for (let x = COLUMN_PITCH / 2; x < nextWidth; x += COLUMN_PITCH) {
        columns.push(makeColumn(x, nextHeight));
      }
      // Far planes first, so near glyphs paint over them.
      columns.sort((a, b) => a.depth - b.depth);
    } else if (nextHeight !== height) {
      // A phone's address bar folding away: the rain keeps falling as it was.
      for (const column of columns) {
        column.rows = Math.ceil(nextHeight / column.size) + 1;
        if (column.glyphs.length < column.rows) {
          column.glyphs.push(...makeStream(column.rows - column.glyphs.length));
        }
      }
    }
    width = nextWidth;
    height = nextHeight;
  };

  const draw = (): void => {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.textBaseline = 'top';
    context.textAlign = 'center';

    let size = 0;
    for (const column of columns) {
      column.head += column.speed;
      if (column.head - column.length > column.rows) {
        resetColumn(column, false);
      }
      if (column.head < 0) continue;

      // Now and then a figure or a kana changes as the light passes; the
      // stats keep their letters.
      if (Math.random() < 0.3) {
        const row = randomInt(column.rows);
        const glyph = column.glyphs[row];
        if (/\d/.test(glyph)) column.glyphs[row] = String(randomInt(10));
        else if (isKana(glyph)) column.glyphs[row] = randomKana();
      }

      if (column.size !== size) {
        size = column.size;
        context.font = `${size}px ${FONT_STACK}`;
      }
      const lead = Math.floor(column.head);
      const tail = Math.max(0, lead - column.length + 1);
      for (let row = tail; row <= Math.min(lead, column.rows - 1); row += 1) {
        const glyph = column.glyphs[row];
        if (glyph === ' ') continue;
        const isLead = row === lead;
        const fade = (row - tail + 1) / column.length;
        context.globalAlpha = isLead
          ? 0.95 * column.depth
          : fade ** 1.4 * 0.8 * column.depth;
        context.fillStyle = isLead ? colors.lead : colors.trail;
        if (isKana(glyph)) {
          // Kana are drawn mirrored, as in the films, and a little larger:
          // the system face that draws them (Plex Mono has none) runs small.
          context.save();
          context.translate(column.x, row * column.size);
          context.scale(-KANA_SCALE, KANA_SCALE);
          context.fillText(glyph, 0, 0);
          context.restore();
        } else {
          context.fillText(glyph, column.x, row * column.size);
        }
      }
    }
    context.globalAlpha = 1;
  };

  let frame = 0;
  let next = 0;
  const tick = (now: number): void => {
    frame = requestAnimationFrame(tick);
    if (now < next) return;
    // On the film's own clock: 24 frames a second whatever the display rate,
    // without a burst of catch-up frames after the tab was hidden.
    next += FRAME_MS;
    if (next < now) next = now + FRAME_MS;
    draw();
  };

  let pending = 0;
  const onResize = (): void => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(resize);
  };

  resize();
  window.addEventListener('resize', onResize);
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(pending);
    window.removeEventListener('resize', onResize);
  };
};
