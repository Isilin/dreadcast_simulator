import styles from './StatEffects.module.css';

import { formatStatChange, StatValues, type StatModifier } from '@/domain';

interface StatEffectsProps {
  effects: StatModifier[];
  /** Phrasing markup (spans), for a list inside a button. */
  inline?: boolean;
  /**
   * "delta": what a change would do (a comparison), in coloured text,
   * apart from the framed chips of what an item gives.
   */
  variant?: 'chip' | 'delta';
}

/** Compact buff / debuff list, e.g. "FOR +3 · AGI −1". */
export const StatEffects = ({
  effects,
  inline = false,
  variant = 'chip',
}: StatEffectsProps) => {
  if (effects.length === 0) return null;

  const List = inline ? 'span' : 'ul';
  const Entry = inline ? 'span' : 'li';

  return (
    <List
      className={styles.effects}
      data-variant={variant}
      aria-label={inline ? undefined : 'Effets'}
    >
      {effects.map(({ property, value }) => (
        <Entry
          key={property}
          className={styles.effect}
          data-sign={
            value > 0 ? 'positive' : value < 0 ? 'negative' : 'neutral'
          }
        >
          {/* The code fits the chip; its full name is on hover, and is what
              screen readers say ("Furtivité", not "FUR"). */}
          <abbr
            className={styles.tag}
            title={StatValues[property].label}
            aria-hidden="true"
          >
            {StatValues[property].tag}
          </abbr>
          <span className="visuallyHidden">{StatValues[property].label}</span>{' '}
          {formatStatChange(property, value) || '0'}
        </Entry>
      ))}
    </List>
  );
};
