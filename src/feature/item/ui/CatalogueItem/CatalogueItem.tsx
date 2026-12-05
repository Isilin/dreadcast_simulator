import { useDraggable } from '@dnd-kit/core';

import type { Item } from '../../model/item.types';
import styles from './CatalogueItem.module.css';

import {
  PrerequisiteSummary,
  PrerequisiteWarning,
} from '@/feature/prerequisite';
import { GripIcon } from '@/ui/Icon';
import { StatEffects } from '@/ui/StatEffects';
import { diffStatModifiers, sumStatModifiers } from '@/utils/stats';

interface CatalogueItemProps {
  item: Item;
  spotLabel: string;
  /** False shows a red warning with the missing prerequisites. */
  prerequisitesMet?: boolean;
  /** Roving focus of the catalogue grid: 0 for the one stop, -1 otherwise. */
  tabIndex?: number;
  /** Position in the grid, for the arrow keys. */
  rovingIndex?: number;
  /** Already on the slot the click would equip it on. */
  isEquipped?: boolean;
  /** Item on that slot now: hovering or focusing shows what would change. */
  equippedItem?: Item | null;
  onEquip: (item: Item) => void;
}

export const CatalogueItem = ({
  item,
  spotLabel,
  prerequisitesMet = true,
  tabIndex,
  rovingIndex,
  isEquipped = false,
  equippedItem = null,
  onEquip,
}: CatalogueItemProps) => {
  const changes =
    !isEquipped && equippedItem
      ? diffStatModifiers(item.effects ?? [], equippedItem.effects ?? [])
      : [];
  // Pointer drag only: by keyboard, Enter or Space is a plain click that
  // equips the item on the selected slot, so dnd-kit's attributes (a
  // "draggable" role description and space-to-pick-up instructions) would lie.
  const { listeners, setNodeRef, isDragging } = useDraggable({
    id: `item-${item.id}`,
    data: { kind: 'item', item },
  });

  return (
    <article
      className={styles.item}
      data-dragging={isDragging}
      data-prerequisites-unmet={!prerequisitesMet}
      data-equipped={isEquipped || undefined}
    >
      <button
        ref={setNodeRef}
        type="button"
        className={styles.select}
        onClick={() => onEquip(item)}
        {...listeners}
        tabIndex={tabIndex}
        data-catalogue-index={rovingIndex}
      >
        <span className={styles.grip} aria-hidden="true">
          <GripIcon />
        </span>
        <img
          src={item.image}
          alt=""
          loading="lazy"
          onLoad={(event) => {
            event.currentTarget.dataset.loaded = 'true';
          }}
        />
        {/* The mark sits on the picture of a card, after the name in a
            list row: never over the name. */}
        <span className={styles.nameRow}>
          <span className={styles.name}>{item.name}</span>
          {isEquipped ? <span className={styles.equipped}>Équipé</span> : null}
        </span>
        <span className={styles.meta}>
          {/* Pieces that wrap whole: never "Tech 300 ·" alone on a line. */}
          <span>Tech {item.tech}</span>
          <span>Intégrité {item.integrity}</span>
          {/* Said before the click: it takes both hands, and whatever the
              other one held. */}
          {(item.hands ?? 1) > 1 ? (
            <span className={styles.hands}>2 mains</span>
          ) : null}
        </span>
        <StatEffects effects={sumStatModifiers(item.effects ?? [])} inline />
        {prerequisitesMet ? null : (
          <PrerequisiteSummary prerequisites={item.prerequisites} />
        )}
        {equippedItem && !isEquipped ? (
          // The difference with the item it would replace: on hover or focus
          // for a card, always in a list row and on a touch screen.
          <span className={styles.compare}>
            <span className={styles.compareLabel}>
              Au lieu de {equippedItem.name}
              {changes.length > 0 ? null : ' : mêmes bonus'}
            </span>
            {changes.length > 0 ? (
              <StatEffects effects={changes} inline variant="delta" />
            ) : null}
          </span>
        ) : null}
        {/* Said, not shown: a native tooltip covered the comparison. */}
        <span className="visuallyHidden"> · Équiper sur {spotLabel}</span>
      </button>
      {prerequisitesMet ? null : (
        <PrerequisiteWarning
          prerequisites={item.prerequisites}
          className={styles.prerequisites}
          tabIndex={-1}
        />
      )}
    </article>
  );
};
