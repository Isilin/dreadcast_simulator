import { Tabs } from '@base-ui/react/tabs';
import { useMemo, useState } from 'react';

import { useCatalogueDensity } from '../../model/catalogue-density';
import {
  countActiveEquipmentFilters,
  countActiveKitFilters,
  EMPTY_EQUIPMENT_FILTERS,
  EMPTY_KIT_FILTERS,
  getBonusStats,
} from '../../model/catalogue-filters.rules';
import { CATALOGUE_ELEMENT_ID } from '../../model/stacked-layout';
import {
  type CatalogueFilter,
  type CatalogueTab,
  getCatalogueTab,
  workbenchSlotLabels,
} from '../../model/workbench.types';
import { ModeTab } from '../ModeTab';
import { CatalogueFilters } from './CatalogueFilters';
import { CatalogueGrid } from './CatalogueGrid';
import styles from './CataloguePanel.module.css';
import { useCatalogueResults } from './useCatalogueResults';

import type { ItemSpot } from '@/domain';
import { formatStatChange } from '@/domain';
import type { Drug } from '@/feature/drug';
import { ImplantsPanel } from '@/feature/implant';
import { isArmSpot, type Item, type ItemsState } from '@/feature/item';
import type { Kit, KitSelection } from '@/feature/kit';
import type { EditImpact } from '@/feature/stats';
import { TitlesPanel, useTitlesAvailable } from '@/feature/title';
import { GridIcon, ListIcon } from '@/ui/Icon';
import { countOf } from '@/utils/french';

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
  /** What the last item or drug changed, shown in the phone's sticky bar. */
  editImpact?: EditImpact | null;
  /** A card is being dragged: the arrow keys belong to the drag. */
  isDragging: boolean;
  /** Nothing equipped yet: phones say how to start above the list. */
  isBuildEmpty?: boolean;
  /** Back from the kits of a slot to its equipment. */
  onKitClose: () => void;
  /** Out of view: phones show one panel at a time. */
  hidden?: boolean;
}

