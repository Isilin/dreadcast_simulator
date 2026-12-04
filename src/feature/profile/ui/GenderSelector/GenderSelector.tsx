import { Fieldset } from '@base-ui/react/fieldset';
import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';

import { GENDER_LABELS } from '../../model/profile.rules';
import { useProfileActions, useProfileState } from '../../model/profile.store';
import type { Gender } from '../../model/profile.types';
import styles from './GenderSelector.module.css';

/**
 * Two radios under one legend: a fieldset names the group, and each radio is
 * named by the label that wraps it (the symbol is decoration).
 */
export const GenderSelector = () => {
  const { gender } = useProfileState();
  const { setGender } = useProfileActions();

  return (
    <Fieldset.Root
      className={styles.field}
      render={
        <RadioGroup
          value={gender}
          onValueChange={(value) => setGender(value as Gender)}
        />
      }
    >
      <Fieldset.Legend className={styles.label}>Genre</Fieldset.Legend>
      <div className={styles.RadioGroup}>
        <label className={styles.Item}>
          <Radio.Root value="male" className={styles.Radio}>
            <Radio.Indicator className={styles.Indicator} />
          </Radio.Root>
          {GENDER_LABELS.male} <span aria-hidden="true">♂</span>
        </label>

        <label className={styles.Item}>
          <Radio.Root value="female" className={styles.Radio}>
            <Radio.Indicator className={styles.Indicator} />
          </Radio.Root>
          {GENDER_LABELS.female} <span aria-hidden="true">♀</span>
        </label>
      </div>
    </Fieldset.Root>
  );
};
