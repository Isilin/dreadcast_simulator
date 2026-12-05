import {
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useState } from 'react';

import {
  getDragLabel,
  getDraggedData,
  getDropAnnouncement,
  getDropData,
} from './drag-drop.helpers';
import type { WorkbenchDragData } from './drag-drop.types';
import { handleDrop, type DropHandlerActions } from './drop.handler';

import type { ItemSpot } from '@/domain';
import type { Item } from '@/feature/item';

interface UseWorkbenchDndParams extends DropHandlerActions {
  activeItem: Item | null;
  /** Tech left on the active item: a kit costing more is refused. */
  remainingTech: number;
  onSpotChange: (spot: ItemSpot) => void;
  /** A target turned the drop down: why, to show on screen. */
  onRefuse?: (message: string) => void;
}

export const useWorkbenchDnd = ({
  activeItem,
  remainingTech,
  onSpotChange,
  onRefuse,
  ...actions
}: UseWorkbenchDndParams) => {
  const [draggedData, setDraggedData] = useState<WorkbenchDragData | null>(
    null,
  );
  const [dragAnnouncement, setDragAnnouncement] = useState('');
  // No keyboard sensor: by keyboard, a catalogue card is a button that
  // equips on the selected slot. A keyboard drag took Enter and Space from
  // that click and its arrow steps fought the catalogue's roving focus.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const onDragStart = ({ active }: DragStartEvent) => {
    const nextDraggedData = getDraggedData(active.data.current);
    setDraggedData(nextDraggedData);
    setDragAnnouncement(
      nextDraggedData
        ? `${getDragLabel(nextDraggedData)} sélectionné.`
        : 'Élément sélectionné.',
    );
  };

  const onDragOver = ({ over }: DragOverEvent) => {
    const dropData = getDropData(over?.data.current);
    if (!draggedData || !dropData) {
      setDragAnnouncement('Aucun emplacement compatible ciblé.');
      return;
    }

    setDragAnnouncement(getDropAnnouncement(draggedData, dropData));
  };

  const onDragCancel = () => {
    setDraggedData(null);
    setDragAnnouncement('Déplacement annulé.');
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const result = handleDrop({
      dragData: getDraggedData(active.data.current),
      dropData: getDropData(over?.data.current),
      activeItem,
      remainingTech,
      ...actions,
    });

    if (result.nextSpot) {
      onSpotChange(result.nextSpot);
    }
    // A refusal goes to the toast, a status region of its own: read once.
    if (result.refused && onRefuse) {
      onRefuse(result.message);
      setDragAnnouncement('');
    } else {
      setDragAnnouncement(result.message);
    }
    setDraggedData(null);
  };

  const accessibility = {
    announcements: {
      onDragStart: ({ active }: DragStartEvent) => {
        const dragData = getDraggedData(active.data.current);
        return dragData
          ? `${getDragLabel(dragData)} sélectionné.`
          : 'Élément sélectionné.';
      },
      onDragOver: ({ active, over }: DragOverEvent) => {
        const dragData = getDraggedData(active.data.current);
        const dropData = getDropData(over?.data.current);
        if (!dragData || !dropData) {
          return 'Aucun emplacement compatible ciblé.';
        }
        return getDropAnnouncement(dragData, dropData);
      },
      onDragEnd: ({ active, over }: DragEndEvent) => {
        const dragData = getDraggedData(active.data.current);
        const dropData = getDropData(over?.data.current);
        if (!dragData || !dropData) {
          return 'Élément non déplacé.';
        }
        return `${getDragLabel(dragData)} déplacé.`;
      },
      onDragCancel: () => 'Déplacement annulé.',
    },
  };

  return {
    accessibility,
    draggedData,
    dragAnnouncement,
    onDragCancel,
    onDragEnd,
    onDragOver,
    onDragStart,
    sensors,
  };
};