const catalogueTabs: { tab: CatalogueTab; label: string }[] = [
  { tab: 'equipment', label: 'Équipement' },
  { tab: 'drugs', label: 'Drogues' },
  { tab: 'implants', label: 'Implants' },
  { tab: 'titles', label: 'Titres' },
];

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
  editImpact = null,
  isDragging,
  isBuildEmpty = false,
  onKitClose,
  hidden = false,
}: CataloguePanelProps) => {
  // One search per list: a name typed among the items found no drug, and
  // the empty drug list gave no way out.
  const [queries, setQueries] = useState<
    Partial<Record<CatalogueFilter, string>>
  >({});
  const query = queries[catalogueFilter] ?? '';
  const setQuery = (value: string) =>
    setQueries((current) => ({ ...current, [catalogueFilter]: value }));
  const clearQuery = () => setQuery('');
  const [equipmentFilters, setEquipmentFilters] = useState(
    EMPTY_EQUIPMENT_FILTERS,
  );
  const [kitFilters, setKitFilters] = useState(EMPTY_KIT_FILTERS);
  const [density, setDensity] = useCatalogueDensity();
  const bonusStats = useMemo(() => getBonusStats(allItems ?? []), [allItems]);
  const kitBonusStats = useMemo(() => getBonusStats(allKits ?? []), [allKits]);
  const {
    visibleItems,
    visibleKits,
    visibleDrugs,
    catalogueCount,
    matchesElsewhere,
    isQueryStale,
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
  // What narrows the list on screen, for the way out of an empty one.
  const hasActiveFilters =
    catalogueFilter === 'equipment'
      ? countActiveEquipmentFilters(equipmentFilters, isArmSpot(activeSpot)) > 0
      : catalogueFilter === 'kits'
        ? countActiveKitFilters(kitFilters) > 0
        : false;
  const resetFilters = () => {
    if (catalogueFilter === 'equipment')
      setEquipmentFilters(EMPTY_EQUIPMENT_FILTERS);
    if (catalogueFilter === 'kits') setKitFilters(EMPTY_KIT_FILTERS);
  };
  // Implants and titles keep their own summary (installed, unlocked).
  const isListPanel =
    catalogueFilter === 'implants' || catalogueFilter === 'titles';
  const activeTab = getCatalogueTab(catalogueFilter);
  // No title in the catalogue: no tab for an empty list.
  const hasTitles = useTitlesAvailable();
  const tabs = catalogueTabs.filter(
    ({ tab }) => tab !== 'titles' || hasTitles || activeTab === 'titles',
  );
  // The last edit, while the list still targets the same slot (or the drug).
  const impact =
    editImpact &&
    ((catalogueFilter === 'equipment' && editImpact.target === activeSpot) ||
      (catalogueFilter === 'drugs' && editImpact.target === 'drug'))
      ? editImpact
      : null;

  // Pictures to recognise an item, a line each to compare many. In the
  // header beside the panel; in the sticky bar on a phone.
  const densityToggle = (
    <div className={styles.density} role="group" aria-label="Affichage">
      <button
        type="button"
        className={styles.densityButton}
        aria-pressed={density === 'grid'}
        aria-label="Afficher en grille"
        title="Grille"
        onClick={() => setDensity('grid')}
      >
        <GridIcon />
      </button>
      <button
        type="button"
        className={styles.densityButton}
        aria-pressed={density === 'list'}
        aria-label="Afficher en liste"
        title="Liste"
        onClick={() => setDensity('list')}
      >
        <ListIcon />
      </button>
    </div>
  );

  return (
    <aside
      id={CATALOGUE_ELEMENT_ID}
      className={styles.catalogue}
      aria-label="Catalogue du build"
      hidden={hidden}
    >
      <div className={styles.panelHeader}>
        <div>
          <p className={styles.eyebrow}>Inventaire disponible</p>
          <h2>Catalogue</h2>
        </div>
        {isListPanel ? null : (
          <div className={styles.headerTools}>
            <span className={styles.counter} aria-live="polite">
              {countOf(catalogueCount, 'élément')}
            </span>
            {densityToggle}
          </div>
        )}
      </div>

      <Tabs.Root
        value={activeTab}
        onValueChange={(tab) => onSelectCatalogueTab(tab as CatalogueTab)}
        className={styles.tabsRoot}
      >
        <Tabs.List className={styles.modeTabs} aria-label="Catalogue">
          {tabs.map(({ tab, label }) => (
            <ModeTab
              key={tab}
              mode={tab}
              // From the kits of a slot, its tab leads back to its equipment.
              onClick={
                tab === 'equipment' && catalogueFilter === 'kits'
                  ? onKitClose
                  : undefined
              }
            >
              {label}
            </ModeTab>
          ))}
        </Tabs.List>
        {/* The content of the selected tab: search, filters and list. */}
        <Tabs.Panel value={activeTab} className={styles.tabPanel} tabIndex={-1}>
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
            onQueryClear={clearQuery}
            onSelectEquipmentSpot={onSelectEquipmentSpot}
            onKitClose={onKitClose}
          />
          {/* Phones: the board, and its own start hint, are below the whole
          list. Said here instead, where the first item is picked. */}
          {isBuildEmpty && catalogueFilter === 'equipment' ? (
            <p className={styles.startHint}>
              <strong>Pour commencer</strong>, choisissez l’emplacement, puis un
              équipement : la barre ci-dessous montre ce qu’il change.
            </p>
          ) : null}
          {/* Phones: the board is another view. The bar keeps what the list is
          for (and the tech left for kits) in view, and what the last pick
          changed. Hidden when both sit side by side, and for implants and
          titles, which keep their own summary. */}
          {isListPanel ? null : (
            <div className={styles.stackedBar}>
              {impact ? (
                <span className={styles.impact}>
                  <span className={styles.impactLabel}>{impact.label}</span>
                  {impact.entries.length > 0 ? (
                    <span className={styles.impactDeltas}>
                      {impact.entries.map(
                        ({ stat, shortLabel, fullLabel, delta }) => (
                          <span
                            key={stat}
                            className={styles.impactDelta}
                            data-sign={delta > 0 ? 'positive' : 'negative'}
                          >
                            <abbr title={fullLabel}>{shortLabel}</abbr>{' '}
                            {formatStatChange(stat, delta)}
                          </span>
                        ),
                      )}
                      {impact.changedCount > impact.entries.length ? (
                        <span className={styles.impactMore}>
                          +{impact.changedCount - impact.entries.length}
                          <span className="visuallyHidden">
                            {' '}
                            autres statistiques
                          </span>
                        </span>
                      ) : null}
                    </span>
                  ) : (
                    <span className={styles.impactMore}>
                      Aucune statistique ne change
                    </span>
                  )}
                </span>
              ) : (
                <span className={styles.stackedContext}>
                  {catalogueFilter === 'kits' && activeItem ? (
                    <>
                      Tech restante{' '}
                      <strong data-over={remainingTech < 0 || undefined}>
                        {remainingTech}
                      </strong>{' '}
                      / {activeItem.tech}
                    </>
                  ) : catalogueFilter === 'drugs' ? (
                    'Emplacement drogue'
                  ) : (
                    <>
                      {workbenchSlotLabels[activeSpot]}
                      <span className={styles.stackedCount}>
                        {' '}
                        · {catalogueCount}
                      </span>
                    </>
                  )}
                </span>
              )}
              {densityToggle}
            </div>
          )}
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
              density={density}
              isCatalogueLoading={isCatalogueLoading}
              isCatalogueUnavailable={isCatalogueUnavailable}
              meetsPrerequisites={meetsPrerequisites}
              remainingTech={remainingTech}
              installedKits={kits}
              selectedDrugId={selectedDrugId}
              visibleDrugs={visibleDrugs}
              visibleItems={visibleItems}
              visibleKits={visibleKits}
              onActivateDrug={onActivateDrug}
              onAddKit={onAddKit}
              isDragging={isDragging}
              onEquip={onEquip}
              query={query}
              onQueryClear={clearQuery}
              hasActiveFilters={hasActiveFilters}
              onFiltersReset={resetFilters}
              matchesElsewhere={matchesElsewhere}
              isQueryStale={isQueryStale}
              onSelectSpot={onSelectEquipmentSpot}
            />
          )}
        </Tabs.Panel>
      </Tabs.Root>
    </aside>
  );
};
