import { AdminRepositoryError } from './admin.repo';

import { callApi, type ApiCallOptions } from '@/utils/api-client';
import type {
  ItemFields,
  KitFields,
  NewItem,
  NewKit,
  RaceFields,
} from '@server/feature/catalog-admin/catalog-admin.schema';
import type { Item, Kit, Race } from '@server/feature/catalog/catalog.schema';

export type {
  Item as CatalogItem,
  ItemFields,
  Kit as CatalogKit,
  KitFields,
  NewItem,
  NewKit,
  Race as CatalogRace,
  RaceFields,
};

const errors = (
  failed: string,
): Pick<
  ApiCallOptions,
  'ErrorClass' | 'failed' | 'invalid' | 'apiMessage'
> => ({
  ErrorClass: AdminRepositoryError,
  failed: { code: 'ADMIN_CATALOGUE_REQUEST_FAILED', message: failed },
  invalid: { code: 'INVALID_ADMIN_PAYLOAD', message: 'Réponse illisible.' },
  apiMessage: true,
});

// --- Reads (fresh, never cached) ------------------------------------------------

export const fetchAdminItems = (signal?: AbortSignal): Promise<Item[]> =>
  callApi((client) => client.api.admin.items.$get(), {
    signal,
    ...errors('Impossible de récupérer les équipements.'),
  });

export const fetchAdminKits = (signal?: AbortSignal): Promise<Kit[]> =>
  callApi((client) => client.api.admin.kits.$get(), {
    signal,
    ...errors('Impossible de récupérer les kits.'),
  });

export const fetchAdminRaces = (signal?: AbortSignal): Promise<Race[]> =>
  callApi((client) => client.api.admin.races.$get(), {
    signal,
    ...errors('Impossible de récupérer les races.'),
  });

// --- Items ------------------------------------------------------------------

export const createItem = (item: NewItem): Promise<Item> =>
  callApi((client) => client.api.admin.items.$post({ json: item }), {
    ...errors('Impossible de créer cet équipement.'),
  });

export const updateItem = (id: string, fields: ItemFields): Promise<Item> =>
  callApi(
    (client) =>
      client.api.admin.items[':id'].$put({ param: { id }, json: fields }),
    { ...errors('Impossible d’enregistrer cet équipement.') },
  );

export const deleteItem = async (id: string): Promise<void> => {
  await callApi(
    (client) => client.api.admin.items[':id'].$delete({ param: { id } }),
    { ...errors('Impossible de supprimer cet équipement.') },
  );
};

// --- Kits -------------------------------------------------------------------

export const createKit = (kit: NewKit): Promise<Kit> =>
  callApi((client) => client.api.admin.kits.$post({ json: kit }), {
    ...errors('Impossible de créer ce kit.'),
  });

export const updateKit = (id: string, fields: KitFields): Promise<Kit> =>
  callApi(
    (client) =>
      client.api.admin.kits[':id'].$put({ param: { id }, json: fields }),
    { ...errors('Impossible d’enregistrer ce kit.') },
  );

export const deleteKit = async (id: string): Promise<void> => {
  await callApi(
    (client) => client.api.admin.kits[':id'].$delete({ param: { id } }),
    { ...errors('Impossible de supprimer ce kit.') },
  );
};

// --- Races ------------------------------------------------------------------

export const updateRace = (
  type: Race['type'],
  fields: RaceFields,
): Promise<Race> =>
  callApi(
    (client) =>
      client.api.admin.races[':type'].$put({
        param: { type },
        json: fields,
      }),
    { ...errors('Impossible d’enregistrer cette race.') },
  );
