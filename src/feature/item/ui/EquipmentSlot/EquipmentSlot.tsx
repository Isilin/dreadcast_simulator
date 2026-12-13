import { useDroppable } from '@dnd-kit/core';
import type { ReactNode } from 'react';

import { isWeaponType, itemMatchsSpot } from '../../model/item.rules';
import {
  DAMAGE_BONUS_VALUES,
  type DamageBonusType,
  type Item,
} from '../../model/item.types';
import styles from './EquipmentSlot.module.css';

import { StatValues, type ItemSpot, type StatModifier } from '@/domain';
import {
  PrerequisiteWarning,
  useUnmetPrerequisites,
} from '@/feature/prerequisite';
import { RemoveButton } from '@/ui/RemoveButton';
import { StatEffects } from '@/ui/StatEffects';

const HAND_SIDES = {
  rightArm: 'sa droite',
  leftArm: 'sa gauche',
} as const;

interface EquipmentSlotProps {
  spot: ItemSpot;
  spotLabel: string;
  item: Item | null;
  /** Kit management entry, shown under an equipped item. */
  kitControl?: ReactNode;
  /** Cumulative effects of the item and its kits. */
  effects?: StatModifier[];
  /** Right arm mirroring a two-handed weapon: shown greyed out. */
  isOffhand?: boolean;
  /** Flat damage added by the installed weapon kits. */
  kitDamageBonus?: number;
  /** Integrity added by the installed kits. */
  kitIntegrityBonus?: number;
  /** Reach added by the installed weapon kits. */
  kitReachBonus?: number;
  isActive: boolean;
  /** Key that selects the slot (1 to 7), shown while the keyboard is used. */
  shortcut?: string;
  draggedItem: Item | null;
  onActivate: (spot: ItemSpot) => void;
  onDamageBonusChange: (bonus: DamageBonusType) => void;
  onRemove: () => void;
}

export const EquipmentSlot = ({
  spot,
  spotLabel,
  item,
  kitControl,
  effects = [],
  isOffhand = false,
  kitDamageBonus = 0,
  kitIntegrityBonus = 0,
  kitReachBonus = 0,
  isActive,
  shortcut,
  draggedItem,
  onActivate,
  onDamageBonusChange,
  onRemove,
}: EquipmentSlotProps) => {
  const { setNodeRef, isOver } = useDroppable({
    id: `slot-${spot}`,
    data: { kind: 'item-slot', spot },
  });
  const isValidDrop = Boolean(
    draggedItem && itemMatchsSpot(draggedItem.type, spot),
  );
  const isDragActive = draggedItem !== null;
  const hasUnmetPrerequisites =
    useUnmetPrerequisites(item?.prerequisites).length > 0 && !isOffhand;

  return (
    <section
      ref={setNodeRef}
      className={styles.slot}
      data-active={isActive}
      data-drop-over={isOver}
      data-drop-valid={isValidDrop}
      data-drop-invalid={isDragActive && !isValidDrop}
      data-drag-active={isDragActive}
      data-offhand={isOffhand}
      data-prerequisites-unmet={hasUnmetPrerequisites}
      data-empty={!item}
      aria-label={`Emplacement ${spotLabel}`}
      data-spot={spot}
    >
      <div className={styles.header}>
        <button
          type="button"
          className={styles.control}
          onClick={() => onActivate(spot)}
          aria-label={`Sélectionner ${spotLabel}`}
          aria-pressed={isActive}
          aria-keyshortcuts={shortcut}
        >
          <span className={styles.name}>
            {shortcut ? (
              <kbd className="slotShortcut" aria-hidden="true">
                {shortcut}
              </kbd>
            ) : null}
            {spotLabel}
            {/* The character faces us: its right hand is on our left, and
                the line crosses the body to reach it. */}
            {spot in HAND_SIDES ? (
              <span className={styles.side}>
                {HAND_SIDES[spot as keyof typeof HAND_SIDES]}
              </span>
            ) : null}
          </span>
          <span className={styles.summary} data-empty={!item}>
            {item ? (
              <img
                className={styles.visual}
                src={item.image}
                alt=""
                loading="lazy"
              />
            ) : null}
            <span className={styles.details}>
              <strong>{item?.name ?? 'Aucun équipement'}</strong>
              {isOffhand ? (
                <span>Tenue à deux mains</span>
              ) : item ? (
                // Two pieces that wrap instead of an ellipsis in a narrow slot.
                <span className={styles.meta}>
                  <span>Tech {item.tech}</span>
                  <span
                    title={
                      kitIntegrityBonus !== 0
                        ? `Dont ${kitIntegrityBonus} des kits`
                        : undefined
                    }
                  >
                    Intégrité {item.integrity + kitIntegrityBonus}
                  </span>
                  {isWeaponType(item.type) && item.reach !== undefined ? (
                    <span
                      title={
                        kitReachBonus !== 0
                          ? `Dont ${kitReachBonus} des kits`
                          : undefined
                      }
                    >
                      Portée {item.reach + kitReachBonus}
                    </span>
                  ) : null}
                </span>
              ) : null}
            </span>
          </span>
        </button>
        {item && isWeaponType(item.type) && !isOffhand ? (
          <label className={styles.damageControl}>
            <span>Dégâts</span>
            <select
              value={item.damageBonus ?? 0}
              onChange={(event) =>
                onDamageBonusChange(
                  Number(event.target.value) as DamageBonusType,
                )
              }
            >
              {DAMAGE_BONUS_VALUES.map((bonus) => (
                <option key={bonus} value={bonus}>
                  +{bonus}
                </option>
              ))}
            </select>
            {kitDamageBonus !== 0 ? (
              <span
                className={styles.kitDamage}
                title="Bonus de dégâts des kits installés"
              >
                kits {kitDamageBonus < 0 ? '−' : '+'}
                {Math.abs(kitDamageBonus)}
              </span>
            ) : null}
          </label>
        ) : null}
      </div>
      {item && !isOffhand ? (
        <div
          className={styles.actions}
          data-with-warning={hasUnmetPrerequisites}
        >
          {hasUnmetPrerequisites ? (
            <PrerequisiteWarning prerequisites={item.prerequisites} />
          ) : null}
          {kitControl}
          <RemoveButton label={`Retirer ${item.name}`} onClick={onRemove} />
        </div>
      ) : null}
      {effects.length > 0 && !isOffhand ? (
        <div
          className={styles.effects}
          title={`Effets cumulés (équipement et kits) : ${effects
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
