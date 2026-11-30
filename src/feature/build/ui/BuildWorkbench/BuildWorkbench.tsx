import { DndContext } from '@dnd-kit/core';
import { useState } from 'react';

import {
  getCatalogueElement,
  getSlotElement,
  revealInStackedLayout,
} from '../../model/stacked-layout';
import { useWorkbenchDnd } from '../../model/workbench-dnd.hook';
import {
  type CatalogueFilter,
  type CatalogueTab,
  getFilterOnSpotFocus,
} from '../../model/workbench.types';
import { CataloguePanel } from '../CataloguePanel';
import { InspectorPanel } from '../InspectorPanel';
import { WorkbenchDragOverlay } from '../WorkbenchDragOverlay';
import { WorkbenchWorkspace } from '../WorkbenchWorkspace';
import styles from './BuildWorkbench.module.css';

import type { ItemSpot } from '@/domain';
import { type Drug, useDrugActions, useDrugId, useDrugs } from '@/feature/drug';
import {
  type DamageBonusType,
  type Item,
  getEquippedSpot,
  useItems,
  useItemsActions,
  useItemsState,
} from '@/feature/item';
import {
  canAffordKit,
  computeRemainingTech,
  type Kit,
  useKits,
  useKitsActions,
  useKitsState,
} from '@/feature/kit';
import { TabsBar, useBuildPersistence } from '@/feature/persistence';
import { AppFooterPortal } from '@/ui';

interface BuildWorkbenchProps {
  /** Slot to open first (e.g. a build copied from the Communauté). */
  initialSlot?: number;
}

