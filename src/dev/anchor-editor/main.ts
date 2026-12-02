/**
 * Anchor editor (dev only): place by hand, for each race and gender, the
 * points the board's slots aim at and the outline the frames sit on. Open
 * `/src/dev/anchor-editor/` on the dev server, adjust, then copy the
 * TypeScript table into `silhouette-anchors.ts` (SILHOUETTE_ANCHORS).
 */
import './editor.css';
import {
  RaceTypeValues,
  type Gender,
  type RaceType,
} from '@/feature/profile/model/profile.types';
import {
  SILHOUETTE_ANCHORS,
  type BodyPart,
  type SilhouetteAnchors,
} from '@/feature/profile/ui/Silhouette/silhouette-anchors';
import { getSilhouetteAsset } from '@/feature/profile/ui/Silhouette/silhouette-assets';

type Table = Record<RaceType, Record<Gender, SilhouetteAnchors>>;
type HandleKey = BodyPart | 'outlineTopLeft' | 'outlineBottomRight';

const STORAGE_KEY = 'dreadcast.anchor-editor.v1';
const GENDERS: readonly Gender[] = ['male', 'female'];
const POINTS: readonly (readonly [BodyPart, string])[] = [
  ['head', 'Tête'],
  ['chest', 'Torse'],
  ['leftHand', 'Main gauche'],
  ['rightHand', 'Main droite'],
  ['legs', 'Jambes'],
  ['feet', 'Pieds'],
];
const HANDLE_ORDER: readonly HandleKey[] = [
  ...POINTS.map(([key]) => key),
  'outlineTopLeft',
  'outlineBottomRight',
];
const RACES = [...RaceTypeValues].sort((a, b) => a.localeCompare(b));

const round = (value: number) => Math.round(value * 1000) / 1000;
const clamp = (value: number) => round(Math.min(1, Math.max(0, value)));
const clone = (table: Table): Table => structuredClone(table);

const byId = <T extends HTMLElement>(id: string) => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`#${id} manquant`);
  return element as T;
};

// What the code holds, and the edits kept in this browser over it.
const fromCode = clone(SILHOUETTE_ANCHORS as Table);
const loadEdits = (): Table => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored
      ? { ...clone(fromCode), ...(JSON.parse(stored) as Partial<Table>) }
      : clone(fromCode);
  } catch {
    return clone(fromCode);
  }
};
let table = loadEdits();
let canStore = true;
const save = () => {
  if (!canStore) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(table));
  } catch {
    canStore = false;
    status(
      'Ce navigateur ne garde pas les changements : exportez avant de fermer.',
    );
  }
};

let race: RaceType = 'Humain';
let gender: Gender = 'male';
let selected: HandleKey = 'head';
let width = 0;
let height = 0;

const list = byId<HTMLDivElement>('list');
const main = byId<HTMLElement>('main');
const stage = byId<HTMLDivElement>('stage');
const figure = byId<HTMLDivElement>('figure');
const svg = byId<HTMLElement>('svg') as unknown as SVGSVGElement;
const coords = byId<HTMLDivElement>('coords');
const out = byId<HTMLTextAreaElement>('out');
const showFrames = byId<HTMLInputElement>('showFrames');
const showLabels = byId<HTMLInputElement>('showLabels');

const status = (text: string) => {
  byId<HTMLParagraphElement>('status').textContent = text;
};
const current = () => table[race][gender];
const isChanged = (r: RaceType, g: Gender) =>
  JSON.stringify(table[r][g]) !== JSON.stringify(fromCode[r][g]);

const renderList = () => {
  list.innerHTML = RACES.flatMap((r) =>
    GENDERS.map(
      (g) =>
        `<button type="button" data-race="${r}" data-gender="${g}" aria-current="${r === race && g === gender}">` +
        `<span>${r} ${g === 'male' ? '♂' : '♀'}</span>` +
        `<span class="mark">${isChanged(r, g) ? '●' : ''}</span></button>`,
    ),
  ).join('');
};

const layout = () => {
  const box = main.getBoundingClientRect();
  height = Math.min(box.height - 80, 760);
  width = height * current().ratio;
  stage.style.width = `${width}px`;
  stage.style.height = `${height}px`;
  figure.style.setProperty('--img', `url(${getSilhouetteAsset(race, gender)})`);
};

