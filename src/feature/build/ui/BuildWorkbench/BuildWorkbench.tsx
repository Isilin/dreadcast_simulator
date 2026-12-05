import { DndContext } from '@dnd-kit/core';
import { useNavigate } from '@tanstack/react-router';
import { useCallback, useState } from 'react';

import {
  getCatalogueElement,
  revealInStackedLayout,
  useStackedLayout,
} from '../../model/stacked-layout';
import { useWorkbenchDnd } from '../../model/workbench-dnd.hook';
import {
  type CatalogueFilter,
  type CatalogueTab,
  getFilterOnSpotFocus,
  workbenchSlotLabels,
} from '../../model/workbench.types';
import { CataloguePanel } from '../CataloguePanel';
import { InspectorPanel, ProfileSection } from '../InspectorPanel';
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
import { AppFooterPortal, Toast, UndoToast } from '@/ui';
import Routes from '@/utils/routes';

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
  const navigate = useNavigate();
  const { guestMerge, dismissGuestMerge } = persistence;
  // Phones: catalogue, board and inspector one under the other.
  const isStacked = useStackedLayout();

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
  // The last removal or replacement, undoable for a few seconds in the build
  // it was made in. The id restarts the countdown for a repeated message.
  const [undo, setUndo] = useState<{
    id: number;
    message: string;
    build: string;
    restore: () => void;
  } | null>(null);
  const dismissUndo = useCallback(() => setUndo(null), []);
  // A drop the target turned down: said where the element goes. The id
  // restarts the countdown for the same message.
  const [refusal, setRefusal] = useState<{
    id: number;
    message: string;
  } | null>(null);
  const dismissRefusal = useCallback(() => setRefusal(null), []);
  const offerUndo = (message: string, restore: () => void) => {
    setUndo((current) => ({
      id: (current?.id ?? 0) + 1,
      message,
      build: persistence.active,
      restore,
    }));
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

  /**
   * Puts an item on a slot. When it takes the place of other items (a
   * two-handed weapon empties both arms), they come back with an undo.
   */
  const placeItem = (spot: ItemSpot, item: Item) => {
    const previousItems = getItemsState();
    setItem(spot, item);
    const nextItems = getItemsState();
    const replacedSpots = ItemSpotValue.filter(
      (entry) =>
        previousItems[entry] !== null &&
        previousItems[entry] !== nextItems[entry],
    );
    if (replacedSpots.length === 0) return false;
    const replacedNames = [
      ...new Set(replacedSpots.map((entry) => previousItems[entry]!.name)),
    ];
    if (replacedNames.length === 1 && replacedNames[0] === item.name)
      return false;
    offerUndo(`Remplacé : ${replacedNames.join(', ')}.`, () => {
      const restoredItems = { ...getItemsState() };
      ItemSpotValue.forEach((entry) => {
        if (nextItems[entry] !== previousItems[entry])
          restoredItems[entry] = previousItems[entry];
      });
      replaceItems(restoredItems);
    });
    return true;
  };

  const equipItem = (item: Item) => {
    const equippedSpot = getEquippedSpot(activeSpot, item);
    editImpact.record(
      equippedSpot,
      `${workbenchSlotLabels[equippedSpot]} : ${item.name}`,
    );
    const hasReplaced = placeItem(activeSpot, item);
    setActiveSpot(equippedSpot);
    if (!hasReplaced)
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

  /** A drug taken over another one gives the first back with an undo. */
  const takeDrug = (drugId: string) => {
    const previous = selectedDrugId;
    setDrug(drugId);
    if (!previous || previous === drugId) return false;
    offerUndo(`Drogue remplacée : ${selectedDrug?.name ?? 'inconnue'}.`, () =>
      setDrug(previous),
    );
    return true;
  };

  const activateDrug = (drug: Drug) => {
    editImpact.record('drug', `Drogue : ${drug.name}`);
    if (!takeDrug(drug.id)) setAnnouncement(`Drogue active : ${drug.name}.`);
  };

  /** A catalogue tab opened from the board: on a phone, a screen up. */
  const openCatalogueTab = (tab: CatalogueTab) => {
    selectCatalogueTab(tab);
    revealInStackedLayout(getCatalogueElement);
  };

  const openDrugCatalogue = () => openCatalogueTab('drugs');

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
    onRefuse: (message) =>
      setRefusal((current) => ({ id: (current?.id ?? 0) + 1, message })),
    setDrug: (drugId) => {
      if (drugId) takeDrug(drugId);
      else setDrug(null);
    },
    setItem: placeItem,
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
        {isStacked ? <ProfileSection variant="band" /> : null}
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
          isBuildEmpty={
            ItemSpotValue.every((spot) => !items[spot]) && !selectedDrugId
          }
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
          onOpenImplants={() => openCatalogueTab('implants')}
          onOpenTitles={() => openCatalogueTab('titles')}
        />
        <InspectorPanel
          buildKey={persistence.active}
          showProfile={!isStacked}
        />
      </div>
      <WorkbenchDragOverlay dragData={draggedData} />
      {undo && undo.build === persistence.active ? (
        <UndoToast
          key={undo.id}
          message={undo.message}
          onUndo={() => {
            undo.restore();
            setUndo(null);
          }}
          onDismiss={dismissUndo}
        />
      ) : refusal ? (
        <Toast
          key={refusal.id}
          message={refusal.message}
          actionLabel="OK"
          onAction={dismissRefusal}
          onDismiss={dismissRefusal}
        />
      ) : guestMerge?.kind === 'added' ? (
        <Toast
          message={`Votre build invité est gardé dans votre compte : « ${guestMerge.name} ».`}
          actionLabel="OK"
          onAction={dismissGuestMerge}
          onDismiss={dismissGuestMerge}
        />
      ) : guestMerge?.kind === 'full' ? (
        <Toast
          message={`« ${guestMerge.name} » n’a pas pu rejoindre votre compte : il a déjà ${persistence.maxVisibleSlots} builds.`}
          actionLabel="Voir l’abonnement"
          onAction={() => {
            dismissGuestMerge();
            void navigate({ to: Routes.subscription });
          }}
          onDismiss={dismissGuestMerge}
        />
      ) : null}
      <AppFooterPortal>
        <TabsBar persistence={persistence} />
      </AppFooterPortal>
    </DndContext>
  );
};
