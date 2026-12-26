import { lazy, Suspense, useMemo } from 'react';

import type { WorkbenchDragData } from '../../model/drag-drop.types';
import { collectUnmetPrerequisites } from '../../model/unmet-prerequisites.rules';
import {
  getWorkspaceTitle,
  workbenchSlotLabels,
  type CatalogueFilter,
} from '../../model/workbench.types';
import { WorkbenchBoard } from '../WorkbenchBoard';
import { BuildExtras } from './BuildExtras';
import styles from './WorkbenchWorkspace.module.css';

import type { ItemSpot } from '@/domain';
import type { Drug, DrugBoost } from '@/feature/drug';
import {
  type DamageBonusType,
  type Item,
  type ItemsState,
} from '@/feature/item';
import { KitRack, type KitSelection, type KitsState } from '@/feature/kit';
import {
  BuildNameEditor,
  type BuildPersistenceState,
} from '@/feature/persistence';
import { usePrerequisiteContext } from '@/feature/prerequisite';
import { StatStrip } from '@/feature/stats';
import { ArrowLeftIcon, RedoIcon, UndoIcon } from '@/ui/Icon';

// The Communauté code stays out of the workbench chunk until the button
// renders.
const PublishBuildButton = lazy(() =>
  import('@/feature/community/entry-points').then(
    ({ PublishBuildButton: Button }) => ({
      default: Button,
    }),
  ),
);

interface WorkbenchWorkspaceProps {
  persistence: BuildPersistenceState;
  catalogueFilter: CatalogueFilter;
  activeSpot: ItemSpot;
  activeItem: Item | null;
  items: ItemsState;
  kits: KitSelection[];
  kitsBySpot: KitsState;
  draggedData: WorkbenchDragData | null;
  selectedDrug: Drug | null;
  drugBoost: DrugBoost;
  onActivateSpot: (spot: ItemSpot) => void;
  onKitOpen: (spot: ItemSpot) => void;
  onKitClose: () => void;
  onDamageBonusChange: (spot: ItemSpot, bonus: DamageBonusType) => void;
  onItemRemove: (spot: ItemSpot) => void;
  onKitIncrease: (index: number) => void;
  onKitDecrease: (index: number) => void;
  onKitDelete: (index: number) => void;
  onDrugActivate: () => void;
  onDrugClear: () => void;
  onDrugBoostChange: (boost: DrugBoost) => void;
  onOpenImplants: () => void;
  onOpenTitles: () => void;
  onUndo: () => void;
  onRedo: () => void;
  /** Out of view: phones show one panel at a time. */
  hidden?: boolean;
}

export const WorkbenchWorkspace = ({
  persistence,
  catalogueFilter,
  activeSpot,
  activeItem,
  items,
  kits,
  kitsBySpot,
  draggedData,
  selectedDrug,
  drugBoost,
  onActivateSpot,
  onKitOpen,
  onKitClose,
  onDamageBonusChange,
  onItemRemove,
  onKitIncrease,
  onKitDecrease,
  onKitDelete,
  onDrugActivate,
  onDrugClear,
  onDrugBoostChange,
  onOpenImplants,
  onOpenTitles,
  onUndo,
  onRedo,
  hidden = false,
}: WorkbenchWorkspaceProps) => {
  const isKitView = catalogueFilter === 'kits';
  // Named in the publish dialog: a build published with them is a choice.
  const prerequisiteContext = usePrerequisiteContext();
  const unmetPrerequisites = useMemo(
    () =>
      collectUnmetPrerequisites(items, kitsBySpot, prerequisiteContext).map(
        ({ kind, name }) => (kind === 'kit' ? `Kit ${name}` : name),
      ),
    [items, kitsBySpot, prerequisiteContext],
  );
  // First visit (or a fresh build): say how to start, until the first item.
  const isBuildEmpty =
    Object.values(items).every((item) => !item) && !selectedDrug;

  return (
    <section
      id="poste-equipement"
      className={styles.workspace}
      aria-label="Atelier de build"
      tabIndex={-1}
      hidden={hidden}
    >
      <header className={styles.header}>
        <div className={styles.titleGroup}>
          {isKitView ? (
            <button
              type="button"
              className={styles.back}
              onClick={onKitClose}
              aria-label="Retour au poste d'équipement"
              title="Retour au poste d'équipement"
            >
              <ArrowLeftIcon />
            </button>
          ) : null}
          <div>
            <p className={styles.eyebrow}>Build actif</p>
            <h2>{getWorkspaceTitle(catalogueFilter)}</h2>
          </div>
        </div>
        <div className={styles.buildActions}>
          {/* Every edit of the build, back and forth: the toast only shows
              the costly ones, and leaves; a touch screen has no Ctrl+Z. */}
          <div className={styles.history}>
            <button
              type="button"
              className={styles.historyButton}
              onClick={onUndo}
              disabled={persistence.history.undoCount === 0}
              aria-label="Annuler la dernière modification"
              aria-keyshortcuts="Control+Z Meta+Z"
              title="Annuler (Ctrl+Z)"
            >
              <UndoIcon />
            </button>
            <button
              type="button"
              className={styles.historyButton}
              onClick={onRedo}
              disabled={persistence.history.redoCount === 0}
              aria-label="Rétablir la modification annulée"
              aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y"
              title="Rétablir (Ctrl+Maj+Z)"
            >
              <RedoIcon />
            </button>
          </div>
          <div className={styles.buildName}>
            <BuildNameEditor persistence={persistence} />
          </div>
          <div className={styles.publish}>
            <Suspense fallback={null}>
              <PublishBuildButton
                persistence={persistence}
                unmetPrerequisites={unmetPrerequisites}
              />
            </Suspense>
          </div>
        </div>
      </header>

      {/* The inspector drops below the fold under 1280px: the totals stay
          above the board. */}
      <div className={styles.statStrip}>
        <StatStrip buildKey={persistence.active} />
      </div>

      <div className={styles.body}>
        {!isKitView && isBuildEmpty ? (
          <p className={styles.startHint}>
            <strong>Pour commencer</strong>, choisissez un emplacement, puis{' '}
            {/* No dragging to suggest on a touch screen. */}
            <span className={styles.pointerFine}>
              cliquez sur un équipement du catalogue ou glissez-le ici.
            </span>
            <span className={styles.pointerCoarse}>
              touchez un équipement du catalogue.
            </span>{' '}
            Les statistiques se recalculent à chaque ajout.
          </p>
        ) : null}
        {isKitView ? (
          <KitRack
            activeItem={activeItem}
            kits={kits}
            spot={activeSpot}
            spotLabel={workbenchSlotLabels[activeSpot]}
            onIncrease={onKitIncrease}
            onDecrease={onKitDecrease}
            onDelete={onKitDelete}
          />
        ) : (
          <WorkbenchBoard
            items={items}
            kitsBySpot={kitsBySpot}
            activeSpot={activeSpot}
            draggedData={draggedData}
            selectedDrug={selectedDrug}
            drugBoost={drugBoost}
            catalogueFilter={catalogueFilter}
            onActivateSpot={onActivateSpot}
            onKitOpen={onKitOpen}
            onDamageBonusChange={onDamageBonusChange}
            onItemRemove={onItemRemove}
            onDrugActivate={onDrugActivate}
            onDrugClear={onDrugClear}
            onDrugBoostChange={onDrugBoostChange}
          />
        )}
        {isKitView ? null : (
          <BuildExtras
            buildName={persistence.getBuildName(persistence.active)}
            onOpenImplants={onOpenImplants}
            onOpenTitles={onOpenTitles}
          />
        )}
      </div>
    </section>
  );
};
