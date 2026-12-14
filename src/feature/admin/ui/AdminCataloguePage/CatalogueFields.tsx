import { useId } from 'react';

import {
  nextFreeStat,
  parseInt0,
  parseOptionalInt,
  STAT_KEYS,
  toggle,
  type StatLine,
} from '../../model/catalogue-form.rules';
import base from '../AdminSubscriptionsPage/AdminSubscriptionsPage.module.css';
import styles from './AdminCataloguePage.module.css';

import { StatValues } from '@/domain';
import { ImplantNameValues, type ImplantName } from '@/feature/implant';
import { RaceTypeValues, type RaceType } from '@/feature/profile';
import { useTitles } from '@/feature/title';

// --- Numbers ----------------------------------------------------------------------

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}

/** A required integer. */
export const NumberField = ({
  label,
  value,
  onChange,
  min,
  max,
}: NumberFieldProps) => (
  <label className={base.field}>
    <span>{label}</span>
    <input
      className={base.input}
      type="number"
      step={1}
      min={min}
      max={max}
      value={value}
      onChange={(event) => onChange(parseInt0(event.target.value))}
      required
    />
  </label>
);

interface OptionalNumberFieldProps {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  min?: number;
  max?: number;
}

/** An integer that may be left empty (null). */
export const OptionalNumberField = ({
  label,
  value,
  onChange,
  min,
  max,
}: OptionalNumberFieldProps) => (
  <label className={base.field}>
    <span>{label}</span>
    <input
      className={base.input}
      type="number"
      step={1}
      min={min}
      max={max}
      value={value ?? ''}
      placeholder="—"
      onChange={(event) => onChange(parseOptionalInt(event.target.value))}
    />
  </label>
);

// --- Stat lines -------------------------------------------------------------------

interface StatLinesProps {
  legend: string;
  hint: string;
  lines: ReadonlyArray<StatLine>;
  onChange: (lines: Array<StatLine>) => void;
  /** 1 for prerequisites (a minimum); effects only refuse 0. */
  min?: number;
}

/** Effects or stat prerequisites: one value per stat. */
export const StatLines = ({
  legend,
  hint,
  lines,
  onChange,
  min,
}: StatLinesProps) => {
  const free = nextFreeStat(lines);
  const update = (index: number, line: StatLine) =>
    onChange(lines.map((entry, at) => (at === index ? line : entry)));

  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{legend}</legend>
      <p className={base.hint}>{hint}</p>
      {lines.map((line, index) => (
        <div className={styles.statLine} key={line.property}>
          <select
            className={base.input}
            aria-label={`${legend} : stat`}
            value={line.property}
            onChange={(event) =>
              update(index, {
                ...line,
                property: event.target.value as StatLine['property'],
              })
            }
          >
            {STAT_KEYS.map((stat) => (
              <option
                key={stat}
                value={stat}
                disabled={
                  stat !== line.property &&
                  lines.some(({ property }) => property === stat)
                }
              >
                {StatValues[stat].label}
              </option>
            ))}
          </select>
          <input
            className={base.input}
            type="number"
            step={1}
            min={min}
            aria-label={`${legend} : ${StatValues[line.property].label}`}
            value={line.value}
            onChange={(event) =>
              update(index, { ...line, value: parseInt0(event.target.value) })
            }
            required
          />
          <button
            type="button"
            className={base.danger}
            onClick={() => onChange(lines.filter((_, at) => at !== index))}
          >
            Retirer
          </button>
        </div>
      ))}
      {free ? (
        <button
          type="button"
          className={styles.add}
          onClick={() =>
            onChange([...lines, { property: free, value: min ?? 1 }])
          }
        >
          + Ajouter une stat
        </button>
      ) : null}
    </fieldset>
  );
};

// --- Choices ----------------------------------------------------------------------

interface ChoicesProps<T extends string> {
  legend: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  selected: ReadonlyArray<T>;
  onChange: (selected: Array<T>) => void;
}

