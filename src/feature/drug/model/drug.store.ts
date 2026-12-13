import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';

import {
  DEFAULT_DRUG_BOOST,
  type DrugBoost,
  type DrugsState,
} from './drug.types';

interface DrugStore {
  drug: DrugsState;
  /** Bonus of a boostable drug: +20 as sold, +25 or +30 boosted. */
  boost: DrugBoost;
  setDrug: (id: DrugsState) => void;
  replaceDrug: (state: DrugsState) => void;
  setBoost: (boost: DrugBoost) => void;
  replaceBoost: (boost: DrugBoost) => void;
}

export type DrugActions = Pick<
  DrugStore,
  'setDrug' | 'replaceDrug' | 'setBoost' | 'replaceBoost'
>;

export const initialState: DrugsState = null;
export const initialBoost: DrugBoost = DEFAULT_DRUG_BOOST;

export const useDrugStore = create<DrugStore>((set) => ({
  drug: initialState,
  boost: initialBoost,
  setDrug: (drug) => set({ drug }),
  replaceDrug: (drug) => set({ drug }),
  setBoost: (boost) => set({ boost }),
  replaceBoost: (boost) => set({ boost }),
}));

export const useDrugId = (): DrugsState => useDrugStore((s) => s.drug);

export const useDrugBoost = (): DrugBoost => useDrugStore((s) => s.boost);

export const useDrugActions = (): DrugActions =>
  useDrugStore(
    useShallow((s) => ({
      setDrug: s.setDrug,
      replaceDrug: s.replaceDrug,
      setBoost: s.setBoost,
      replaceBoost: s.replaceBoost,
    })),
  );
