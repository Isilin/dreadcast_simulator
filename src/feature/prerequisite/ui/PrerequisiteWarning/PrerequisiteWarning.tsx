import { useMemo } from 'react';

import {
  findUnmetPrerequisites,
  formatPrerequisite,
  formatPrerequisiteShort,
  prerequisiteKey,
} from '../../model/prerequisite.rules';
import {
  usePrerequisiteContext,
  useUnmetPrerequisites,
} from '../../model/prerequisite.selectors';
import type { Prerequisite } from '../../model/prerequisite.types';
import styles from './PrerequisiteWarning.module.css';

import { useTitleNames } from '@/feature/title';
import { WarningIcon } from '@/ui/Icon';
import { Popover } from '@/ui/Popover';

interface PrerequisiteWarningProps {
  prerequisites: Prerequisite[] | undefined;
  /** Shows "n prérequis manquant(s)" next to the icon. */
  showCount?: boolean;
  className?: string;
  /**
   * -1 in a catalogue card, whose own text already says what is missing:
   * one tab stop per card broke the grid's single stop.
   */
  tabIndex?: number;
}

const formatUnmetCount = (count: number): string =>
  `${count} prérequis manquant${count > 1 ? 's' : ''}`;

/**
 * Red warning when some prerequisites are not met. A tap, a click or a hover
 * opens the missing ones: a tooltip never showed on a touch screen. Renders
 * nothing when every prerequisite is met.
 */
export const PrerequisiteWarning = ({
  prerequisites,
  showCount = false,
  className,
  tabIndex,
}: PrerequisiteWarningProps) => {
  const context = usePrerequisiteContext();
  const titleNames = useTitleNames();
  const unmet = useMemo(
    () => findUnmetPrerequisites(prerequisites, context),
    [context, prerequisites],
  );

  if (unmet.length === 0) {
    return null;
  }

  const label = formatUnmetCount(unmet.length);

  return (
    <Popover
      openOnHover
      popupClassName={styles.popup}
      title={<span className={styles.title}>Prérequis manquants</span>}
      trigger={
        <button
          type="button"
          className={
            className ? `${styles.trigger} ${className}` : styles.trigger
          }
          aria-label={`${label} : voir le détail`}
          tabIndex={tabIndex}
        >
          <WarningIcon className={styles.icon} />
          {showCount ? (
            <span className={styles.count} aria-hidden="true">
              {label}
            </span>
          ) : null}
        </button>
      }
    >
      <ul className={styles.list}>
        {unmet.map((prerequisite) => (
          <li key={prerequisiteKey(prerequisite)}>
            {formatPrerequisite(prerequisite, context, titleNames)}
          </li>
        ))}
      </ul>
    </Popover>
  );
};

interface PrerequisiteSummaryProps {
  prerequisites: Prerequisite[] | undefined;
  className?: string;
}

/**
 * What is missing, written out on the card itself: "Requis : AGI 120,
 * PER 120". Nothing when every prerequisite is met.
 */
export const PrerequisiteSummary = ({
  prerequisites,
  className,
}: PrerequisiteSummaryProps) => {
  const unmet = useUnmetPrerequisites(prerequisites);
  const { pureStats } = usePrerequisiteContext();
  const titleNames = useTitleNames();
  if (unmet.length === 0) return null;

  return (
    <span
      className={className ? `${styles.summary} ${className}` : styles.summary}
    >
      Requis :{' '}
      {unmet
        .map((prerequisite) =>
          formatPrerequisiteShort(prerequisite, titleNames, pureStats),
        )
        .join(', ')}
    </span>
  );
};
