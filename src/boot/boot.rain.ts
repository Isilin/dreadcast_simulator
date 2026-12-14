import { BOOT_FPS } from './boot.rules';

/** Mirrored half-width katakana, digits and a few signs, as in the films. */
const GLYPHS = 'ｦｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ0123456789Z:.=*+-<>';

/** Three planes of depth: far columns are smaller, dimmer and slower. */
const DEPTHS = [0.62, 0.8, 1] as const;
const BASE_SIZE = 17;
const COLUMN_PITCH = 15;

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

const pick = (): string => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];

const resetColumn = (column: Column, first: boolean): void => {
  column.speed = (0.28 + Math.random() * 0.42) * column.depth;
  column.length = 8 + Math.floor(Math.random() * 18);
  // At first the rain is already falling across the whole screen; later,
  // a column waits a little before it falls again.
  column.head = first
    ? column.rows * (Math.random() * 1.1 - 0.3)
    : -Math.random() * column.rows * 0.5 - 2;
};

const makeColumns = (width: number, height: number): Column[] => {
  const columns: Column[] = [];
  for (let x = 0; x < width; x += COLUMN_PITCH) {
    const depth = DEPTHS[Math.floor(Math.random() * DEPTHS.length)];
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
      glyphs: Array.from({ length: rows }, pick),
    };
    resetColumn(column, true);
    columns.push(column);
  }
  // Far planes first, so near glyphs paint over them.
  return columns.sort((a, b) => a.depth - b.depth);
};

const readColors = (canvas: HTMLCanvasElement): RainColors => {
  const style = getComputedStyle(canvas);
  return {
    lead: style.getPropertyValue('--boot-rain-lead').trim() || '#e8ecd2',
    trail: style.getPropertyValue('--boot-rain-trail').trim() || '#93b77c',
  };
};

/**
 * Digital rain on a canvas, at film rate. Returns the function that stops it.
 */
export const startRain = (canvas: HTMLCanvasElement): (() => void) => {
  const context = canvas.getContext('2d');
  if (!context) return () => {};

  const colors = readColors(canvas);
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  let width = 0;
  let height = 0;
  let columns: Column[] = [];

  const resize = (): void => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    columns = makeColumns(width, height);
  };

  const draw = (): void => {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.textBaseline = 'top';
    context.textAlign = 'center';

    for (const column of columns) {
      column.head += column.speed;
      if (column.head - column.length > column.rows) resetColumn(column, false);
      if (column.head < 0) continue;

      // A few glyphs of the trail change as it falls.
      if (Math.random() < 0.35) {
        column.glyphs[Math.floor(Math.random() * column.rows)] = pick();
      }

      context.font = `${column.size}px "IBM Plex Mono", "MS Gothic", "Hiragino Kaku Gothic ProN", monospace`;
      const lead = Math.floor(column.head);
      const tail = Math.max(0, lead - column.length + 1);
      for (let row = tail; row <= Math.min(lead, column.rows - 1); row += 1) {
        const fade = (row - tail + 1) / column.length;
        const isLead = row === lead;
        context.globalAlpha = isLead
          ? 0.95 * column.depth
          : fade ** 1.4 * 0.9 * column.depth;
        context.fillStyle = isLead ? colors.lead : colors.trail;
        // Mirrored, as the glyphs are on the screens of the films.
        context.setTransform(
          -ratio,
          0,
          0,
          ratio,
          column.x * ratio,
          row * column.size * ratio,
        );
        context.fillText(column.glyphs[row], 0, 0);
      }
    }
    context.globalAlpha = 1;
  };

  let frame = 0;
  let last = 0;
  const tick = (now: number): void => {
    frame = requestAnimationFrame(tick);
    if (now - last < 1000 / BOOT_FPS) return;
    last = now;
    draw();
  };

  resize();
  window.addEventListener('resize', resize);
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
  };
};
