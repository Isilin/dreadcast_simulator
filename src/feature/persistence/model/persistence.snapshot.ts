import {
  getDefaultBuildName,
  restoreItems,
  restoreKits,
  serializeItems,
  serializeKits,
  type BuildSnapshot,
} from '../services/persistence.service';
import { areBuildsEqual } from './persistence.selectors';

import {
  initialBoost as drugBoostInitialState,
  initialState as drugsInitialState,
  useDrugStore,
} from '@/feature/drug/model/drug.store';
import {
  initialState as implantsInitialState,
  useImplantStore,
} from '@/feature/implant/model/implant.store';
import type { Item } from '@/feature/item';
import {
  initialState as itemsInitialState,
  useItemStore,
} from '@/feature/item/model/item.store';
import type { Kit } from '@/feature/kit';
import {
  initialState as kitsInitialState,
  useKitStore,
} from '@/feature/kit/model/kit.store';
import {
  initialState as profileInitialState,
  useProfileStore,
} from '@/feature/profile/model/profile.store';
import {
  initialState as titlesInitialState,
  useTitleStore,
} from '@/feature/title/model/title.store';

export interface BuildStoreState {
  profile: typeof profileInitialState;
  implants: typeof implantsInitialState;
  items: typeof itemsInitialState;
  kits: typeof kitsInitialState;
  drug: typeof drugsInitialState;
  drugBoost: typeof drugBoostInitialState;
  titles: typeof titlesInitialState;
}

export const readBuildStoreState = (): BuildStoreState => ({
  profile: useProfileStore.getState().profile,
  implants: useImplantStore.getState().implants,
  items: useItemStore.getState().items,
  kits: useKitStore.getState().kits,
  drug: useDrugStore.getState().drug,
  drugBoost: useDrugStore.getState().boost,
  titles: useTitleStore.getState().titles,
});

/** The boost is saved only when the drug is boosted (not at +20). */
const serializeDrugBoost = (boost: typeof drugBoostInitialState) =>
  boost === drugBoostInitialState ? {} : { drugBoost: boost };

/**
 * Build of the stores, with the name of the slot's build. `savedAt` stays
 * the date of the last save until this one is saved.
 */
export const createBuildSnapshot = (
  slot: string,
  state: BuildStoreState,
  previousBuild?: BuildSnapshot,
): BuildSnapshot => ({
  profile: state.profile,
  implants: state.implants,
  items: serializeItems(state.items),
  kits: serializeKits(state.kits),
  drug: state.drug,
  ...serializeDrugBoost(state.drugBoost),
  titles: state.titles,
  name: previousBuild?.name ?? getDefaultBuildName(slot),
  savedAt: previousBuild?.savedAt,
});

const initialStoreState: BuildStoreState = {
  profile: profileInitialState,
  implants: implantsInitialState,
  items: itemsInitialState,
  kits: kitsInitialState,
  drug: drugsInitialState,
  drugBoost: drugBoostInitialState,
  titles: titlesInitialState,
};

/** A build nobody touched: nothing worth keeping. */
export const isEmptyBuild = (build: BuildSnapshot): boolean =>
  areBuildsEqual(build, createBuildSnapshot('1', initialStoreState));

export const restoreBuildToStores = (
  build: BuildSnapshot,
  allItems: Item[],
  allKits: Kit[],
): void => {
  useProfileStore.getState().replaceProfile(build.profile);
  useImplantStore.getState().replaceImplants(build.implants);
  useItemStore.getState().replaceItems(restoreItems(build.items, allItems));
  useKitStore.getState().replaceKits(restoreKits(build.kits, allKits));
  useDrugStore.getState().replaceDrug(build.drug ?? drugsInitialState);
  useDrugStore.getState().replaceBoost(
    build.drugBoost ?? drugBoostInitialState,
  );
  useTitleStore.getState().replaceTitles(build.titles ?? titlesInitialState);
};

export const resetBuildStores = (): void => {
  useProfileStore.getState().replaceProfile(profileInitialState);
  useImplantStore.getState().replaceImplants(implantsInitialState);
  useItemStore.getState().replaceItems(itemsInitialState);
  useKitStore.getState().replaceKits(kitsInitialState);
  useDrugStore.getState().replaceDrug(drugsInitialState);
  useDrugStore.getState().replaceBoost(drugBoostInitialState);
  useTitleStore.getState().replaceTitles(titlesInitialState);
};

/** Puts a state read by `readBuildStoreState` back into the stores. */
export const writeBuildStoreState = (state: BuildStoreState): void => {
  useProfileStore.getState().replaceProfile(state.profile);
  useImplantStore.getState().replaceImplants(state.implants);
  useItemStore.getState().replaceItems(state.items);
  useKitStore.getState().replaceKits(state.kits);
  useDrugStore.getState().replaceDrug(state.drug);
  useDrugStore.getState().replaceBoost(state.drugBoost);
  useTitleStore.getState().replaceTitles(state.titles);
};

/** Same stores state: every store holds the same object as before. */
export const isSameStoreState = (
  a: BuildStoreState,
  b: BuildStoreState,
): boolean =>
  a.profile === b.profile &&
  a.implants === b.implants &&
  a.items === b.items &&
  a.kits === b.kits &&
  a.drug === b.drug &&
  a.drugBoost === b.drugBoost &&
  a.titles === b.titles;
