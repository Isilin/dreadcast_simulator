import { useLayoutEffect, useRef, type RefObject } from 'react';

import {
  SLOT_BODY_PART,
  containBox,
  leaderPath,
  pointInBox,
  reticlePath,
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

interface BodyTargetsProps {
  boardRef: RefObject<HTMLDivElement | null>;
  items: ItemsState;
  /** The slot the catalogue equips, when it is equipping one. */
  activeSpot: ItemSpot | null;
  /** Slots whose item misses prerequisites. */
  unmetSpots: ReadonlySet<ItemSpot>;
}

/**
 * A line from a slot to a reticle on the part of the body it dresses, placed
 * for the race and gender of the silhouette. A slot is targeted once it is
 * selected, even empty, and stays so while it holds an item. Cyan when
 * equipped, red when the item misses prerequisites, stronger for the
 * selected slot. Decorative: the slot cards carry the information.
 */
export const BodyTargets = ({
  boardRef,
  items,
  activeSpot,
  unmetSpots,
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
        const state = unmetSpots.has(owner)
          ? styles.targetUnmet
          : activeSpot === owner
            ? styles.targetActive
            : styles.targetOn;

        const slotRect = slot.getBoundingClientRect();
        const target = pointInBox(image, anchors[part]);
        const slotCentre = slotRect.left + slotRect.width / 2 - boardRect.left;
        const from = {
          x:
            (slotCentre < target.x ? slotRect.right : slotRect.left) -
            boardRect.left,
          y: slotRect.top - boardRect.top + SLOT_TITLE_OFFSET,
        };
        parts.push(
          `<g class="${state}">` +
            `<circle class="${styles.targetDot}" cx="${from.x}" cy="${from.y}" r="2.5"/>` +
            `<path class="${styles.targetLine}" d="${leaderPath(from, target, size)}"/>` +
            `<path class="${styles.targetReticle}" d="${reticlePath(target, size)}"/>` +
            `<circle class="${styles.targetDot}" cx="${target.x}" cy="${target.y}" r="${size > 14 ? 2 : 1.5}"/>` +
            '</g>',
        );
      }
      svg.innerHTML = parts.join('');
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(board);
    return () => observer.disconnect();
  }, [activeSpot, boardRef, gender, items, race, unmetSpots]);

  return (
    <svg
      ref={svgRef}
      className={styles.targets}
      aria-hidden="true"
      focusable="false"
    />
  );
};
