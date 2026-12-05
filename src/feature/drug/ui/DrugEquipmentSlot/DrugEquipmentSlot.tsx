import { useDroppable } from '@dnd-kit/core';

import type { Drug } from '../../model/drug.types';
import styles from './DrugEquipmentSlot.module.css';

import { StatValues } from '@/domain';
import { RemoveButton } from '@/ui/RemoveButton';
import { StatEffects } from '@/ui/StatEffects';

interface DraggedData {
  kind: string;
}

interface DrugEquipmentSlotProps {
  drug: Drug | null;
  isActive: boolean;
  draggedData: DraggedData | null;
  onActivate: () => void;
  onClear: () => void;
}

export const DrugEquipmentSlot = ({
  drug,
  isActive,
  draggedData,
  onActivate,
  onClear,
}: DrugEquipmentSlotProps) => {
  const { setNodeRef: setDropNodeRef, isOver } = useDroppable({
    id: 'drug-slot',
    data: { kind: 'drug-slot' },
  });
  const isDragActive =
    draggedData?.kind === 'item' || draggedData?.kind === 'drug';
  const isValidDrop = draggedData?.kind === 'drug';

  return (
    <section
      ref={setDropNodeRef}
      className={styles.slot}
      data-active={isActive}
      data-drop-over={isOver}
      data-drop-valid={isValidDrop}
      data-drop-invalid={isDragActive && !isValidDrop}
      data-drag-active={isDragActive}
      data-empty={!drug}
      aria-label="Emplacement drogue"
      data-spot="drug"
    >
      <div className={styles.header}>
        <button
          type="button"
          className={styles.control}
          onClick={onActivate}
          aria-label="Sélectionner l’emplacement drogue"
          aria-pressed={isActive}
          aria-keyshortcuts="8"
        >
          <span className={styles.name}>
            <kbd className="slotShortcut" aria-hidden="true">
              8
            </kbd>
            Drogue
          </span>
          <span className={styles.summary} data-empty={!drug}>
            {drug ? (
              <img
                className={styles.visual}
                src={drug.image}
                alt=""
                loading="lazy"
              />
            ) : null}
            <span className={styles.details}>
              <strong>{drug?.name ?? 'Aucune drogue active'}</strong>
              {drug ? <span>Substance active</span> : null}
            </span>
          </span>
        </button>
        {drug ? (
          <RemoveButton
            className={styles.remove}
            label={`Désactiver ${drug.name}`}
            onClick={onClear}
          />
        ) : null}
      </div>
      {drug && drug.sideEffects.length > 0 ? (
        <div
          className={styles.effects}
          title={`Effets de la drogue : ${drug.sideEffects
            .map(
              ({ property, value }) =>
                `${StatValues[property].tag} ${value > 0 ? '+' : ''}${value}`,
            )
            .join(', ')}`}
        >
          <StatEffects effects={drug.sideEffects} />
        </div>
      ) : null}
    </section>
  );
};
