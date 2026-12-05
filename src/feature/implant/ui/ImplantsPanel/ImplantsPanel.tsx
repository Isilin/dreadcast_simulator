import {
  MAX_IMPLANTS,
  computeImplantLevelCap,
  computeImplantsCount,
  describeImplantEffect,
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

import { MinusIcon, PlusIcon, UiImage } from '@/ui';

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
        aria-label={`Retirer un niveau de ${implant.name}`}
        disabled={level <= 0}
        onClick={() => onChange(level - 1)}
      >
        <MinusIcon />
      </button>
      <span className={styles.level} aria-live="polite">
        {level}
        <span className={styles.levelMax}>/{implant.levelMax}</span>
      </span>
      <button
        type="button"
        className={styles.step}
        aria-label={`Ajouter un niveau de ${implant.name}`}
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
      {status === 'pending' ? (
        <p className={styles.message}>Chargement des implants...</p>
      ) : null}
      {status === 'error' ? (
        <p className={styles.message} role="alert">
          Implants indisponibles.
        </p>
      ) : null}
      <ul className={styles.list}>
        {implants.map((implant) => (
          <ImplantRow
            key={implant.name}
            implant={implant}
            level={levels[implant.name] ?? 0}
            cap={computeImplantLevelCap(levels, implant)}
            onChange={(level) => setImplant(implant.name, level)}
          />
        ))}
      </ul>
    </div>
  );
};
