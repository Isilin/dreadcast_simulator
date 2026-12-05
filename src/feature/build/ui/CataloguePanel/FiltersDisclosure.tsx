import { useId, useState, type ReactNode } from 'react';

import styles from './CataloguePanel.module.css';

import { ChevronRightIcon } from '@/ui/Icon';

interface FiltersDisclosureProps {
  activeCount: number;
  /** A name is searched: something to reset even with no filter on. */
  hasQuery?: boolean;
  onReset: () => void;
  /** Always in sight, next to the toggle (the sort of the results). */
  barExtra?: ReactNode;
  children: ReactNode;
}

/** Collapsible "Filtres (n)" panel of a catalogue, with a reset button. */
export const FiltersDisclosure = ({
  activeCount,
  hasQuery = false,
  onReset,
  barExtra,
  children,
}: FiltersDisclosureProps) => {
  const panelId = useId();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className={styles.filtersDisclosure}>
      <div className={styles.filtersBar}>
        <button
          type="button"
          className={styles.filtersToggle}
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => setIsOpen((open) => !open)}
        >
          <ChevronRightIcon
            aria-hidden="true"
            className="disclosureChevron"
            data-open={isOpen}
          />
          Filtres{activeCount > 0 ? ` (${activeCount})` : ''}
        </button>
        {barExtra}
        {/* Only when there is something to reset: greyed out, it read as
            broken and took the room of the sort. */}
        {activeCount > 0 || hasQuery ? (
          <button
            type="button"
            className={styles.filtersReset}
            onClick={onReset}
          >
            Réinitialiser
          </button>
        ) : null}
      </div>

      {isOpen ? (
        <div id={panelId} className={styles.filtersPanel}>
          {children}
        </div>
      ) : null}
    </div>
  );
};
