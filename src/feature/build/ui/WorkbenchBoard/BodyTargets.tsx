import { useLayoutEffect, useRef, type RefObject } from 'react';

import {
  SLOT_BODY_PART,
  containBox,
  framePath,
  leaderPath,
  marginPath,
  pointInBox,
  reticlePath,
  type Box,
} from '../../model/body-targets.rules';
import { getSecondaryZone } from '../../model/secondary-zones';
import styles from './WorkbenchBoard.module.css';

import type { ItemSpot } from '@/domain';
import { isTwoHandedOffhand, type ItemsState } from '@/feature/item';
import {
  getSilhouetteAnchors,
  useProfileState,
  type BodyPoint,
  type SilhouetteAnchors,
} from '@/feature/profile';

/** Side of a reticle: a share of the silhouette's height, within bounds. */
const RETICLE_SHARE = 0.065;
const RETICLE_MIN = 10;
const RETICLE_MAX = 22;
/** The secondary's reticle, smaller: it may sit on a target already there. */
const SECONDARY_SCALE = 0.7;
/** Height of a line's start below the top of its slot card (its title). */
const SLOT_TITLE_OFFSET = 16;
/** Room between the body and the drug's frame, in pixels. */
const FRAME_PADDING = 10;

interface BodyTargetsProps {
  boardRef: RefObject<HTMLDivElement | null>;
  items: ItemsState;
  /** The slot the catalogue equips, when it is equipping one. */
  activeSpot: ItemSpot | null;
  /** Slots whose item misses prerequisites. */
  unmetSpots: ReadonlySet<ItemSpot>;
  /** A drug is active. */
  hasDrug: boolean;
  /** The drugs catalogue is open: the drug slot is the one selected. */
  isDrugSelected: boolean;
}

/** Where a secondary item points: its zone, or off the body ("orbit"). */
const secondaryPoint = (
  anchors: SilhouetteAnchors,
  zone: ReturnType<typeof getSecondaryZone>,
): BodyPoint => {
  const [, , right, bottom] = anchors.outline;
  switch (zone) {
    case 'hand':
      // The secondary slot sits in the right column: the right hand.
      return anchors.rightHand;
    case 'under':
      return [anchors.feet[0], Math.min(1, bottom + 0.035)];
    case 'orbit':
      return [right + 0.13, anchors.shoulder[1]];
    default:
      return anchors[zone];
  }
};

/**
 * A line from a slot to a reticle on the part of the body it dresses, placed
 * for the race and gender of the silhouette. A slot is targeted once it is
 * selected, even empty, and stays so while it holds an item. Cyan when
 * equipped, red when the item misses prerequisites, stronger for the
 * selected slot. The drug acts on the whole body: its line leads to a frame
 * around it. The secondary points at its item's zone (eyes, neck, hand,
 * waist, shoulder, under the feet) or off the body. Decorative: the slot
 * cards carry the information.
 */
