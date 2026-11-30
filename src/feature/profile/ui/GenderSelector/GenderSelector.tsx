import { Field } from '@base-ui/react/field';
import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';

import { GENDER_LABELS } from '../../model/profile.rules';
import { useProfileActions, useProfileState } from '../../model/profile.store';
import type { Gender } from '../../model/profile.types';
import styles from './GenderSelector.module.css';

export const GenderSelector = () => {
  const { gender } = useProfileState();
  const { setGender } = useProfileActions();

  return (
    <Field.Root className={styles.field}>
      <Field.Label className={styles.label}>Genre</Field.Label>
      <RadioGroup
        defaultValue="male"
        className={styles.RadioGroup}
        value={gender}
        onValueChange={(value) => setGender(value as Gender)}
      >
        <label className={styles.Item}>
          <Radio.Root value="male" className={styles.Radio}>
            <Radio.Indicator className={styles.Indicator} />
          </Radio.Root>
          {GENDER_LABELS.male} ♂
        </label>

        <label className={styles.Item}>
          <Radio.Root value="female" className={styles.Radio}>
            <Radio.Indicator className={styles.Indicator} />
          </Radio.Root>
          {GENDER_LABELS.female} ♀
        </label>
      </RadioGroup>
    </Field.Root>
  );
};
