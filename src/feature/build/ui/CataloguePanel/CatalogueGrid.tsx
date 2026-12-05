import type { CatalogueDensity } from '../../model/catalogue-density';
import {
  type CatalogueFilter,
  workbenchSlotLabels,
} from '../../model/workbench.types';
import styles from './CataloguePanel.module.css';
import { useCatalogueRoving } from './useCatalogueRoving';

import type { ItemSpot } from '@/domain';
import { CatalogueDrugModule, type Drug } from '@/feature/drug';
import { CatalogueItem, getEquippedSpot, type Item } from '@/feature/item';
import { CatalogueKitModule, canAffordKit, type Kit } from '@/feature/kit';
import type { Prerequisite } from '@/feature/prerequisite';

interface CatalogueGridProps {
  activeItem: Item | null;
  activeSpot: ItemSpot;
  catalogueCount: number;
  catalogueFilter: CatalogueFilter;
  density: CatalogueDensity;
  isCatalogueLoading: boolean;
  isCatalogueUnavailable: boolean;
  /** A card is being dragged: the arrow keys belong to the drag. */
  isDragging: boolean;
  meetsPrerequisites: (prerequisites: Prerequisite[] | undefined) => boolean;
  /** Tech left on the active item: kits costing more are refused. */
  remainingTech: number;
  selectedDrugId: string | null;
  visibleDrugs: Drug[];
  visibleItems: Item[];
  visibleKits: Kit[];
  onActivateDrug: (drug: Drug) => void;
  onAddKit: (kit: Kit) => void;
  onEquip: (item: Item) => void;
  /** Name searched in this list. */
  query: string;
  onQueryClear: () => void;
  /** Filters narrow this list. */
  hasActiveFilters: boolean;
  onFiltersReset: () => void;
}

export const CatalogueGrid = ({
  activeItem,
  activeSpot,
  catalogueCount,
  catalogueFilter,
  density,
  isCatalogueLoading,
  isCatalogueUnavailable,
  isDragging,
  meetsPrerequisites,
  remainingTech,
  selectedDrugId,
  visibleDrugs,
  visibleItems,
  visibleKits,
  onActivateDrug,
  onAddKit,
  onEquip,
  query,
  onQueryClear,
  hasActiveFilters,
  onFiltersReset,
}: CatalogueGridProps) => {
  const isKitUsable = (kit: Kit | undefined) =>
    Boolean(kit && activeItem && canAffordKit(kit.tech, remainingTech));
  const cardCount =
    catalogueFilter === 'equipment'
      ? visibleItems.length
      : catalogueFilter === 'drugs'
        ? visibleDrugs.length
        : catalogueFilter === 'kits'
          ? visibleKits.length
          : 0;
  const { gridRef, tabIndexOf, onFocus, onKeyDown } = useCatalogueRoving(
    cardCount,
    (index) => catalogueFilter !== 'kits' || isKitUsable(visibleKits[index]),
    isDragging,
  );

  return (
    // The focus and the arrow keys bubble up from the cards (buttons).
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      ref={gridRef}
      className={styles.grid}
      data-density={density}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
    >
      {catalogueFilter === 'equipment'
        ? visibleItems.map((item, index) => (
            <CatalogueItem
              key={item.id}
              item={item}
              // A two-handed weapon picked for the right hand goes to the left:
              // say so before the click, not after.
              spotLabel={workbenchSlotLabels[getEquippedSpot(activeSpot, item)]}
              prerequisitesMet={meetsPrerequisites(item.prerequisites)}
              tabIndex={tabIndexOf(index)}
              rovingIndex={index}
              isEquipped={activeItem?.id === item.id}
              equippedItem={activeItem}
              onEquip={onEquip}
            />
          ))
        : null}
      {catalogueFilter === 'drugs'
        ? visibleDrugs.map((drug, index) => (
            <CatalogueDrugModule
              key={drug.id}
              drug={drug}
              isActive={selectedDrugId === drug.id}
              tabIndex={tabIndexOf(index)}
              rovingIndex={index}
              onActivate={() => onActivateDrug(drug)}
            />
          ))
        : null}
      {catalogueFilter === 'kits'
        ? visibleKits.map((kit, index) => (
            <CatalogueKitModule
              key={kit.id}
              kit={kit}
              onAdd={() => onAddKit(kit)}
              disabled={!activeItem}
              remainingTech={remainingTech}
              prerequisitesMet={meetsPrerequisites(kit.prerequisites)}
              tabIndex={tabIndexOf(index)}
              rovingIndex={index}
            />
          ))
        : null}
      {isCatalogueLoading ? (
        <p className={styles.emptyState}>Chargement du catalogue...</p>
      ) : null}
      {isCatalogueUnavailable ? (
        <p className={styles.error} role="alert">
          Catalogue indisponible. Réessayez après le rétablissement du service
          de données.
        </p>
      ) : null}
      {!isCatalogueLoading &&
      !isCatalogueUnavailable &&
      catalogueCount === 0 ? (
        // Names what emptied the list, with the way back.
        <div className={styles.emptyState}>
          <p>
            {query
              ? `Aucun élément ne correspond à « ${query.trim()} »${hasActiveFilters ? ' avec ces filtres' : ''}.`
              : hasActiveFilters
                ? 'Aucun élément ne correspond à ces filtres.'
                : 'Aucun élément pour cet emplacement.'}
          </p>
          {query || hasActiveFilters ? (
            <div className={styles.emptyActions}>
              {query ? (
                <button
                  type="button"
                  className={styles.emptyAction}
                  onClick={onQueryClear}
                >
                  Effacer la recherche
                </button>
              ) : null}
              {hasActiveFilters ? (
                <button
                  type="button"
                  className={styles.emptyAction}
                  onClick={onFiltersReset}
                >
                  Retirer les filtres
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
