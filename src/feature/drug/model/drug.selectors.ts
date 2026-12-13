import { useMemo } from 'react';

import { useDrug } from '../services';
import { boostDrug, computeDrugEffects } from './drug.rules';
import { useDrugBoost, useDrugId } from './drug.store';

export const useDrugEffects = () => {
  const drugId = useDrugId();
  const boost = useDrugBoost();
  const { data: drug } = useDrug(drugId);
  return useMemo(
    () => computeDrugEffects(drug && boostDrug(drug, boost)),
    [drug, boost],
  );
};