const reticle = (x: number, y: number, size: number, isSelected: boolean) => {
  const h = size / 2;
  const arm = size * 0.32;
  const corner = (sx: number, sy: number) =>
    `M${x + sx * h} ${y + sy * (h - arm)} V${y + sy * h} H${x + sx * (h - arm)}`;
  return `<path d="${corner(-1, -1)} ${corner(1, -1)} ${corner(-1, 1)} ${corner(1, 1)}" stroke="${isSelected ? 'var(--cyan-strong)' : 'var(--cyan)'}" stroke-width="${isSelected ? 2.5 : 1.5}" fill="none"/>`;
};

/** The frames of the board, from the outline: corners (drug), brackets (secondary). */
const frames = (x: number, y: number, w: number, h: number) => {
  const drug = { x: x - 10, y: y - 10, w: w + 20, h: h + 20 };
  const arm = Math.min(drug.w, drug.h) * 0.18;
  const corner = (cx: number, cy: number, sx: number, sy: number) =>
    `M${cx} ${cy + sy * arm} V${cy} H${cx + sx * arm}`;
  const sec = { x: x - 20, y: y - 20, w: w + 40, h: h + 40 };
  const span = sec.h * 0.6;
  const top = sec.y + (sec.h - span) / 2;
  const tick = Math.min(sec.w, sec.h) * 0.1;
  return (
    `<path d="${corner(drug.x, drug.y, 1, 1)} ${corner(drug.x + drug.w, drug.y, -1, 1)} ${corner(drug.x, drug.y + drug.h, 1, -1)} ${corner(drug.x + drug.w, drug.y + drug.h, -1, -1)}" stroke="var(--cyan)" stroke-width="1.5" fill="none" opacity=".6"/>` +
    `<path d="M${sec.x + tick} ${top} H${sec.x} V${top + span} H${sec.x + tick} M${sec.x + sec.w - tick} ${top} H${sec.x + sec.w} V${top + span} H${sec.x + sec.w - tick}" stroke="var(--cyan)" stroke-width="1.5" fill="none" opacity=".6"/>`
  );
};

const draw = () => {
  const anchors = current();
  const size = Math.max(14, height * 0.045);
  const [left, top, right, bottom] = anchors.outline;
  const ox = left * width;
  const oy = top * height;
  const ow = (right - left) * width;
  const oh = (bottom - top) * height;
  let markup = showFrames.checked ? frames(ox, oy, ow, oh) : '';
  markup += `<rect x="${ox}" y="${oy}" width="${ow}" height="${oh}" fill="none" stroke="var(--amber)" stroke-dasharray="4 4"/>`;
  for (const [key, cx, cy] of [
    ['outlineTopLeft', ox, oy],
    ['outlineBottomRight', ox + ow, oy + oh],
  ] as const) {
    markup += `<rect class="handle" data-key="${key}" x="${cx - 6}" y="${cy - 6}" width="12" height="12" fill="${selected === key ? 'var(--amber)' : 'var(--canvas)'}" stroke="var(--amber)" stroke-width="1.5"/>`;
  }
  for (const [key, label] of POINTS) {
    const [x, y] = anchors[key];
    const px = x * width;
    const py = y * height;
    const isSelected = selected === key;
    markup += reticle(px, py, size, isSelected);
    markup += `<circle class="handle" data-key="${key}" cx="${px}" cy="${py}" r="${size / 2 + 4}" fill="transparent"/>`;
    markup += `<circle cx="${px}" cy="${py}" r="2.5" fill="var(--cyan)" pointer-events="none"/>`;
    if (showLabels.checked) {
      markup += `<text x="${px + size / 2 + 6}" y="${py + 4}" fill="${isSelected ? 'var(--cyan-strong)' : 'var(--muted)'}" font-size="12" pointer-events="none">${label}</text>`;
    }
  }
  svg.innerHTML = markup;

  const rows: [HandleKey, string, string][] = [
    ...POINTS.map(([key, label]): [HandleKey, string, string] => [
      key,
      label,
      anchors[key].map((v) => v.toFixed(3)).join(', '),
    ]),
    [
      'outlineTopLeft',
      'Contour haut-gauche',
      `${left.toFixed(3)}, ${top.toFixed(3)}`,
    ],
    [
      'outlineBottomRight',
      'Contour bas-droite',
      `${right.toFixed(3)}, ${bottom.toFixed(3)}`,
    ],
  ];
  coords.innerHTML = rows
    .map(
      ([key, label, value]) =>
        `<span data-selected="${selected === key}">${label}</span><span data-selected="${selected === key}">${value}</span>`,
    )
    .join('');
};

const render = () => {
  layout();
  draw();
  renderList();
};