/** A group of checkboxes. */
export const Choices = <T extends string>({
  legend,
  options,
  selected,
  onChange,
}: ChoicesProps<T>) => (
  <fieldset className={styles.group}>
    <legend className={styles.legend}>{legend}</legend>
    <div className={styles.choices}>
      {options.map((option) => (
        <label key={option.value} className={base.checkbox}>
          <input
            type="checkbox"
            checked={selected.includes(option.value)}
            onChange={() => onChange(toggle(selected, option.value))}
          />
          {option.label}
        </label>
      ))}
    </div>
  </fieldset>
);

// --- Prerequisites ------------------------------------------------------------------

export interface PrerequisiteLists {
  stats: ReadonlyArray<StatLine>;
  titles: ReadonlyArray<{ title_id: string }>;
  implants: ReadonlyArray<{ implant: { name: ImplantName } }>;
  races: ReadonlyArray<{ race: RaceType }>;
}

const IMPLANT_OPTIONS = ImplantNameValues.map((name) => ({
  value: name,
  label: name,
}));
const RACE_OPTIONS = RaceTypeValues.map((race) => ({
  value: race,
  label: race,
}));

/** Every prerequisite of an item or a kit: stats, titles, implants, races. */
export const Prerequisites = ({
  lists,
  onChange,
}: {
  lists: PrerequisiteLists;
  onChange: (lists: PrerequisiteLists) => void;
}) => {
  const titles = useTitles();
  const titleOptions = (titles.data ?? []).map((title) => ({
    value: title.id,
    label: title.name,
  }));
  // A title still required but gone from the catalogue stays visible.
  const missingTitles = lists.titles
    .filter(({ title_id }) => !titleOptions.some((o) => o.value === title_id))
    .map(({ title_id }) => ({ value: title_id, label: title_id }));

  return (
    <>
      <StatLines
        legend="Prérequis de stats"
        hint="Valeur minimale de la stat pour équiper."
        lines={lists.stats}
        min={1}
        onChange={(stats) => onChange({ ...lists, stats })}
      />
      {titleOptions.length + missingTitles.length > 0 ? (
        <Choices
          legend="Titres requis"
          options={[...titleOptions, ...missingTitles]}
          selected={lists.titles.map(({ title_id }) => title_id)}
          onChange={(selected) =>
            onChange({
              ...lists,
              titles: selected.map((title_id) => ({ title_id })),
            })
          }
        />
      ) : null}
      <Choices
        legend="Implants requis"
        options={IMPLANT_OPTIONS}
        selected={lists.implants.map(({ implant }) => implant.name)}
        onChange={(selected) =>
          onChange({
            ...lists,
            implants: selected.map((name) => ({ implant: { name } })),
          })
        }
      />
      <Choices
        legend="Races autorisées (aucune : toutes)"
        options={RACE_OPTIONS}
        selected={lists.races.map(({ race }) => race)}
        onChange={(selected) =>
          onChange({ ...lists, races: selected.map((race) => ({ race })) })
        }
      />
    </>
  );
};

// --- Image ------------------------------------------------------------------------

/** Path of the image, among those already served, with a preview. */
export const ImageField = ({
  value,
  onChange,
  known,
}: {
  value: string;
  onChange: (value: string) => void;
  known: ReadonlyArray<string>;
}) => {
  const id = useId();
  return (
    <div className={styles.imageField}>
      <label className={base.field}>
        <span>Image</span>
        <input
          className={base.input}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          list={`${id}-images`}
          placeholder="/assets/items/…webp"
          required
        />
        <datalist id={`${id}-images`}>
          {known.map((path) => (
            <option key={path} value={path} aria-label={path} />
          ))}
        </datalist>
        <span className={base.fieldNote}>
          Une image nouvelle doit d’abord être déployée dans
          public/assets/items.
        </span>
      </label>
      {value ? <img className={styles.preview} src={value} alt="" /> : null}
    </div>
  );
};