export const BuildWorkbench = ({ initialSlot }: BuildWorkbenchProps = {}) => {
  const [activeSpot, setActiveSpot] = useState<ItemSpot>('head');
  const [catalogueFilter, setCatalogueFilter] =
    useState<CatalogueFilter>('equipment');

  const {
    data: allItems,
    isError: hasItemsError,
    isLoading: areItemsLoading,
  } = useItems();
  const {
    data: allKits,
    isError: hasKitsError,
    isLoading: areKitsLoading,
  } = useKits();
  const {
    data: allDrugs = [],
    isError: hasDrugsError,
    isLoading: areDrugsLoading,
  } = useDrugs();
  const persistence = useBuildPersistence({ allItems, allKits, initialSlot });

  const items = useItemsState();
  const { resetItem, setDamageBonus, setItem } = useItemsActions();
  const kitsBySpot = useKitsState();
  const kits = kitsBySpot[activeSpot];
  const { addKit, deleteKit, resetKits, setKitNumber } = useKitsActions();
  const selectedDrugId = useDrugId();
  const { setDrug } = useDrugActions();
  const selectedDrug = selectedDrugId
    ? (allDrugs.find((drug) => drug.id === selectedDrugId) ?? {
        id: selectedDrugId,
        name: 'Drogue inconnue',
        image: '',
        sideEffects: [],
      })
    : null;
  const activeItem = items[activeSpot];
  const remainingTech = activeItem
    ? computeRemainingTech(activeItem.tech, kits)
    : 0;
  const selectCatalogueTab = (tab: CatalogueTab) => {
    setCatalogueFilter(tab);
  };

  const openKitPanel = (spot: ItemSpot) => {
    setActiveSpot(spot);
    setCatalogueFilter('kits');
    revealInStackedLayout(getCatalogueElement);
  };

  const selectEquipmentSpot = (spot: ItemSpot) => {
    setActiveSpot(spot);
    setCatalogueFilter('equipment');
  };

  /** Slot clicked on the board or dropped on: the drugs tab gives way. */
  const focusSpot = (spot: ItemSpot) => {
    setActiveSpot(spot);
    setCatalogueFilter(getFilterOnSpotFocus);
  };

  /** Slot clicked on the board: on a phone, the catalogue is a screen up. */
  const activateSpot = (spot: ItemSpot) => {
    focusSpot(spot);
    revealInStackedLayout(getCatalogueElement);
  };

  const equipItem = (item: Item) => {
    const equippedSpot = getEquippedSpot(activeSpot, item);
    setItem(activeSpot, item);
    setActiveSpot(equippedSpot);
    // Back to the slot, to see the item land and the stats move.
    revealInStackedLayout(() => getSlotElement(equippedSpot), 'center');
  };

  const removeItem = (spot: ItemSpot) => {
    resetItem(spot);
    resetKits(spot);
  };

  const activateDrug = (drug: Drug) => {
    setDrug(drug.id);
    revealInStackedLayout(() => getSlotElement('drug'), 'center');
  };

  const openDrugCatalogue = () => {
    selectCatalogueTab('drugs');
    revealInStackedLayout(getCatalogueElement);
  };

  /** Kits only go on an item within the tech it has left. */
  const addKitToActiveSpot = (kit: Kit) => {
    if (!activeItem || !canAffordKit(kit.tech, remainingTech)) return;
    addKit(activeSpot, kit);
  };

  const changeKitNumber = (index: number, delta: number) => {
    const selectedKit = kits[index];
    if (!selectedKit) return;
    if (delta > 0 && !canAffordKit(selectedKit.kit.tech * delta, remainingTech))
      return;
    setKitNumber(activeSpot, index, Math.max(1, selectedKit.number + delta));
  };

  const {
    accessibility,
    draggedData,
    dragAnnouncement,
    onDragCancel,
    onDragEnd,
    onDragOver,
    onDragStart,
    sensors,
  } = useWorkbenchDnd({
    activeItem,
    remainingTech,
    addKit,
    onSpotChange: focusSpot,
    setDrug,
    setItem,
  });

  return (
    <DndContext
      sensors={sensors}
      accessibility={accessibility}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragCancel={onDragCancel}
      onDragEnd={onDragEnd}
    >
      <p className="visuallyHidden" aria-live="polite">
        {dragAnnouncement}
      </p>
      {/* The catalogue comes first in the tab order: skip over it. */}
      <nav className={styles.skipLinks} aria-label="Accès rapide">
        <a href="#poste-equipement" className={styles.skipLink}>
          Aller au poste d’équipement
        </a>
        <a href="#statistiques" className={styles.skipLink}>
          Aller aux statistiques
        </a>
      </nav>
      <div className={styles.workbench}>
        <CataloguePanel
          allItems={allItems}
          allKits={allKits}
          allDrugs={allDrugs}
          hasItemsError={hasItemsError}
          hasKitsError={hasKitsError}
          hasDrugsError={hasDrugsError}
          areItemsLoading={areItemsLoading}
          areKitsLoading={areKitsLoading}
          areDrugsLoading={areDrugsLoading}
          items={items}
          kits={kits}
          selectedDrugId={selectedDrugId}
          activeItem={activeItem}
          activeSpot={activeSpot}
          catalogueFilter={catalogueFilter}
          onSelectCatalogueTab={selectCatalogueTab}
          onSelectEquipmentSpot={selectEquipmentSpot}
          onEquip={equipItem}
          onActivateDrug={activateDrug}
          onAddKit={addKitToActiveSpot}
          isDragging={draggedData !== null}
        />
        <WorkbenchWorkspace
          persistence={persistence}
          catalogueFilter={catalogueFilter}
          activeSpot={activeSpot}
          activeItem={activeItem}
          items={items}
          kits={kits}
          kitsBySpot={kitsBySpot}
          draggedData={draggedData}
          selectedDrug={selectedDrug}
          onActivateSpot={activateSpot}
          onKitOpen={openKitPanel}
          onKitClose={() => setCatalogueFilter('equipment')}
          onDamageBonusChange={(spot: ItemSpot, bonus: DamageBonusType) =>
            setDamageBonus(spot, bonus)
          }
          onItemRemove={removeItem}
          onKitIncrease={(index: number) => changeKitNumber(index, 1)}
          onKitDecrease={(index: number) => changeKitNumber(index, -1)}
          onKitDelete={(index: number) => deleteKit(activeSpot, index)}
          onDrugActivate={openDrugCatalogue}
          onDrugClear={() => setDrug(null)}
        />
        <InspectorPanel buildKey={persistence.active} />
      </div>
      <WorkbenchDragOverlay dragData={draggedData} />
      <AppFooterPortal>
        <TabsBar persistence={persistence} />
      </AppFooterPortal>
    </DndContext>
  );
};
