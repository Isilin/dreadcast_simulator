import { useDroppable } from '@dnd-kit/core';

import {
  boostDrug,
  isBoostableDrug,
  isDrugBoost,
} from '../../model/drug.rules';
import {
  DEFAULT_DRUG_BOOST,
  DRUG_BOOSTS,
  type Drug,
  type DrugBoost,
} from '../../model/drug.types';
import styles from './DrugEquipmentSlot.module.css';

import { StatValues } from '@/domain';
import { RemoveButton } from '@/ui/RemoveButton';
import { StatEffects } from '@/ui/StatEffects';

interface DraggedData {
  kind: string;
}

interface DrugEquipmentSlotProps {
  drug: Drug | null;
  /** Bonus of a boostable drug: +20 as sold, +25 or +30 boosted. */
  boost: DrugBoost;
  isActive: boolean;
  draggedData: DraggedData | null;
  onActivate: () => void;
  onClear: () => void;
  onBoostChange: (boost: DrugBoost) => void;
}

export const DrugEquipmentSlot = ({
  drug,
  boost,
  isActive,
  draggedData,
  onActivate,
  onClear,
  onBoostChange,
}: DrugEquipmentSlotProps) => {
  const isBoostable = isBoostableDrug(drug);
  const effects = drug ? boostDrug(drug, boost).sideEffects : [];
  const status =
    isBoostable && boost !== DEFAULT_DRUG_BOOST
      ? `Boostée +${boost}`
      : 'Substance active';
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
              {drug ? <span>{status}</span> : null}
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
        {drug && isBoostable ? (
          <label className={styles.boost}>
            <span className="visuallyHidden">Bonus de {drug.name}</span>
            <select
              value={boost}
              onChange={(event) => {
                const next = Number(event.target.value);
                if (isDrugBoost(next)) onBoostChange(next);
              }}
            >
              {DRUG_BOOSTS.map((value) => (
                <option key={value} value={value}>
                  +{value}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      {drug && effects.length > 0 ? (
        <div
          className={styles.effects}
          title={`Effets de la drogue : ${effects
            .map(
              ({ property, value }) =>
                `${StatValues[property].tag} ${value > 0 ? '+' : ''}${value}`,
            )
            .join(', ')}`}
        >
          <StatEffects effects={effects} />
        </div>
      ) : null}
    </section>
  );
};
