import type { StackedView } from '../../model/stacked-layout';
import styles from './StackedViewNav.module.css';

interface StackedViewNavProps {
  view: StackedView;
  onChange: (view: StackedView) => void;
  /** Slots holding an item, out of `slotCount`. */
  equippedCount: number;
  slotCount: number;
}

const views: { view: StackedView; label: string }[] = [
  { view: 'catalogue', label: 'Catalogue' },
  { view: 'board', label: 'Poste' },
  { view: 'stats', label: 'Stats' },
];

/**
 * Phones: one panel of the workbench at a time, switched from the bottom of
 * the screen, where the thumb is. The board was a long scroll below the
 * whole catalogue.
 */
export const StackedViewNav = ({
  view,
  onChange,
  equippedCount,
  slotCount,
}: StackedViewNavProps) => (
  <nav className={styles.nav} aria-label="Vues de l’atelier">
    {views.map((entry) => (
      <button
        key={entry.view}
        type="button"
        className={styles.view}
        aria-pressed={view === entry.view}
        onClick={() => onChange(entry.view)}
      >
        {entry.label}
        {entry.view === 'board' ? (
          <span className={styles.count}>
            {equippedCount}/{slotCount}
            <span className="visuallyHidden"> emplacements équipés</span>
          </span>
        ) : null}
      </button>
    ))}
  </nav>
);
