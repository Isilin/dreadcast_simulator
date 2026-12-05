import type { WorkbenchDragData, WorkbenchDropTarget } from './drag-drop.types';
import { workbenchSlotLabels } from './workbench.types';

import type { ItemSpot } from '@/domain';
import { getEquippedSpot, isWeaponType, itemMatchsSpot } from '@/feature/item';
import type { Item } from '@/feature/item';
import { canAffordKit, describeTechShortfall, type Kit } from '@/feature/kit';

export interface DropHandlerActions {
  setItem: (spot: ItemSpot, item: Item) => void;
  addKit: (spot: ItemSpot, kit: Kit) => void;
  setDrug: (id: string | null) => void;
}

export interface DropHandlerArgs extends DropHandlerActions {
  dragData: WorkbenchDragData | null;
  dropData: WorkbenchDropTarget | null;
  activeItem: Item | null;
  /** Tech left on the active item: a kit costing more is refused. */
  remainingTech: number;
}

export interface DropHandlerResult {
  message: string;
  nextSpot?: ItemSpot;
  /** Dropped on a target that turned it down: said on screen too. */
  refused?: true;
}

/** Where an item goes, said when it is dropped anywhere else. */
const describeItemPlace = (item: Item): string => {
  if (isWeaponType(item.type))
    return `${item.name} se tient en main gauche ou droite.`;
  const label = workbenchSlotLabels[item.type as ItemSpot] as
    | string
    | undefined;
  return label
    ? `${item.name} se porte sur ${label}.`
    : `${item.name} ne va pas sur cet emplacement.`;
};

const describeRefusal = (
  dragData: WorkbenchDragData,
  activeItem: Item | null,
): string => {
  if (dragData.kind === 'item') return describeItemPlace(dragData.item);
  if (dragData.kind === 'drug')
    return `${dragData.drug.name} se prend sur l’emplacement drogue.`;
  return activeItem
    ? `${dragData.kit.name} ne va pas sur ${activeItem.name}.`
    : `${dragData.kit.name} se pose sur un équipement : équipez-en un d’abord.`;
};

export const handleDrop = ({
  dragData,
  dropData,
  activeItem,
  remainingTech,
  setItem,
  addKit,
  setDrug,
}: DropHandlerArgs): DropHandlerResult => {
  if (!dragData || !dropData) {
    return { message: 'Élément non déplacé.' };
  }

  if (
    dragData.kind === 'item' &&
    dropData.kind === 'item-slot' &&
    itemMatchsSpot(dragData.item.type, dropData.spot)
  ) {
    setItem(dropData.spot, dragData.item);
    return {
      message: `${dragData.item.name} équipé sur ${workbenchSlotLabels[dropData.spot]}.`,
      nextSpot: getEquippedSpot(dropData.spot, dragData.item),
    };
  }

  if (
    dragData.kind === 'kit' &&
    dropData.kind === 'kit-rack' &&
    activeItem?.type === dragData.kit.type
  ) {
    if (!canAffordKit(dragData.kit.tech, remainingTech)) {
      return {
        message: describeTechShortfall(dragData.kit.tech, remainingTech),
        refused: true,
      };
    }
    addKit(dropData.spot, dragData.kit);
    return {
      message: `${dragData.kit.name} ajouté à ${workbenchSlotLabels[dropData.spot]}.`,
      nextSpot: dropData.spot,
    };
  }

  if (dragData.kind === 'drug' && dropData.kind === 'drug-slot') {
    setDrug(dragData.drug.id);
    return { message: `${dragData.drug.name} activée.` };
  }

  return { message: describeRefusal(dragData, activeItem), refused: true };
};
