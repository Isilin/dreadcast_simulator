import { Field } from '@base-ui/react/field';
import { Select } from '@base-ui/react/select';
import { Fragment } from 'react';

import { describeRaceTraits, formatRace } from '../../model/profile.rules';
import { useProfileActions, useProfileState } from '../../model/profile.store';
import type { Race, RaceType } from '../../model/profile.types';
import { useRaces } from '../../services';
import styles from './RaceSelector.module.css';

import { CheckIcon, ChevronUpDownIcon } from '@/ui';

/** What sets a race apart, read before choosing it: "FOR +50 · INF −40". */
const RaceTraits = ({
  race,
  reference,
  className,
}: {
  race: Race | undefined;
  reference: Race | undefined;
  className: string;
}) => {
  if (!race) return null;
  const traits = describeRaceTraits(race, reference);
  return (
    <span className={className}>
      {traits.length === 0
        ? 'La référence des autres races'
        : traits.map(({ stat, tag, label, delta, change }, index) => (
            <Fragment key={stat}>
              {index > 0 ? ' · ' : null}
              <span data-sign={delta > 0 ? 'positive' : 'negative'}>
                <abbr title={label}>{tag}</abbr> {change}
              </span>
            </Fragment>
          ))}
    </span>
  );
};

export const RaceSelector = () => {
  const { race } = useProfileState();
  const { setRace } = useProfileActions();
  const { data: races, status } = useRaces();

  const raceItems = races?.map((r) => ({
    label: formatRace(r.type),
    value: r.type,
  }));
  const human = races?.find((r) => r.type === 'Humain');
  const current = races?.find((r) => r.type === (race || 'Humain'));

  const handleChange = (value: RaceType | null) => {
    if (value === null) return;

    const race = races?.find((r) => r.type === value);
    if (race) setRace(race.type);
  };

  return (
    <Field.Root className={styles.field}>
      <Field.Label className={styles.label}>Race</Field.Label>
      <Select.Root
        items={raceItems}
        value={race || 'Humain'}
        onValueChange={handleChange}
      >
        <Select.Trigger
          className={styles.Select}
          disabled={status === 'pending'}
        >
          <Select.Value />
          <Select.Icon className={styles.SelectIcon}>
            <ChevronUpDownIcon />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          {/* Always open below: aligning the selected race with the trigger
              moves the list up, under the header for the last races. */}
          <Select.Positioner
            className={styles.Positioner}
            side="bottom"
            sideOffset={8}
            alignItemWithTrigger={false}
          >
            <Select.ScrollUpArrow className={styles.ScrollArrow} />
            <Select.Popup className={styles.Popup}>
              {raceItems?.map(({ label, value }) => (
                <Select.Item key={label} value={value} className={styles.Item}>
                  <Select.ItemIndicator className={styles.ItemIndicator}>
                    <CheckIcon className={styles.ItemIndicatorIcon} />
                  </Select.ItemIndicator>
                  <Select.ItemText className={styles.ItemText}>
                    {label}
                  </Select.ItemText>
                  <RaceTraits
                    race={races?.find((r) => r.type === value)}
                    reference={human}
                    className={styles.ItemTraits}
                  />
                </Select.Item>
              ))}
            </Select.Popup>
            <Select.ScrollDownArrow className={styles.ScrollArrow} />
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <RaceTraits race={current} reference={human} className={styles.traits} />
    </Field.Root>
  );
};
