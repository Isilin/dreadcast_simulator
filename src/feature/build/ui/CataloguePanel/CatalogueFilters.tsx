import type {
  EquipmentFilters,
  KitFilters,
} from '../../model/catalogue-filters.rules';
import {
  type CatalogueFilter,
  type CatalogueTab,
  getCatalogueTab,
  workbenchSlotLabels,
} from '../../model/workbench.types';
import { ModeTab } from '../ModeTab';
import styles from './CataloguePanel.module.css';
import { EquipmentFiltersPanel } from './EquipmentFiltersPanel';
import { KitFiltersPanel } from './KitFiltersPanel';

import { ItemSpotValue, type ItemSpot, type Stat } from '@/domain';
import { isArmSpot, type ItemsState } from '@/feature/item';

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
  onSelectCatalogueTab: (tab: CatalogueTab) => void;
  onSelectEquipmentSpot: (spot: ItemSpot) => void;
}

/** Lists searched by name; implants and titles are short lists. */
const searchLabels: Partial<Record<CatalogueFilter, string>> = {
  equipment: 'Rechercher un équipement',
  kits: 'Rechercher un kit',
  drugs: 'Rechercher une drogue',
};

/** Shorter than the label: "Rechercher un équipemen" in a narrow catalogue. */
const searchPlaceholders: Partial<Record<CatalogueFilter, string>> = {
  equipment: 'Nom de l’équipement',
  kits: 'Nom du kit',
  drugs: 'Nom de la drogue',
};

const catalogueTabs: { tab: CatalogueTab; label: string }[] = [
  { tab: 'equipment', label: 'Équipement' },
  { tab: 'drugs', label: 'Drogues' },
  { tab: 'implants', label: 'Implants' },
  { tab: 'titles', label: 'Titres' },
];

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
  onSelectCatalogueTab,
  onSelectEquipmentSpot,
}: CatalogueFiltersProps) => {
  const activeTab = getCatalogueTab(catalogueFilter);
  const isKitView = catalogueFilter === 'kits';
  const activeItem = items[activeSpot];
  const searchLabel = searchLabels[catalogueFilter];

  return (
    <div className={styles.filters}>
      {isKitView ? (
        <div className={styles.kitTab} role="tablist" aria-label="Catalogue">
          <ModeTab activeMode="kits" mode="kits" onChange={() => undefined}>
            Kits
          </ModeTab>
        </div>
      ) : (
        <div className={styles.modeTabs} role="tablist" aria-label="Catalogue">
          {catalogueTabs.map(({ tab, label }) => (
            <ModeTab
              key={tab}
              activeMode={activeTab}
              mode={tab}
              onChange={onSelectCatalogueTab}
            >
              {label}
            </ModeTab>
          ))}
        </div>
      )}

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
            placeholder={searchPlaceholders[catalogueFilter]}
          />
        </>
      ) : null}

      {isKitView ? (
        <>
          <p className={styles.catalogueContext}>
            {workbenchSlotLabels[activeSpot]}
            {activeItem ? ` · compatibles ${activeItem.name}` : ''}
          </p>
          <KitFiltersPanel
            bonusStats={kitBonusStats}
            filters={kitFilters}
            hasQuery={query !== ''}
            onChange={onKitFiltersChange}
            onQueryClear={onQueryClear}
          />
        </>
      ) : null}

      {activeTab === 'equipment' && !isKitView ? (
        <>
          {/* One line instead of three rows of seven chips: the board picks
              the slot too, this only switches it without going back there. */}
          <label className={styles.slotPicker}>
            <span className={styles.slotPickerLabel}>Emplacement</span>
            <select
              className={styles.slotSelect}
              value={activeSpot}
              onChange={(event) =>
                onSelectEquipmentSpot(event.target.value as ItemSpot)
              }
            >
              {ItemSpotValue.map((itemSpot) => (
                <option key={itemSpot} value={itemSpot}>
                  {workbenchSlotLabels[itemSpot]}
                  {items[itemSpot] ? ' · équipé' : ''}
                </option>
              ))}
            </select>
          </label>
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