export const BodyTargets = ({
  boardRef,
  items,
  activeSpot,
  unmetSpots,
  hasDrug,
  isDrugSelected,
}: BodyTargetsProps) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const { race, gender } = useProfileState();

  useLayoutEffect(() => {
    const board = boardRef.current;
    const svg = svgRef.current;
    if (!board || !svg) return;
    const anchors = getSilhouetteAnchors(race, gender);

    // Drawn straight into the SVG: positions come from the layout, read after
    // each render and each resize, not from React state.
    const draw = () => {
      const fill = board.querySelector('[data-silhouette-fill]');
      const fillRect = fill?.getBoundingClientRect();
      // No silhouette on screen (phones): no targets.
      if (!fillRect || fillRect.width === 0 || fillRect.height === 0) {
        svg.innerHTML = '';
        return;
      }
      const boardRect = board.getBoundingClientRect();
      const image = containBox(
        {
          left: fillRect.left - boardRect.left,
          top: fillRect.top - boardRect.top,
          width: fillRect.width,
          height: fillRect.height,
        },
        anchors.ratio,
      );

      // A reticle in proportion to the body: a small silhouette (narrow
      // board) keeps small, separate targets.
      const size = Math.min(
        RETICLE_MAX,
        Math.max(RETICLE_MIN, image.height * RETICLE_SHARE),
      );
      const dot = (x: number, y: number, r: number) =>
        `<circle class="${styles.targetDot}" cx="${x}" cy="${y}" r="${r}"/>`;
      /** The start of a line: on the card edge facing the target. */
      const startOf = (slot: Element, targetX: number) => {
        const r = slot.getBoundingClientRect();
        const centre = r.left + r.width / 2 - boardRect.left;
        return {
          x: (centre < targetX ? r.right : r.left) - boardRect.left,
          y: r.top - boardRect.top + SLOT_TITLE_OFFSET,
        };
      };
      const stateOf = (spot: ItemSpot) =>
        unmetSpots.has(spot)
          ? styles.targetUnmet
          : activeSpot === spot
            ? styles.targetActive
            : styles.targetOn;

      const parts: string[] = [];
      for (const [spot, part] of Object.entries(SLOT_BODY_PART) as [
        ItemSpot,
        NonNullable<(typeof SLOT_BODY_PART)[ItemSpot]>,
      ][]) {
        // Shown from the selection on, kept while an item is there.
        if (!items[spot] && activeSpot !== spot) continue;
        const slot = board.querySelector(`[data-spot="${spot}"]`);
        if (!slot) continue;
        // The second hand of a two-handed weapon follows the first.
        const owner: ItemSpot = isTwoHandedOffhand(items, spot)
          ? spot === 'rightArm'
            ? 'leftArm'
            : 'rightArm'
          : spot;
        const target = pointInBox(image, anchors[part]);
        const from = startOf(slot, target.x);
        parts.push(
          `<g class="${stateOf(owner)}">` +
            dot(from.x, from.y, 2.5) +
            `<path class="${styles.targetLine}" d="${leaderPath(from, target, size)}"/>` +
            `<path class="${styles.targetReticle}" d="${reticlePath(target, size)}"/>` +
            dot(target.x, target.y, size > 14 ? 2 : 1.5) +
            '</g>',
        );
      }

      // The secondary: its item's zone, a smaller reticle, along the margin.
      const secondary = items.secondary;
      const secondarySlot = board.querySelector('[data-spot="secondary"]');
      if ((secondary || activeSpot === 'secondary') && secondarySlot) {
        const zone = secondary ? getSecondaryZone(secondary) : 'orbit';
        const target = pointInBox(image, secondaryPoint(anchors, zone));
        const from = startOf(secondarySlot, target.x);
        const small = Math.max(RETICLE_MIN, size * SECONDARY_SCALE);
        parts.push(
          `<g class="${stateOf('secondary')}">` +
            dot(from.x, from.y, 2.5) +
            `<path class="${styles.targetLine}" d="${marginPath(from, target, small)}"/>` +
            `<path class="${zone === 'orbit' ? styles.targetReticleOrbit : styles.targetReticle}" d="${reticlePath(target, small)}"/>` +
            dot(target.x, target.y, 1.5) +
            '</g>',
        );
      }

      // The drug: a frame around the whole body, from its first selection.
      const drugSlot = board.querySelector('[data-spot="drug"]');
      if ((hasDrug || isDrugSelected) && drugSlot) {
        const [left, top, right, bottom] = anchors.outline;
        const frame: Box = {
          left: image.left + left * image.width - FRAME_PADDING,
          top: image.top + top * image.height - FRAME_PADDING,
          width: (right - left) * image.width + FRAME_PADDING * 2,
          height: (bottom - top) * image.height + FRAME_PADDING * 2,
        };
        const from = startOf(drugSlot, frame.left + frame.width / 2);
        // To the frame's near side, a little under its top corner.
        const towardsRight = from.x < frame.left;
        const target = {
          x: towardsRight ? frame.left : frame.left + frame.width,
          y: frame.top + Math.min(frame.width, frame.height) * 0.09,
        };
        parts.push(
          `<g class="${isDrugSelected ? styles.targetActive : styles.targetOn}">` +
            dot(from.x, from.y, 2.5) +
            `<path class="${styles.targetLine}" d="${leaderPath(from, target, 0)}"/>` +
            `<path class="${styles.targetReticle}" d="${framePath(frame)}"/>` +
            '</g>',
        );
      }

      svg.innerHTML = parts.join('');
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(board);
    return () => observer.disconnect();
  }, [
    activeSpot,
    boardRef,
    gender,
    hasDrug,
    isDrugSelected,
    items,
    race,
    unmetSpots,
  ]);

  return (
    <svg
      ref={svgRef}
      className={styles.targets}
      aria-hidden="true"
      focusable="false"
    />
  );
};
