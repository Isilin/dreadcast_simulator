import { useMemo, useState } from 'react';

import { useCatalogueDensity } from '../../model/catalogue-density';
import {
  countActiveEquipmentFilters,
  countActiveKitFilters,
  EMPTY_EQUIPMENT_FILTERS,
  EMPTY_KIT_FILTERS,
  getBonusStats,
} from '../../model/catalogue-filters.rules';
import {
  CATALOGUE_ELEMENT_ID,
  getSlotElement,
  revealInStackedLayout,
} from '../../model/stacked-layout';
import {
  type CatalogueFilter,
  type CatalogueTab,
  workbenchSlotLabels,
} from '../../model/workbench.types';
import { CatalogueFilters } from './CatalogueFilters';
import { CatalogueGrid } from './CatalogueGrid';
import styles from './CataloguePanel.module.css';
import { useCatalogueResults } from './useCatalogueResults';

import type { ItemSpot } from '@/domain';
import type { Drug } from '@/feature/drug';
import { ImplantsPanel } from '@/feature/implant';
import { isArmSpot, type Item, type ItemsState } from '@/feature/item';
import type { Kit, KitSelection } from '@/feature/kit';
import { formatBonus, type EditImpact } from '@/feature/stats';
import { TitlesPanel } from '@/feature/title';
import { GridIcon, ListIcon } from '@/ui/Icon';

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
  editImpact = null,
  isDragging,
  isBuildEmpty = false,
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
  // The last edit, while the list still targets the same slot (or the drug).
  const impact =
    editImpact &&
    ((catalogueFilter === 'equipment' && editImpact.target === activeSpot) ||
      (catalogueFilter === 'drugs' && editImpact.target === 'drug'))
      ? editImpact
      : null;

  return (
    <aside
      id={CATALOGUE_ELEMENT_ID}
      className={styles.catalogue}
      aria-label="Catalogue du build"
    >
      <div className={styles.panelHeader}>
        <div>
          <p className={styles.eyebrow}>Inventaire disponible</p>
          <h2>Catalogue</h2>
        </div>
        {isListPanel ? null : (
          <div className={styles.headerTools}>
            <span className={styles.counter} aria-live="polite">
              {catalogueCount} éléments
            </span>
            {/* Pictures to recognise an item, a line each to compare many. */}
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
          </div>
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
        onQueryClear={clearQuery}
        onSelectCatalogueTab={onSelectCatalogueTab}
        onSelectEquipmentSpot={onSelectEquipmentSpot}
      />
      {/* Phones: the board, and its own start hint, are below the whole
          list. Said here instead, where the first item is picked. */}
      {isBuildEmpty && catalogueFilter === 'equipment' ? (
        <p className={styles.startHint}>
          <strong>Pour commencer</strong>, choisissez l’emplacement, puis un
          équipement : la barre ci-dessous montre ce qu’il change.
        </p>
      ) : null}
      {/* Phones: the board is a long scroll away below this list. The bar
          keeps what the list is for (and the tech left for kits) in view,
          with the way back. Hidden when both sit side by side. */}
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
                      {formatBonus(delta)}
                    </span>
                  ),
                )}
                {impact.changedCount > impact.entries.length ? (
                  <span className={styles.impactMore}>
                    +{impact.changedCount - impact.entries.length}
                    <span className="visuallyHidden"> autres statistiques</span>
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
              workbenchSlotLabels[activeSpot]
            )}
          </span>
        )}
        <button
          type="button"
          className={styles.stackedBack}
          onClick={() =>
            revealInStackedLayout(
              () =>
                getSlotElement(
                  catalogueFilter === 'drugs' ? 'drug' : activeSpot,
                ),
              'center',
            )
          }
        >
          Aller au poste
        </button>
      </div>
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
        />
      )}
    </aside>
  );
};
