import type {
  CatalogItem,
  CatalogKit,
  ItemFields,
  KitFields,
  NewItem,
  NewKit,
} from '../services/catalog-admin.repo';

import { StatValues, type Stat } from '@/domain';
import { isWeaponType, type ItemType } from '@/feature/item';

/** Slots and weapons, as the admin picks them. */
export const ITEM_TYPE_LABELS: Record<ItemType, string> = {
  head: 'Tête',
  chest: 'Torse',
  legs: 'Jambes',
  feet: 'Pieds',
  secondary: 'Secondaire',
  '1handShot': 'Tir 1 main',
  '2handsShot': 'Tir 2 mains',
  '1handMelee': 'CaC 1 main',
  '2handsMelee': 'CaC 2 mains',
};

/** Every stat an effect or a prerequisite can name, in the enum order. */
export const STAT_KEYS = Object.keys(StatValues) as ReadonlyArray<Stat>;

export interface StatLine {
  property: Stat;
  value: number;
}

export const emptyItem = (): NewItem => ({
  id: '',
  name: '',
  image: '',
  tech: 0,
  integrity: 0,
  type: 'head',
  min_damage: null,
  max_damage: null,
  min_heal: null,
  max_heal: null,
  damage_bonus: null,
  hands: null,
  reach: null,
  hits_per_round: null,
  item_prerequisite: [],
  item_prerequisite_title: [],
  item_prerequisite_implant: [],
  item_prerequisite_race: [],
  item_effect: [],
});

export const emptyKit = (): NewKit => ({
  id: '',
  name: '',
  tech: 0,
  type: 'head',
  damage_bonus: 0,
  integrity_bonus: 0,
  reach_bonus: 0,
  kit_effect: [],
  kit_prerequisite: [],
  kit_prerequisite_title: [],
  kit_prerequisite_implant: [],
  kit_prerequisite_race: [],
});

/** Implant prerequisites without their implant (none stored) drop out. */
const knownImplants = (
  prerequisites: CatalogItem['item_prerequisite_implant'],
) => prerequisites.flatMap(({ implant }) => (implant ? [{ implant }] : []));

/** A stored item, as the editor holds it. */
export const itemToDraft = (item: CatalogItem): NewItem => ({
  ...item,
  item_prerequisite_implant: knownImplants(item.item_prerequisite_implant),
});

/** A stored kit, as the editor holds it. */
export const kitToDraft = (kit: CatalogKit): NewKit => ({
  ...kit,
  kit_prerequisite_implant: knownImplants(kit.kit_prerequisite_implant),
});

/** What PUT takes: the draft without its id (the id never changes). */
export const draftFields = <D extends { id: string }>({
  id: _id,
  ...fields
}: D): Omit<D, 'id'> => fields;

export const itemDraftFields = (draft: NewItem): ItemFields =>
  draftFields(draft);
export const kitDraftFields = (draft: NewKit): KitFields => draftFields(draft);

/** Whether the weapon fields apply: a weapon, or a value already set. */
export const showsWeaponFields = (draft: NewItem): boolean =>
  isWeaponType(draft.type) ||
  [
    draft.min_damage,
    draft.max_damage,
    draft.min_heal,
    draft.max_heal,
    draft.damage_bonus,
    draft.hands,
    draft.reach,
    draft.hits_per_round,
  ].some((value) => value !== null);

/** A number field: empty is null, anything else an integer (or null). */
export const parseOptionalInt = (text: string): number | null => {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  const value = Number(trimmed);
  return Number.isInteger(value) ? value : null;
};

/** A required number field: empty or invalid reads 0. */
export const parseInt0 = (text: string): number => parseOptionalInt(text) ?? 0;

/** The first stat a list does not hold yet (for "add a line"). */
export const nextFreeStat = (lines: ReadonlyArray<StatLine>): Stat | null =>
  STAT_KEYS.find((stat) => !lines.some(({ property }) => property === stat)) ??
  null;

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

/** Entries matching the search (name or id) and the type, by name. */
export const filterCatalogue = <
  E extends { id: string; name: string; type: ItemType },
>(
  entries: ReadonlyArray<E>,
  query: string,
  type: ItemType | 'all',
): ReadonlyArray<E> => {
  const search = normalize(query);
  return entries.filter(
    (entry) =>
      (type === 'all' || entry.type === type) &&
      (search === '' ||
        entry.id.toLowerCase().includes(search) ||
        normalize(entry.name).includes(search)),
  );
};

/** Toggles a value in a list (checkbox groups). */
export const toggle = <T>(list: ReadonlyArray<T>, value: T): Array<T> =>
  list.includes(value)
    ? list.filter((entry) => entry !== value)
    : [...list, value];
