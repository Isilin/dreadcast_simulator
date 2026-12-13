import { DndContext } from '@dnd-kit/core';
import { useNavigate } from '@tanstack/react-router';
import { useCallback, useEffect, useEffectEvent, useState } from 'react';

import { type StackedView, useStackedLayout } from '../../model/stacked-layout';
import { useWorkbenchDnd } from '../../model/workbench-dnd.hook';
import {
  boardSlotOrder,
  type CatalogueFilter,
  type CatalogueTab,
  getFilterOnSpotFocus,
  workbenchSlotLabels,
} from '../../model/workbench.types';
import { CataloguePanel } from '../CataloguePanel';
import { InspectorPanel, ProfileSection } from '../InspectorPanel';
import { StackedViewNav } from '../StackedViewNav';
import { WorkbenchDragOverlay } from '../WorkbenchDragOverlay';
import { WorkbenchWorkspace } from '../WorkbenchWorkspace';
import styles from './BuildWorkbench.module.css';

import { ItemSpotValue, type ItemSpot } from '@/domain';
import {
  type Drug,
  useDrugActions,
  useDrugBoost,
  useDrugId,
  useDrugs,
} from '@/feature/drug';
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

/** Shortcuts belong to the field being typed in, not to the workbench. */
const isTextEntry = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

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
  // Phones: catalogue, board and stats, one at a time.
  const isStacked = useStackedLayout();
  const [stackedView, setStackedView] = useState<StackedView>('catalogue');
  /**
   * Phones: shows a panel, from its top or with an element of it in view.
   * Wider, all of them are on screen already.
   */
  const showStackedView = (
    view: StackedView,
    getTarget?: () => Element | null,
  ) => {
    if (!isStacked) return;
    setStackedView(view);
    // After React has shown the panel.
    requestAnimationFrame(() => {
      const target = getTarget?.();
      if (target) target.scrollIntoView({ block: 'center' });
      else window.scrollTo({ top: 0 });
    });
  };

  const items = useItemsState();
  const { resetItem, setDamageBonus, setItem } = useItemsActions();
  const kitsBySpot = useKitsState();
  const kits = kitsBySpot[activeSpot];
  const { addKit, deleteKit, resetKits, setKitNumber } = useKitsActions();
  const selectedDrugId = useDrugId();
  const drugBoost = useDrugBoost();
  const { setDrug, setBoost } = useDrugActions();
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
  // The last removal or replacement, said for a few seconds in the build it
  // was made in. Every edit stays undoable after it (Ctrl+Z, the buttons of
  // the board): the toast only makes the costly ones visible. The id
  // restarts the countdown for a repeated message.
  const [undo, setUndo] = useState<{
    id: number;
    message: string;
    build: string;
  } | null>(null);
  const dismissUndo = useCallback(() => setUndo(null), []);
  // A drop the target turned down: said where the element goes. The id
  // restarts the countdown for the same message.
  const [refusal, setRefusal] = useState<{
    id: number;
    message: string;
  } | null>(null);
  const dismissRefusal = useCallback(() => setRefusal(null), []);
  const offerUndo = (message: string) => {
    setUndo((current) => ({
      id: (current?.id ?? 0) + 1,
      message,
      build: persistence.active,
    }));
    setAnnouncement('');
  };

  const { history } = persistence;
  const undoLastEdit = () => {
    setUndo(null);
    setAnnouncement(
      history.undo() ? 'Modification annulée.' : 'Rien à annuler.',
    );
  };
  const redoLastEdit = () => {
    setUndo(null);
    setAnnouncement(
      history.redo() ? 'Modification rétablie.' : 'Rien à rétablir.',
    );
  };

  const selectCatalogueTab = (tab: CatalogueTab) => {
    setCatalogueFilter(tab);
  };

  const openKitPanel = (spot: ItemSpot) => {
    setActiveSpot(spot);
    setCatalogueFilter('kits');
    showStackedView('catalogue');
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

  /** Slot clicked on the board: on a phone, the catalogue takes over. */
  const activateSpot = (spot: ItemSpot) => {
    focusSpot(spot);
    showStackedView('catalogue');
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
    // The kits stay on the slot: said, with the tech they now overrun.
    const keptKits = getKitsState()[spot];
    const keptCount = keptKits.reduce((sum, { number }) => sum + number, 0);
    const overrun = -computeRemainingTech(item.tech, keptKits);
    const kitNote =
      keptCount === 0
        ? ''
        : ` ${keptCount} kit${keptCount > 1 ? 's' : ''} gardé${keptCount > 1 ? 's' : ''}${overrun > 0 ? `, ${overrun} de tech en trop` : ''}.`;
    offerUndo(`Remplacé : ${replacedNames.join(', ')}.${kitNote}`);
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
    // On a phone the catalogue stays on screen: its sticky bar shows what
    // the item changed, so the next one can be tried at once. The bottom
    // bar leads to the board.
  };

  /** Removes an item and its kits at once: one step to undo. */
  const removeItem = (spot: ItemSpot) => {
    const removed = items[spot];
    if (!removed) return;
    resetItem(spot);
    resetKits(spot);
    offerUndo(`Retiré : ${removed.name}.`);
  };

  const removeKit = (index: number) => {
    const removed = kits[index];
    if (!removed) return;
    deleteKit(activeSpot, index);
    offerUndo(`Kit retiré : ${removed.kit.name}.`);
  };

  const clearDrug = () => {
    if (!selectedDrugId) return;
    setDrug(null);
    offerUndo(`Drogue retirée : ${selectedDrug?.name ?? 'inconnue'}.`);
  };

  /** A drug taken over another one gives the first back with an undo. */
  const takeDrug = (drugId: string) => {
    const previous = selectedDrugId;
    setDrug(drugId);
    if (!previous || previous === drugId) return false;
    offerUndo(`Drogue remplacée : ${selectedDrug?.name ?? 'inconnue'}.`);
    return true;
  };

  const activateDrug = (drug: Drug) => {
    editImpact.record('drug', `Drogue : ${drug.name}`);
    if (!takeDrug(drug.id)) setAnnouncement(`Drogue active : ${drug.name}.`);
  };

  /** A catalogue tab opened from the board: on a phone, the catalogue. */
  const openCatalogueTab = (tab: CatalogueTab) => {
    selectCatalogueTab(tab);
    showStackedView('catalogue');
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

  // Keys 1 to 7 pick a slot in the board order, "/" goes to the search,
  // Ctrl+Z undoes and Ctrl+Shift+Z (or Ctrl+Y) redoes an edit of the build.
  // An effect event: the listener stays, the handler sees the latest state.
  const onShortcut = useEffectEvent((event: KeyboardEvent) => {
    const key = event.key.toLowerCase();
    if (
      (event.ctrlKey || event.metaKey) &&
      !event.altKey &&
      (key === 'z' || key === 'y') &&
      !event.defaultPrevented &&
      draggedData === null &&
      // A field undoes its own typing.
      !isTextEntry(event.target)
    ) {
      event.preventDefault();
      if (key === 'y' || event.shiftKey) redoLastEdit();
      else undoLastEdit();
      return;
    }
    if (
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      draggedData !== null ||
      isTextEntry(event.target) ||
      // A dialog or bubble owns the keyboard while it is open.
      document.querySelector('[role="dialog"]')
    )
      return;
    if (event.key === '8') {
      event.preventDefault();
      openDrugCatalogue();
      setAnnouncement('Emplacement : Drogue.');
      return;
    }
    const slotIndex = Number(event.key) - 1;
    if (Number.isInteger(slotIndex) && boardSlotOrder[slotIndex]) {
      event.preventDefault();
      const spot = boardSlotOrder[slotIndex];
      selectEquipmentSpot(spot);
      showStackedView('catalogue');
      setAnnouncement(`Emplacement : ${workbenchSlotLabels[spot]}.`);
      return;
    }
    if (event.key === '/') {
      event.preventDefault();
      // Implants and titles have no search: the equipment has.
      if (catalogueFilter === 'implants' || catalogueFilter === 'titles')
        setCatalogueFilter('equipment');
      showStackedView('catalogue');
      const focusSearch = () =>
        document.getElementById('item-catalogue-search')?.focus();
      // On screen already, or once React has shown the equipment tab.
      if (document.getElementById('item-catalogue-search')) focusSearch();
      else setTimeout(focusSearch, 0);
    }
  });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => onShortcut(event);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isBuildEmpty =
    ItemSpotValue.every((spot) => !items[spot]) && !selectedDrugId;
  const equippedCount = ItemSpotValue.filter((spot) => items[spot]).length;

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
        <a
          href="#poste-equipement"
          className={styles.skipLink}
          onClick={() => showStackedView('board')}
        >
          Aller au poste d’équipement
        </a>
        <a
          href="#statistiques"
          className={styles.skipLink}
          onClick={() => showStackedView('stats')}
        >
          Aller aux statistiques
        </a>
      </nav>
      <div className={styles.workbench}>
        {/* Phones, first visit: the race sets the prerequisites and the base
            stats, so it is chosen before the items. Later it waits in the
            Stats view. */}
        {isStacked && isBuildEmpty && stackedView === 'catalogue' ? (
          <ProfileSection variant="band" />
        ) : null}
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
          isBuildEmpty={isBuildEmpty}
          onKitClose={() => setCatalogueFilter('equipment')}
          hidden={isStacked && stackedView !== 'catalogue'}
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
          drugBoost={drugBoost}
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
          onDrugBoostChange={setBoost}
          onOpenImplants={() => openCatalogueTab('implants')}
          onOpenTitles={() => openCatalogueTab('titles')}
          onUndo={undoLastEdit}
          onRedo={redoLastEdit}
          hidden={isStacked && stackedView !== 'board'}
        />
        <InspectorPanel
          buildKey={persistence.active}
          hidden={isStacked && stackedView !== 'stats'}
        />
      </div>
      <WorkbenchDragOverlay dragData={draggedData} />
      {undo && undo.build === persistence.active ? (
        <UndoToast
          key={undo.id}
          message={undo.message}
          onUndo={undoLastEdit}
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
        {isStacked ? (
          <div className={styles.footerStack}>
            <StackedViewNav
              view={stackedView}
              onChange={(view) => showStackedView(view)}
              equippedCount={equippedCount}
              slotCount={ItemSpotValue.length}
              kitSpotLabel={
                catalogueFilter === 'kits'
                  ? workbenchSlotLabels[activeSpot]
                  : null
              }
            />
            <TabsBar persistence={persistence} />
          </div>
        ) : (
          <TabsBar persistence={persistence} />
        )}
      </AppFooterPortal>
    </DndContext>
  );
};
