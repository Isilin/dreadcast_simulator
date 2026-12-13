import { useMemo, useRef } from 'react';

import type { WorkbenchDragData } from '../../model/drag-drop.types';
import { computeSlotEffects } from '../../model/slot-effects';
import { collectUnmetPrerequisites } from '../../model/unmet-prerequisites.rules';
import type { CatalogueFilter } from '../../model/workbench.types';
import {
  boardSlotOrder,
  bodySlots,
  targetsEquipmentSlot,
  weaponSlots,
  workbenchSlotLabels,
} from '../../model/workbench.types';
import { BodyTargets } from './BodyTargets';
import styles from './WorkbenchBoard.module.css';

import type { ItemSpot } from '@/domain';
import { DrugEquipmentSlot, type Drug, type DrugBoost } from '@/feature/drug';
import {
  type DamageBonusType,
  type ItemsState,
  EquipmentSlot,
  isTwoHandedOffhand,
} from '@/feature/item';
import {
  KitBudgetButton,
  computeKitsDamageBonus,
  computeKitsIntegrityBonus,
  computeKitsReachBonus,
  type KitsState,
} from '@/feature/kit';
import { usePrerequisiteContext } from '@/feature/prerequisite';
import { Silhouette } from '@/feature/profile';

interface WorkbenchBoardProps {
  items: ItemsState;
  kitsBySpot: KitsState;
  activeSpot: ItemSpot;
  draggedData: WorkbenchDragData | null;
  selectedDrug: Drug | null;
  drugBoost: DrugBoost;
  catalogueFilter: CatalogueFilter;
  onActivateSpot: (spot: ItemSpot) => void;
  onKitOpen: (spot: ItemSpot) => void;
  onDamageBonusChange: (spot: ItemSpot, bonus: DamageBonusType) => void;
  onItemRemove: (spot: ItemSpot) => void;
  onDrugActivate: () => void;
  onDrugClear: () => void;
  onDrugBoostChange: (boost: DrugBoost) => void;
}

export const WorkbenchBoard = ({
  items,
  kitsBySpot,
  activeSpot,
  draggedData,
  selectedDrug,
  drugBoost,
  catalogueFilter,
  onActivateSpot,
  onKitOpen,
  onDamageBonusChange,
  onItemRemove,
  onDrugActivate,
  onDrugClear,
  onDrugBoostChange,
}: WorkbenchBoardProps) => {
  const boardRef = useRef<HTMLDivElement>(null);
  const prerequisiteContext = usePrerequisiteContext();
  // Items worn without their prerequisites: their target turns red, as their
  // card does (kits are signalled in the kits view).
  const unmetSpots = useMemo(
    () =>
      new Set(
        collectUnmetPrerequisites(items, kitsBySpot, prerequisiteContext)
          .filter(({ kind }) => kind === 'item')
          .map(({ spot }) => spot),
      ),
    [items, kitsBySpot, prerequisiteContext],
  );

  const renderEquipmentSlot = (spot: ItemSpot) => {
    const isOffhand = isTwoHandedOffhand(items, spot);
    const item = items[spot];

    return (
      <EquipmentSlot
        key={spot}
        spot={spot}
        spotLabel={workbenchSlotLabels[spot]}
        item={item}
        kitControl={
          item ? (
            <KitBudgetButton
              itemTech={item.tech}
              kits={kitsBySpot[spot]}
              spotLabel={workbenchSlotLabels[spot]}
              onOpen={() => onKitOpen(spot)}
            />
          ) : null
        }
        effects={isOffhand ? [] : computeSlotEffects(item, kitsBySpot[spot])}
        isOffhand={isOffhand}
        kitDamageBonus={computeKitsDamageBonus(kitsBySpot[spot])}
        kitIntegrityBonus={computeKitsIntegrityBonus(kitsBySpot[spot])}
        kitReachBonus={computeKitsReachBonus(kitsBySpot[spot])}
        isActive={targetsEquipmentSlot(catalogueFilter) && activeSpot === spot}
        shortcut={String(boardSlotOrder.indexOf(spot) + 1)}
        draggedItem={draggedData?.kind === 'item' ? draggedData.item : null}
        onActivate={onActivateSpot}
        onDamageBonusChange={(bonus) => onDamageBonusChange(spot, bonus)}
        onRemove={() => onItemRemove(spot)}
      />
    );
  };

  return (
    <div ref={boardRef} className={styles.board}>
      <div className={styles.bodySlots}>
        {bodySlots.map(renderEquipmentSlot)}
      </div>
      <div className={styles.centerBoard}>
        <div className={styles.silhouette} aria-hidden="true">
          <Silhouette />
        </div>
      </div>
      <div className={styles.rightBoard}>
        <DrugEquipmentSlot
          drug={selectedDrug}
          boost={drugBoost}
          isActive={catalogueFilter === 'drugs'}
          draggedData={draggedData}
          onActivate={onDrugActivate}
          onClear={onDrugClear}
          onBoostChange={onDrugBoostChange}
        />
        <div className={styles.weaponSlots}>
          {weaponSlots.map(renderEquipmentSlot)}
        </div>
      </div>
      <BodyTargets
        boardRef={boardRef}
        items={items}
        activeSpot={targetsEquipmentSlot(catalogueFilter) ? activeSpot : null}
        unmetSpots={unmetSpots}
        hasDrug={selectedDrug !== null}
        isDrugSelected={catalogueFilter === 'drugs'}
      />
    </div>
  );
};
