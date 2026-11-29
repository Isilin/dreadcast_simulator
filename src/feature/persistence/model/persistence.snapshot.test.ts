import { beforeEach, describe, expect, it } from 'vite-plus/test';

import type { BuildSnapshot } from '../services/persistence.service';
import {
  createBuildSnapshot,
  isEmptyBuild,
  readBuildStoreState,
  resetBuildStores,
  restoreBuildToStores,
} from './persistence.snapshot';

import { useDrugStore } from '@/feature/drug/model/drug.store';
import { useImplantStore } from '@/feature/implant/model/implant.store';
import type { Item } from '@/feature/item';
import { useItemStore } from '@/feature/item/model/item.store';
import type { Kit } from '@/feature/kit';
import { useKitStore } from '@/feature/kit/model/kit.store';
import { useProfileStore } from '@/feature/profile/model/profile.store';
import { useTitleStore } from '@/feature/title/model/title.store';

const helmet = {
  id: 'casque',
  name: 'Casque',
  image: '',
  tech: 1,
  integrity: 10,
  type: 'Casque',
} as unknown as Item;
const sword = {
  id: 'sabre',
  name: 'Sabre',
  image: '',
  tech: 2,
  integrity: 20,
  type: 'Arme de contact',
  hands: 1,
} as unknown as Item;
const kit = {
  id: 'kit-blindage',
  name: 'Blindage',
  tech: 1,
  type: 'Casque',
  effects: [],
} as unknown as Kit;

/** Stores filled like a real build, without going through the setters' rules. */
const fillStores = () => {
  useProfileStore.getState().replaceProfile({ race: 'Orc', gender: 'female' });
  useImplantStore.getState().replaceImplants({
    ...useImplantStore.getState().implants,
    ...Object.fromEntries(
      Object.keys(useImplantStore.getState().implants)
        .slice(0, 3)
        .map((name, index) => [name, index + 1]),
    ),
  });
  useItemStore.getState().replaceItems({
    ...useItemStore.getState().items,
    head: helmet,
    rightArm: { ...sword, damageBonus: 3 },
  });
  useKitStore.getState().replaceKits({
    ...useKitStore.getState().kits,
    head: [{ kit, number: 2 }],
  });
  useDrugStore.getState().replaceDrug('drug-1');
  useTitleStore.getState().replaceTitles(['sentinelle']);
};

/** What jsonb gives back: same values, object keys in another order. */
const throughDatabase = (build: BuildSnapshot): BuildSnapshot =>
  JSON.parse(
    JSON.stringify(build, (_key, value: unknown) =>
      value && typeof value === 'object' && !Array.isArray(value)
        ? Object.fromEntries(Object.entries(value).reverse())
        : value,
    ),
  ) as BuildSnapshot;

beforeEach(() => {
  resetBuildStores();
});

describe('build snapshot', () => {
  it('restores every part of a build saved and read back', () => {
    fillStores();
    const before = readBuildStoreState();
    const snapshot = createBuildSnapshot('2', before, {
      name: 'PvP',
    } as BuildSnapshot);

    resetBuildStores();
    restoreBuildToStores(throughDatabase(snapshot), [helmet, sword], [kit]);

    expect(readBuildStoreState()).toEqual(before);
    expect(snapshot.name).toBe('PvP');
  });

  it('keeps the date of the last save until the next one', () => {
    const snapshot = createBuildSnapshot('1', readBuildStoreState(), {
      ...createBuildSnapshot('1', readBuildStoreState()),
      savedAt: 42,
    });

    expect(snapshot.savedAt).toBe(42);
    expect(
      createBuildSnapshot('1', readBuildStoreState()).savedAt,
    ).toBeUndefined();
  });

  it('tells an untouched build apart', () => {
    expect(isEmptyBuild(createBuildSnapshot('1', readBuildStoreState()))).toBe(
      true,
    );

    fillStores();
    expect(isEmptyBuild(createBuildSnapshot('1', readBuildStoreState()))).toBe(
      false,
    );
  });
});
