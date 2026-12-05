import type {
  EquipmentFilters,
  KitFilters,
} from '../../model/catalogue-filters.rules';
import {
  boardSlotOrder,
  type CatalogueFilter,
  getNextSlot,
  workbenchSlotLabels,
} from '../../model/workbench.types';
import styles from './CataloguePanel.module.css';
import { EquipmentFiltersPanel } from './EquipmentFiltersPanel';
import { KitFiltersPanel } from './KitFiltersPanel';

import type { ItemSpot, Stat } from '@/domain';
import { isArmSpot, type ItemsState } from '@/feature/item';
import { ArrowLeftIcon } from '@/ui/Icon';

interface CatalogueFiltersProps {
  activeSpot: ItemSpot;
  bonusStats: Stat[];
  catalogueFilter: CatalogueFilter;
  equipmentFilters: EquipmentFilters;
  items: ItemsState;
  kitBonusStats: Stat[];
  kitFilters: KitFilters;
  query: string;
  onEquipmentFiltersChange: (filters: EquipmentFilters) => void;
  onKitFiltersChange: (filters: KitFilters) => void;
  onQueryChange: (query: string) => void;
  onQueryClear: () => void;
  onSelectEquipmentSpot: (spot: ItemSpot) => void;
  /** Back from the kits of a slot to its equipment. */
  onKitClose: () => void;
}

/** Lists searched by name; implants and titles are short lists. */
const searchLabels: Partial<Record<CatalogueFilter, string>> = {
  equipment: 'Rechercher un équipement',
  kits: 'Rechercher un kit',
  drugs: 'Rechercher une drogue',
};

/**
 * Shorter than the label, and says what the search covers: the equipment
 * of the slot picked, not the whole catalogue.
 */
const getSearchPlaceholder = (
  filter: CatalogueFilter,
  spot: ItemSpot,
): string | undefined => {
  if (filter === 'equipment')
    return `Chercher pour ${workbenchSlotLabels[spot]}`;
  if (filter === 'kits') return 'Nom du kit';
  if (filter === 'drugs') return 'Nom de la drogue';
  return undefined;
};

export const CatalogueFilters = ({
  activeSpot,
  bonusStats,
  catalogueFilter,
  equipmentFilters,
  items,
  kitBonusStats,
  kitFilters,
  query,
  onEquipmentFiltersChange,
  onKitFiltersChange,
  onQueryChange,
  onQueryClear,
  onSelectEquipmentSpot,
  onKitClose,
}: CatalogueFiltersProps) => {
  const isKitView = catalogueFilter === 'kits';
  const activeItem = items[activeSpot];
  const searchLabel = searchLabels[catalogueFilter];

  return (
    <div className={styles.filters}>
      {/* The kits of one slot: what they go on, and the way back to its
          equipment, at the top of the list and not under it. */}
      {isKitView ? (
        <div className={styles.kitHeader}>
          <button type="button" className={styles.kitBack} onClick={onKitClose}>
            <ArrowLeftIcon />
            Équipements
          </button>
          <p className={styles.catalogueContext}>
            Kits · {workbenchSlotLabels[activeSpot]}
            {activeItem ? ` · ${activeItem.name}` : ''}
          </p>
        </div>
      ) : null}

      {searchLabel ? (
        <>
          <label className="visuallyHidden" htmlFor="item-catalogue-search">
            {searchLabel}
          </label>
          <input
            id="item-catalogue-search"
            type="search"
            className={styles.search}
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={getSearchPlaceholder(catalogueFilter, activeSpot)}
          />
        </>
      ) : null}

      {isKitView ? (
        <>
          <KitFiltersPanel
            bonusStats={kitBonusStats}
            filters={kitFilters}
            hasQuery={query !== ''}
            onChange={onKitFiltersChange}
            onQueryClear={onQueryClear}
          />
        </>
      ) : null}

      {catalogueFilter === 'equipment' ? (
        <>
          {/* One line instead of three rows of seven chips: the board picks
              the slot too, this only switches it without going back there. */}
          <div className={styles.slotRow}>
            <label className={styles.slotPicker}>
              <span className={styles.slotPickerLabel}>Emplacement</span>
              <select
                className={styles.slotSelect}
                value={activeSpot}
                onChange={(event) =>
                  onSelectEquipmentSpot(event.target.value as ItemSpot)
                }
              >
                {boardSlotOrder.map((itemSpot) => (
                  <option key={itemSpot} value={itemSpot}>
                    {workbenchSlotLabels[itemSpot]}
                    {items[itemSpot] ? ' · équipé' : ''}
                  </option>
                ))}
              </select>
            </label>
            {/* Slot after slot, without going back to the board. */}
            <button
              type="button"
              className={styles.nextSlot}
              onClick={() => onSelectEquipmentSpot(getNextSlot(activeSpot))}
              aria-label={`Emplacement suivant : ${workbenchSlotLabels[getNextSlot(activeSpot)]}`}
            >
              Suivant
            </button>
          </div>
          <EquipmentFiltersPanel
            bonusStats={bonusStats}
            filters={equipmentFilters}
            hasQuery={query !== ''}
            isArmSpot={isArmSpot(activeSpot)}
            onChange={onEquipmentFiltersChange}
            onQueryClear={onQueryClear}
          />
        </>
      ) : null}
    </div>
  );
};
