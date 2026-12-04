import { DndContext } from '@dnd-kit/core';
import { useCallback, useState } from 'react';

import {
  getCatalogueElement,
  revealInStackedLayout,
} from '../../model/stacked-layout';
import { useWorkbenchDnd } from '../../model/workbench-dnd.hook';
import {
  type CatalogueFilter,
  type CatalogueTab,
  getFilterOnSpotFocus,
  workbenchSlotLabels,
} from '../../model/workbench.types';
import { CataloguePanel } from '../CataloguePanel';
import { InspectorPanel } from '../InspectorPanel';
import { WorkbenchDragOverlay } from '../WorkbenchDragOverlay';
import { WorkbenchWorkspace } from '../WorkbenchWorkspace';
import styles from './BuildWorkbench.module.css';

import { ItemSpotValue, type ItemSpot } from '@/domain';
import { type Drug, useDrugActions, useDrugId, useDrugs } from '@/feature/drug';
import {
  type DamageBonusType,
  type Item,
  getEquippedSpot,
  getItemsState,
  useItems,
  useItemsActions,
  useItemsState,
} from '@/feature/item';
import {
  canAffordKit,
  computeRemainingTech,
  getKitsState,
  type Kit,
  useKits,
  useKitsActions,
  useKitsState,
} from '@/feature/kit';
import { TabsBar, useBuildPersistence } from '@/feature/persistence';
import { useEditImpact } from '@/feature/stats';
import { AppFooterPortal, UndoToast } from '@/ui';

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
  const { replaceItems, resetItem, setDamageBonus, setItem } =
    useItemsActions();
  const kitsBySpot = useKitsState();
  const kits = kitsBySpot[activeSpot];
  const { addKit, deleteKit, replaceKits, resetKits, setKitNumber } =
    useKitsActions();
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
  // Said to screen readers: what a click on the catalogue just did.
  const [announcement, setAnnouncement] = useState('');
  // Shown on phones: what the last item or drug changed in the stats.
  const editImpact = useEditImpact();
  // The last removal, undoable for a few seconds in the build it was made in.
  const [undo, setUndo] = useState<{
    message: string;
    build: string;
    restore: () => void;
  } | null>(null);
  const dismissUndo = useCallback(() => setUndo(null), []);
  const offerUndo = (message: string, restore: () => void) => {
    setUndo({ message, build: persistence.active, restore });
    setAnnouncement('');
  };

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
    editImpact.record(
      equippedSpot,
      `${workbenchSlotLabels[equippedSpot]} : ${item.name}`,
    );
    setItem(activeSpot, item);
    setActiveSpot(equippedSpot);
    setAnnouncement(
      `Équipé sur ${workbenchSlotLabels[equippedSpot]} : ${item.name}.`,
    );
    // On a phone the page stays in the catalogue: its sticky bar shows what
    // the item changed, so the next one can be tried at once. "Aller au
    // poste" leads to the board.
  };

  /**
   * Removes an item and its kits at once, with an undo: the slot (both arms
   * for a two-handed weapon) gets back its item and kits, the rest of the
   * build keeps whatever changed since.
   */
  const removeItem = (spot: ItemSpot) => {
    const removed = items[spot];
    if (!removed) return;
    const spots = ItemSpotValue.filter((entry) => items[entry] === removed);
    const previousItems = items;
    const previousKits = kitsBySpot;
    resetItem(spot);
    resetKits(spot);
    offerUndo(`Retiré : ${removed.name}.`, () => {
      const restoredItems = { ...getItemsState() };
      const restoredKits = { ...getKitsState() };
      spots.forEach((entry) => {
        restoredItems[entry] = previousItems[entry];
        restoredKits[entry] = previousKits[entry];
      });
      replaceItems(restoredItems);
      replaceKits(restoredKits);
    });
  };

  const removeKit = (index: number) => {
    const removed = kits[index];
    if (!removed) return;
    const spot = activeSpot;
    const previous = kits;
    deleteKit(spot, index);
    offerUndo(`Kit retiré : ${removed.kit.name}.`, () =>
      replaceKits({ ...getKitsState(), [spot]: previous }),
    );
  };

  const clearDrug = () => {
    const previous = selectedDrugId;
    if (!previous) return;
    setDrug(null);
    offerUndo(`Drogue retirée : ${selectedDrug?.name ?? 'inconnue'}.`, () =>
      setDrug(previous),
    );
  };

  const activateDrug = (drug: Drug) => {
    editImpact.record('drug', `Drogue : ${drug.name}`);
    setDrug(drug.id);
    setAnnouncement(`Drogue active : ${drug.name}.`);
  };

  const openDrugCatalogue = () => {
    selectCatalogueTab('drugs');
    revealInStackedLayout(getCatalogueElement);
  };

  /** Kits only go on an item within the tech it has left. */
  const addKitToActiveSpot = (kit: Kit) => {
    if (!activeItem || !canAffordKit(kit.tech, remainingTech)) return;
    addKit(activeSpot, kit);
    setAnnouncement(
      `Kit ajouté sur ${workbenchSlotLabels[activeSpot]} : ${kit.name}.`,
    );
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
      <p className="visuallyHidden" aria-live="polite">
        {announcement}
      </p>
      {/* The page's title for assistive technologies: the panels below are
          its sections (Catalogue, Poste d'équipement, Profil, Statistiques). */}
      <h1 className="visuallyHidden">Atelier de build</h1>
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
          editImpact={editImpact.impact}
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
          onKitDelete={removeKit}
          onDrugActivate={openDrugCatalogue}
          onDrugClear={clearDrug}
        />
        <InspectorPanel buildKey={persistence.active} />
      </div>
      <WorkbenchDragOverlay dragData={draggedData} />
      {undo && undo.build === persistence.active ? (
        <UndoToast
          message={undo.message}
          onUndo={() => {
            undo.restore();
            setUndo(null);
          }}
          onDismiss={dismissUndo}
        />
      ) : null}
      <AppFooterPortal>
        <TabsBar persistence={persistence} />
      </AppFooterPortal>
    </DndContext>
  );
};