const valueOf = (key: HandleKey): readonly [number, number] => {
  const { outline } = current();
  if (key === 'outlineTopLeft') return [outline[0], outline[1]];
  if (key === 'outlineBottomRight') return [outline[2], outline[3]];
  return current()[key];
};

const setValue = (key: HandleKey, x: number, y: number) => {
  const anchors = current();
  const [left, top, right, bottom] = anchors.outline;
  if (key === 'outlineTopLeft') {
    anchors.outline = [
      Math.min(clamp(x), right - 0.02),
      Math.min(clamp(y), bottom - 0.02),
      right,
      bottom,
    ];
  } else if (key === 'outlineBottomRight') {
    anchors.outline = [
      left,
      top,
      Math.max(clamp(x), left + 0.02),
      Math.max(clamp(y), top + 0.02),
    ];
  } else {
    anchors[key] = [clamp(x), clamp(y)];
  }
  save();
  draw();
  renderList();
};

list.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest('button');
  if (!button?.dataset.race || !button.dataset.gender) return;
  race = button.dataset.race as RaceType;
  gender = button.dataset.gender as Gender;
  render();
});

let dragging: HandleKey | null = null;
svg.addEventListener('pointerdown', (event) => {
  const handle = (event.target as Element).closest<SVGElement>('.handle');
  const key = handle?.dataset.key as HandleKey | undefined;
  if (!key) return;
  selected = key;
  dragging = key;
  svg.setPointerCapture(event.pointerId);
  draw();
});
svg.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  const box = stage.getBoundingClientRect();
  setValue(
    dragging,
    (event.clientX - box.left) / width,
    (event.clientY - box.top) / height,
  );
});
const stopDragging = () => {
  dragging = null;
};
svg.addEventListener('pointerup', stopDragging);
svg.addEventListener('pointercancel', stopDragging);
svg.addEventListener('lostpointercapture', stopDragging);

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
document.addEventListener('keydown', (event) => {
  if ((event.target as HTMLElement).tagName === 'TEXTAREA') return;
  if (event.key === 'Tab') {
    event.preventDefault();
    const index = HANDLE_ORDER.indexOf(selected);
    const step = event.shiftKey ? HANDLE_ORDER.length - 1 : 1;
    selected = HANDLE_ORDER[(index + step) % HANDLE_ORDER.length] ?? 'head';
    draw();
    return;
  }
  const direction = ARROWS[event.key];
  if (!direction) return;
  event.preventDefault();
  const step = (event.shiftKey ? 5 : 1) * 0.002;
  const [x, y] = valueOf(selected);
  setValue(selected, x + direction[0] * step, y + direction[1] * step);
});

byId('reset').addEventListener('click', () => {
  table[race][gender] = structuredClone(fromCode[race][gender]);
  save();
  render();
});
byId('resetAll').addEventListener('click', () => {
  table = clone(fromCode);
  save();
  render();
});
showFrames.addEventListener('change', draw);
showLabels.addEventListener('change', draw);
window.addEventListener('resize', render);

/** The table as it reads in silhouette-anchors.ts. */
const toTypeScript = () => {
  const point = ([x, y]: readonly [number, number]) => `[${x}, ${y}]`;
  const lines = RACES.flatMap((r) => [
    `  ${r}: {`,
    ...GENDERS.flatMap((g) => {
      const a = table[r][g];
      return [
        `    ${g}: {`,
        `      ratio: ${a.ratio},`,
        ...(
          ['head', 'chest', 'legs', 'feet', 'leftHand', 'rightHand'] as const
        ).map((key) => `      ${key}: ${point(a[key])},`),
        `      outline: [${a.outline.join(', ')}],`,
        '    },',
      ];
    }),
    '  },',
  ]);
  return `export const SILHOUETTE_ANCHORS: Record<\n  RaceType,\n  Record<Gender, SilhouetteAnchors>\n> = {\n${lines.join('\n')}\n};\n`;
};

const copy = async (text: string, done: string) => {
  out.value = text;
  try {
    await navigator.clipboard.writeText(text);
    status(done);
  } catch {
    out.select();
    status('Texte sélectionné ci-dessous : copiez-le (Ctrl+C).');
  }
};
byId('copyTs').addEventListener('click', () => {
  void copy(
    toTypeScript(),
    'Copié : remplacez SILHOUETTE_ANCHORS dans silhouette-anchors.ts.',
  );
});
byId('copyJson').addEventListener('click', () => {
  void copy(JSON.stringify(table), 'Copié en JSON.');
});

render();
