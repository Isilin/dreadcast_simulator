import { useMemo, useState } from 'react';

import {
  EMPTY_EQUIPMENT_FILTERS,
  EMPTY_KIT_FILTERS,
  getBonusStats,
} from '../../model/catalogue-filters.rules';
import { CATALOGUE_ELEMENT_ID } from '../../model/stacked-layout';
import {
  type CatalogueFilter,
  type CatalogueTab,
} from '../../model/workbench.types';
import { CatalogueFilters } from './CatalogueFilters';
import { CatalogueGrid } from './CatalogueGrid';
import styles from './CataloguePanel.module.css';
import { useCatalogueResults } from './useCatalogueResults';

import type { ItemSpot } from '@/domain';
import type { Drug } from '@/feature/drug';
import { ImplantsPanel } from '@/feature/implant';
import type { Item, ItemsState } from '@/feature/item';
import type { Kit, KitSelection } from '@/feature/kit';
import { TitlesPanel } from '@/feature/title';

interface CataloguePanelProps {
  allItems: Item[] | undefined;
  allKits: Kit[] | undefined;
  allDrugs: Drug[];
  hasItemsError: boolean;
  hasKitsError: boolean;
  hasDrugsError: boolean;
  areItemsLoading: boolean;
  areKitsLoading: boolean;
  areDrugsLoading: boolean;
  items: ItemsState;
  /** Kits installed on the active slot. */
  kits: KitSelection[];
  selectedDrugId: string | null;
  activeItem: Item | null;
  activeSpot: ItemSpot;
  catalogueFilter: CatalogueFilter;
  onSelectCatalogueTab: (tab: CatalogueTab) => void;
  onSelectEquipmentSpot: (spot: ItemSpot) => void;
  onEquip: (item: Item) => void;
  onActivateDrug: (drug: Drug) => void;
  onAddKit: (kit: Kit) => void;
  /** A card is being dragged: the arrow keys belong to the drag. */
  isDragging: boolean;
}

export const CataloguePanel = ({
  allItems,
  allKits,
  allDrugs,
  hasItemsError,
  hasKitsError,
  hasDrugsError,
  areItemsLoading,
  areKitsLoading,
  areDrugsLoading,
  items,
  kits,
  selectedDrugId,
  activeItem,
  activeSpot,
  catalogueFilter,
  onSelectCatalogueTab,
  onSelectEquipmentSpot,
  onEquip,
  onActivateDrug,
  onAddKit,
  isDragging,
}: CataloguePanelProps) => {
  const [query, setQuery] = useState('');
  const [equipmentFilters, setEquipmentFilters] = useState(
    EMPTY_EQUIPMENT_FILTERS,
  );
  const [kitFilters, setKitFilters] = useState(EMPTY_KIT_FILTERS);
  const bonusStats = useMemo(() => getBonusStats(allItems ?? []), [allItems]);
  const kitBonusStats = useMemo(() => getBonusStats(allKits ?? []), [allKits]);
  const {
    visibleItems,
    visibleKits,
    visibleDrugs,
    catalogueCount,
    isCatalogueLoading,
    isCatalogueUnavailable,
    meetsPrerequisites,
    remainingTech,
  } = useCatalogueResults({
    allItems,
    allKits,
    allDrugs,
    kits,
    activeItem,
    activeSpot,
    catalogueFilter,
    query,
    equipmentFilters,
    kitFilters,
    areItemsLoading,
    areKitsLoading,
    areDrugsLoading,
    hasItemsError,
    hasKitsError,
    hasDrugsError,
  });
  // Implants and titles keep their own summary (installed, unlocked).
  const isListPanel =
    catalogueFilter === 'implants' || catalogueFilter === 'titles';

  return (
    <aside
      id={CATALOGUE_ELEMENT_ID}
      className={styles.catalogue}
      aria-label="Catalogue du build"
    >
      <div className={styles.panelHeader}>
        <div>
          <p className={styles.eyebrow}>Inventaire disponible</p>
          <h1>Catalogue</h1>
        </div>
        {isListPanel ? null : (
          <span className={styles.counter} aria-live="polite">
            {catalogueCount} éléments
          </span>
        )}
      </div>

      <CatalogueFilters
        activeSpot={activeSpot}
        bonusStats={bonusStats}
        catalogueFilter={catalogueFilter}
        equipmentFilters={equipmentFilters}
        items={items}
        kitBonusStats={kitBonusStats}
        kitFilters={kitFilters}
        query={query}
        onEquipmentFiltersChange={setEquipmentFilters}
        onKitFiltersChange={setKitFilters}
        onQueryChange={setQuery}
        onSelectCatalogueTab={onSelectCatalogueTab}
        onSelectEquipmentSpot={onSelectEquipmentSpot}
      />
      {catalogueFilter === 'implants' ? (
        <div className={styles.listPanel}>
          <ImplantsPanel />
        </div>
      ) : null}
      {catalogueFilter === 'titles' ? (
        <div className={styles.listPanel}>
          <TitlesPanel />
        </div>
      ) : null}
      {isListPanel ? null : (
        <CatalogueGrid
          activeItem={activeItem}
          activeSpot={activeSpot}
          catalogueCount={catalogueCount}
          catalogueFilter={catalogueFilter}
          isCatalogueLoading={isCatalogueLoading}
          isCatalogueUnavailable={isCatalogueUnavailable}
          meetsPrerequisites={meetsPrerequisites}
          remainingTech={remainingTech}
          selectedDrugId={selectedDrugId}
          visibleDrugs={visibleDrugs}
          visibleItems={visibleItems}
          visibleKits={visibleKits}
          onActivateDrug={onActivateDrug}
          onAddKit={onAddKit}
          isDragging={isDragging}
          onEquip={onEquip}
        />
      )}
    </aside>
  );
};
