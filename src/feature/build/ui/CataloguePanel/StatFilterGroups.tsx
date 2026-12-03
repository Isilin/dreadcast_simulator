import {
  PresetSpecializationValues,
  type PresetSpecialization,
} from '../../model/catalogue-filters.rules';
import styles from './CataloguePanel.module.css';

import { SPECIALIZATION_LABELS, StatValues, type Stat } from '@/domain';

interface StatFilterGroupsProps {
  /** Stats given as a bonus by the catalogue. */
  bonusStats: Stat[];
  selectedStats: Stat[];
  isSpecializationActive: (specialization: PresetSpecialization) => boolean;
  canApplySpecialization: (specialization: PresetSpecialization) => boolean;
  onToggleSpecialization: (specialization: PresetSpecialization) => void;
  onToggleStat: (stat: Stat) => void;
}

/** Specialization presets and stat bonus chips of a catalogue. */
export const StatFilterGroups = ({
  bonusStats,
  selectedStats,
  isSpecializationActive,
  canApplySpecialization,
  onToggleSpecialization,
  onToggleStat,
}: StatFilterGroupsProps) => {
  // Selected stats stay visible even when no item gives them.
  const stats = (Object.keys(StatValues) as Stat[]).filter(
    (stat) => bonusStats.includes(stat) || selectedStats.includes(stat),
  );

  const activeSpecialization =
    PresetSpecializationValues.find(isSpecializationActive) ?? null;

  return (
    <>
      {/* One line instead of eight chips: the results stay in view. */}
      <label className={styles.slotPicker}>
        <span className={styles.slotPickerLabel}>Spécialisation</span>
        <select
          className={styles.slotSelect}
          value={activeSpecialization ?? ''}
          onChange={(event) => {
            const next = event.target.value as PresetSpecialization | '';
            // A new preset replaces the stats; none removes the current one.
            if (next) onToggleSpecialization(next);
            else if (activeSpecialization)
              onToggleSpecialization(activeSpecialization);
          }}
        >
          <option value="">Toutes</option>
          {PresetSpecializationValues.map((specialization) => (
            <option
              key={specialization}
              value={specialization}
              disabled={!canApplySpecialization(specialization)}
            >
              {SPECIALIZATION_LABELS[specialization]}
            </option>
          ))}
        </select>
      </label>

      <fieldset className={styles.filterGroup}>
        <legend className={styles.filterLegend}>Bonus de stat</legend>
        <div className={styles.chips}>
          {stats.map((stat) => (
            <button
              key={stat}
              type="button"
              className={styles.chip}
              title={StatValues[stat].label}
              aria-label={`${StatValues[stat].label} (${StatValues[stat].tag})`}
              aria-pressed={selectedStats.includes(stat)}
              onClick={() => onToggleStat(stat)}
            >
              {StatValues[stat].tag}
            </button>
          ))}
        </div>
      </fieldset>
    </>
  );
};
