import type { ItemSpot } from '@/domain';
import type { BodyPart, BodyPoint } from '@/feature/profile';

/**
 * The part of the body each slot dresses. The secondary slot and the drug
 * have none: no line for them.
 */
export const SLOT_BODY_PART: Partial<Record<ItemSpot, BodyPart>> = {
  head: 'head',
  chest: 'chest',
  legs: 'legs',
  feet: 'feet',
  leftArm: 'leftHand',
  rightArm: 'rightHand',
};

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The image drawn with `contain` in a box: its own ratio, centred. */
export const containBox = (box: Box, ratio: number): Box => {
  let width = box.width;
  let height = width / ratio;
  if (height > box.height) {
    height = box.height;
    width = height * ratio;
  }
  return {
    left: box.left + (box.width - width) / 2,
    top: box.top + (box.height - height) / 2,
    width,
    height,
  };
};

export const pointInBox = (box: Box, [x, y]: BodyPoint) => ({
  x: box.left + x * box.width,
  y: box.top + y * box.height,
});

/**
 * From the edge of a slot card to the edge of its reticle: a short level run
 * out of the card, then straight to the target.
 */
export const leaderPath = (
  from: { x: number; y: number },
  to: { x: number; y: number },
  reticleSize: number,
  run = 20,
): string => {
  const towardsRight = to.x > from.x;
  const knee = from.x + (towardsRight ? run : -run);
  const end = to.x + ((towardsRight ? -1 : 1) * reticleSize) / 2;
  return `M${round(from.x)} ${round(from.y)} H${round(knee)} L${round(end)} ${round(to.y)}`;
};

/**
 * Two four-pointed stars, a large one and a small one above it: the drug,
 * beside the body rather than around it. `size` is the large star's width.
 */
export const sparklesPath = (
  { x, y }: { x: number; y: number },
  size: number,
): string => {
  const star = (cx: number, cy: number, r: number) => {
    // Each side bends towards the centre: a sparkle, not a diamond.
    const k = r * 0.18;
    return (
      `M${round(cx)} ${round(cy - r)} ` +
      `Q${round(cx + k)} ${round(cy - k)} ${round(cx + r)} ${round(cy)} ` +
      `Q${round(cx + k)} ${round(cy + k)} ${round(cx)} ${round(cy + r)} ` +
      `Q${round(cx - k)} ${round(cy + k)} ${round(cx - r)} ${round(cy)} ` +
      `Q${round(cx - k)} ${round(cy - k)} ${round(cx)} ${round(cy - r)} Z`
    );
  };
  const r = size / 2;
  return [star(x, y, r), star(x + r * 0.9, y - r * 0.9, r * 0.45)].join(' ');
};

/**
 * Two tall brackets on the sides of a box, around its middle: the secondary.
 * Unlike the drug's sparkles, so a glance tells drug, secondary or both.
 */
export const sideBracketsPath = (box: Box): string => {
  const span = box.height * 0.6;
  const top = box.top + (box.height - span) / 2;
  const bottom = top + span;
  const tick = Math.min(box.width, box.height) * 0.1;
  const right = box.left + box.width;
  return [
    `M${round(box.left + tick)} ${round(top)} H${round(box.left)} V${round(bottom)} H${round(box.left + tick)}`,
    `M${round(right - tick)} ${round(top)} H${round(right)} V${round(bottom)} H${round(right - tick)}`,
  ].join(' ');
};

/** Four corner brackets around a point. */
export const reticlePath = (
  { x, y }: { x: number; y: number },
  size: number,
): string => {
  const h = size / 2;
  const arm = size * 0.32;
  const corner = (sx: number, sy: number) =>
    `M${round(x + sx * h)} ${round(y + sy * (h - arm))} V${round(y + sy * h)} H${round(x + sx * (h - arm))}`;
  return [corner(-1, -1), corner(1, -1), corner(-1, 1), corner(1, 1)].join(' ');
};

const round = (value: number) => Math.round(value * 10) / 10;
