import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query';

import {
  createItem,
  createKit,
  deleteItem,
  deleteKit,
  fetchAdminItems,
  fetchAdminKits,
  fetchAdminRaces,
  updateItem,
  updateKit,
  updateRace,
  type CatalogRace,
  type ItemFields,
  type KitFields,
  type NewItem,
  type NewKit,
  type RaceFields,
} from './catalog-admin.repo';

const catalogAdminKeys = {
  items: ['admin', 'catalogue', 'items'] as const,
  kits: ['admin', 'catalogue', 'kits'] as const,
  races: ['admin', 'catalogue', 'races'] as const,
};

/** Keys of the public catalogue (item, kit and profile features). */
const PUBLIC_KEYS = {
  items: ['items'],
  kits: ['kits'],
  races: ['races'],
} as const;

export const useAdminItems = () =>
  useQuery({
    queryKey: catalogAdminKeys.items,
    queryFn: ({ signal }) => fetchAdminItems(signal),
  });

export const useAdminKits = () =>
  useQuery({
    queryKey: catalogAdminKeys.kits,
    queryFn: ({ signal }) => fetchAdminKits(signal),
  });

export const useAdminRaces = () =>
  useQuery({
    queryKey: catalogAdminKeys.races,
    queryFn: ({ signal }) => fetchAdminRaces(signal),
  });

/** After a write: the admin list and the simulator's own copy. */
const useRefetch = (...keys: ReadonlyArray<QueryKey>) => {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
};

const useRefetchItems = () =>
  useRefetch(catalogAdminKeys.items, PUBLIC_KEYS.items);
const useRefetchKits = () =>
  useRefetch(catalogAdminKeys.kits, PUBLIC_KEYS.kits);

export const useSaveItem = () => {
  const refetch = useRefetchItems();
  return useMutation({
    mutationFn: (
      save:
        | { kind: 'create'; item: NewItem }
        | { kind: 'update'; id: string; fields: ItemFields },
    ) =>
      save.kind === 'create'
        ? createItem(save.item)
        : updateItem(save.id, save.fields),
    onSuccess: refetch,
  });
};

export const useDeleteItem = () => {
  const refetch = useRefetchItems();
  return useMutation({ mutationFn: deleteItem, onSuccess: refetch });
};

export const useSaveKit = () => {
  const refetch = useRefetchKits();
  return useMutation({
    mutationFn: (
      save:
        | { kind: 'create'; kit: NewKit }
        | { kind: 'update'; id: string; fields: KitFields },
    ) =>
      save.kind === 'create'
        ? createKit(save.kit)
        : updateKit(save.id, save.fields),
    onSuccess: refetch,
  });
};

export const useDeleteKit = () => {
  const refetch = useRefetchKits();
  return useMutation({ mutationFn: deleteKit, onSuccess: refetch });
};

export const useUpdateRace = () => {
  const refetch = useRefetch(catalogAdminKeys.races, PUBLIC_KEYS.races);
  return useMutation({
    mutationFn: ({
      type,
      fields,
    }: {
      type: CatalogRace['type'];
      fields: RaceFields;
    }) => updateRace(type, fields),
    onSuccess: refetch,
  });
};
