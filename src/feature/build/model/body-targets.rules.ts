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
 * Along the margin, then level into the target: for a slot whose target can
 * sit far from it (the secondary), rather than a diagonal across the body.
 */
export const marginPath = (
  from: { x: number; y: number },
  to: { x: number; y: number },
  reticleSize: number,
  run = 24,
): string => {
  const towardsRight = to.x > from.x;
  const margin = from.x + (towardsRight ? run : -run);
  const end = to.x + ((to.x > margin ? -1 : 1) * reticleSize) / 2;
  return `M${round(from.x)} ${round(from.y)} H${round(margin)} V${round(to.y)} H${round(end)}`;
};

/** Four large corners around a box: the drug, which acts on the whole body. */
export const framePath = (box: Box): string => {
  const arm = Math.min(box.width, box.height) * 0.18;
  const right = box.left + box.width;
  const bottom = box.top + box.height;
  const corner = (x: number, y: number, sx: number, sy: number) =>
    `M${round(x)} ${round(y + sy * arm)} V${round(y)} H${round(x + sx * arm)}`;
  return [
    corner(box.left, box.top, 1, 1),
    corner(right, box.top, -1, 1),
    corner(box.left, bottom, 1, -1),
    corner(right, bottom, -1, -1),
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
