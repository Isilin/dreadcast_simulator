import { useDraggable, type Data } from '@dnd-kit/core';
import type { ReactNode } from 'react';

import { GripIcon } from '../Icon';
import styles from './CatalogueModule.module.css';

interface CatalogueModuleProps {
  id: string;
  dragData: Data;
  name: string;
  /** Line under the name; left out when there is nothing to add. */
  detail?: string;
  /** Visual shown above the name. */
  image?: string;
  /** Extra content under the detail line (e.g. stat effects). */
  children?: ReactNode;
  /**
   * Warning shown over the top-left corner, outside the draggable button, and
   * outlines the card in red.
   */
  alert?: ReactNode;
  /**
   * Why the card cannot be used, shown in it at full strength while the rest
   * dims (the card is disabled).
   */
  note?: string;
  /** Longer explanation on hover. */
  title?: string;
  /**
   * Cannot be used now. The card stays in the Tab order and the arrow keys
   * reach it, its note read with its name: a disabled button said nothing.
   */
  disabled?: boolean;
  /** Short mark over the card, e.g. "Posé ×2" for a kit already installed. */
  badge?: string;
  /** Roving focus of the catalogue grid: 0 for the one stop, -1 otherwise. */
  tabIndex?: number;
  /** Position in the grid, for the arrow keys. */
  rovingIndex?: number;
  onClick: () => void;
}

/** Catalogue card that can be clicked or dragged as a whole. */
export const CatalogueModule = ({
  id,
  dragData,
  name,
  detail,
  image,
  children,
  alert,
  note,
  title,
  disabled = false,
  badge,
  tabIndex,
  rovingIndex,
  onClick,
}: CatalogueModuleProps) => {
  // Pointer drag only: Enter or Space clicks (see CatalogueItem).
  const { listeners, setNodeRef, isDragging } = useDraggable({
    id,
    data: dragData,
    disabled,
  });

  return (
    <article
      className={styles.module}
      data-dragging={isDragging}
      data-alert={Boolean(alert)}
      title={title}
    >
      <button
        ref={setNodeRef}
        type="button"
        className={styles.select}
        data-with-visual={Boolean(image)}
        data-noted={Boolean(note)}
        onClick={disabled ? undefined : onClick}
        aria-disabled={disabled || undefined}
        {...listeners}
        tabIndex={tabIndex}
        data-catalogue-index={rovingIndex}
      >
        {disabled ? null : (
          <span className={styles.grip} aria-hidden="true">
            <GripIcon />
          </span>
        )}
        {image ? (
          <img
            className={styles.visual}
            src={image}
            alt=""
            loading="lazy"
            onLoad={(event) => {
              event.currentTarget.dataset.loaded = 'true';
            }}
          />
        ) : null}
        <span className={styles.nameRow}>
          <span className={styles.name}>{name}</span>
          {badge ? <span className={styles.badge}>{badge}</span> : null}
        </span>
        {detail ? <small className={styles.detail}>{detail}</small> : null}
        {note ? <small className={styles.note}>{note}</small> : null}
        {children}
      </button>
      {alert ? <div className={styles.alert}>{alert}</div> : null}
    </article>
  );
};
