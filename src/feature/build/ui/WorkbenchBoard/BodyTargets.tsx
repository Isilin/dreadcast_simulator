import { useLayoutEffect, useRef, type RefObject } from 'react';

import {
  SLOT_BODY_PART,
  containBox,
  leaderPath,
  pointInBox,
  reticlePath,
  sideBracketsPath,
  sparklesPath,
  type Box,
} from '../../model/body-targets.rules';
import styles from './WorkbenchBoard.module.css';

import type { ItemSpot } from '@/domain';
import { isTwoHandedOffhand, type ItemsState } from '@/feature/item';
import { getSilhouetteAnchors, useProfileState } from '@/feature/profile';

/** Side of a reticle: a share of the silhouette's height, within bounds. */
const RETICLE_SHARE = 0.065;
const RETICLE_MIN = 10;
const RETICLE_MAX = 22;
/** Height of a line's start below the top of its slot card (its title). */
const SLOT_TITLE_OFFSET = 16;
/** Room between the body and the drug's sparkles, beside the head, and
 * the secondary's brackets around the body. */
const DRUG_ICON_GAP = 14;
const SECONDARY_FRAME_PADDING = 20;
/** The drug's sparkles: a little larger than a reticle. */
const DRUG_ICON_SCALE = 1.2;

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

/**
 * A line from a slot to a reticle on the part of the body it dresses, placed
 * for the race and gender of the silhouette. A slot is targeted once it is
 * selected, even empty, and stays so while it holds an item. Cyan when
 * equipped, red when the item misses prerequisites, stronger for the
 * selected slot. The drug and the secondary act on the whole character: the
 * drug's line leads to sparkles beside the head, the secondary's to side
 * brackets around the body. Decorative: the slot cards carry the
 * information.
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
    const svg = svgRef.current;
    // The board is the svg's parent. Its own ref is attached after this
    // child's layout effect on a fresh mount (back from the kits view): read
    // through it alone, the board was missing and no line was drawn.
    const board = boardRef.current ?? svg?.parentElement ?? null;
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

      // The drug and the secondary: frames around the whole body, from their
      // first selection on.
      const [left, top, right, bottom] = anchors.outline;
      const frameAround = (padding: number): Box => ({
        left: image.left + left * image.width - padding,
        top: image.top + top * image.height - padding,
        width: (right - left) * image.width + padding * 2,
        height: (bottom - top) * image.height + padding * 2,
      });
      const frameTarget = (slot: Element, frame: Box, heightShare: number) => {
        const from = startOf(slot, frame.left + frame.width / 2);
        const towardsRight = from.x < frame.left;
        return {
          from,
          to: {
            x: towardsRight ? frame.left : frame.left + frame.width,
            y: frame.top + frame.height * heightShare,
          },
        };
      };

      const drugSlot = board.querySelector('[data-spot="drug"]');
      if ((hasDrug || isDrugSelected) && drugSlot) {
        // A mark beside the head, on the near side: a frame around the whole
        // body crowded the other targets.
        const frame = frameAround(DRUG_ICON_GAP);
        const { from, to } = frameTarget(drugSlot, frame, 0.06);
        const icon = size * DRUG_ICON_SCALE;
        parts.push(
          `<g class="${isDrugSelected ? styles.targetActive : styles.targetOn}">` +
            dot(from.x, from.y, 2.5) +
            `<path class="${styles.targetLine}" d="${leaderPath(from, to, icon)}"/>` +
            `<path class="${styles.targetIcon}" d="${sparklesPath(to, icon)}"/>` +
            '</g>',
        );
      }

      const secondarySlot = board.querySelector('[data-spot="secondary"]');
      if ((items.secondary || activeSpot === 'secondary') && secondarySlot) {
        const frame = frameAround(SECONDARY_FRAME_PADDING);
        // To the near bracket, at its lower end.
        const { from, to } = frameTarget(secondarySlot, frame, 0.8);
        parts.push(
          `<g class="${stateOf('secondary')}">` +
            dot(from.x, from.y, 2.5) +
            `<path class="${styles.targetLine}" d="${leaderPath(from, to, 0)}"/>` +
            `<path class="${styles.targetReticle}" d="${sideBracketsPath(frame)}"/>` +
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
