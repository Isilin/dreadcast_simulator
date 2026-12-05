import { useMemo, useState } from 'react';

import {
  EMPTY_IMPLANT_FILTERS,
  MAX_IMPLANTS,
  computeImplantLevelCap,
  computeImplantsCount,
  describeImplantEffect,
  filterImplants,
  getImplantStats,
} from '../../model/implant.rules';
import {
  useImplantsActions,
  useImplantsState,
} from '../../model/implant.store';
import type { Implant } from '../../model/implant.types';
import { useImplants } from '../../services';
import { ImplantEffectsPopin } from '../ImplantEffectsPopin';
import { THUMBS } from '../ImplantIcon/thumbs';
import styles from './ImplantsPanel.module.css';

import { StatValues, type Stat } from '@/domain';
import { MinusIcon, PlusIcon, UiImage } from '@/ui';
import { ofName } from '@/utils/french';

interface ImplantRowProps {
  implant: Implant;
  level: number;
  cap: number;
  onChange: (level: number) => void;
}

const ImplantRow = ({ implant, level, cap, onChange }: ImplantRowProps) => (
  <li className={styles.row} data-active={level > 0}>
    <ImplantEffectsPopin
      implant={implant}
      level={level}
      className={styles.identity}
    >
      <UiImage
        src={THUMBS[implant.name]}
        alt=""
        decorative
        size={28}
        fit="contain"
        radius={4}
        wrapperClassName={styles.thumb}
      />
      <span className={styles.text}>
        <span className={styles.name}>{implant.name}</span>
        <span className={styles.effect}>
          {describeImplantEffect(implant, level)}
        </span>
      </span>
    </ImplantEffectsPopin>
    <div className={styles.stepper}>
      <button
        type="button"
        className={styles.step}
        aria-label={`Retirer un niveau ${ofName(implant.name)}`}
        disabled={level <= 0}
        onClick={() => onChange(level - 1)}
      >
        <MinusIcon />
      </button>
      {/* Straight to a level: Brute 8 was eight taps on the +. */}
      <label className={styles.level}>
        <span className="visuallyHidden">Niveau {ofName(implant.name)}</span>
        <select
          className={styles.levelSelect}
          value={level}
          onChange={(event) => onChange(Number(event.target.value))}
        >
          {Array.from({ length: implant.levelMax + 1 }, (_, value) => (
            <option key={value} value={value} disabled={value > cap}>
              {value}
            </option>
          ))}
        </select>
        <span className={styles.levelMax} aria-hidden="true">
          /{implant.levelMax}
        </span>
      </label>
      <button
        type="button"
        className={styles.step}
        aria-label={`Ajouter un niveau ${ofName(implant.name)}`}
        disabled={level >= cap}
        onClick={() => onChange(level + 1)}
      >
        <PlusIcon />
      </button>
    </div>
  </li>
);

/** What is left of the levels a character can install, in words. */
const describeRemaining = (remaining: number) => {
  if (remaining > 1) return `${remaining} restants`;
  if (remaining === 1) return '1 restant';
  if (remaining === 0) return 'Maximum atteint';
  return `${-remaining} de trop`;
};

export const ImplantsPanel = () => {
  const { data: implants = [], status } = useImplants();
  const levels = useImplantsState();
  const { setImplant } = useImplantsActions();
  const count = computeImplantsCount(levels);
  const [filters, setFilters] = useState(EMPTY_IMPLANT_FILTERS);
  const stats = useMemo(() => getImplantStats(implants), [implants]);
  const visibleImplants = filterImplants(implants, filters, levels);
  const isFiltered =
    filters.query !== '' || filters.stat !== null || filters.installedOnly;

  return (
    <div className={styles.panel}>
      {/* Levels, not implants: Brute 4 counts for 4 of the 58. */}
      <p
        className={styles.summary}
        data-status={
          count > MAX_IMPLANTS
            ? 'over'
            : count === MAX_IMPLANTS
              ? 'full'
              : undefined
        }
      >
        <span>
          Niveaux d’implants{' '}
          <strong className={styles.count}>
            {count} / {MAX_IMPLANTS}
          </strong>
        </span>
        <span className={styles.remaining}>
          {describeRemaining(MAX_IMPLANTS - count)}
        </span>
      </p>
      {/* Why a + greys out before an implant's own maximum. */}
      <p className={styles.message}>
        Un personnage porte {MAX_IMPLANTS} niveaux au plus, tous implants
        confondus ; chaque implant a aussi son propre maximum (n/max).
      </p>
      {/* About fifty implants: found by name or by the stat they boost. */}
      <div className={styles.filters}>
        <label className="visuallyHidden" htmlFor="implant-search">
          Rechercher un implant
        </label>
        <input
          id="implant-search"
          type="search"
          className={styles.search}
          value={filters.query}
          placeholder="Nom ou statistique"
          onChange={(event) =>
            setFilters({ ...filters, query: event.target.value })
          }
        />
        <label className={styles.statPicker}>
          <span className="visuallyHidden">Statistique</span>
          <select
            className={styles.statSelect}
            value={filters.stat ?? ''}
            onChange={(event) =>
              setFilters({
                ...filters,
                stat: (event.target.value || null) as Stat | null,
              })
            }
          >
            <option value="">Toutes les stats</option>
            {stats.map((stat) => (
              <option key={stat} value={stat}>
                {StatValues[stat].label}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.installed}>
          <input
            type="checkbox"
            checked={filters.installedOnly}
            onChange={(event) =>
              setFilters({ ...filters, installedOnly: event.target.checked })
            }
          />
          Installés
        </label>
      </div>
      {status === 'pending' ? (
        <p className={styles.message}>Chargement des implants...</p>
      ) : null}
      {status === 'error' ? (
        <p className={styles.message} role="alert">
          Implants indisponibles.
        </p>
      ) : null}
      <ul className={styles.list}>
        {visibleImplants.map((implant) => (
          <ImplantRow
            key={implant.name}
            implant={implant}
            level={levels[implant.name] ?? 0}
            cap={computeImplantLevelCap(levels, implant)}
            onChange={(level) => setImplant(implant.name, level)}
          />
        ))}
      </ul>
      {status === 'success' && visibleImplants.length === 0 && isFiltered ? (
        <div className={styles.empty}>
          <p className={styles.message}>Aucun implant ne correspond.</p>
          <button
            type="button"
            className={styles.emptyAction}
            onClick={() => setFilters(EMPTY_IMPLANT_FILTERS)}
          >
            Tout afficher
          </button>
        </div>
      ) : null}
    </div>
  );
};
