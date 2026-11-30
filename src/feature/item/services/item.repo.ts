import type { Item } from '../model/item.types';
import { ITEM_REPOSITORY_ERROR_CODE, ItemRepositoryError } from './item.errors';
import { toDomain } from './item.mapper';

import { callApi } from '@/utils/api-client';

export const fetchItems = async (signal?: AbortSignal): Promise<Item[]> => {
  const items = await callApi((client) => client.api.items.$get(), {
    signal,
    ErrorClass: ItemRepositoryError,
    failed: {
      code: ITEM_REPOSITORY_ERROR_CODE.FETCH_ITEMS_FAILED,
      message: 'Impossible de récupérer la liste des équipements.',
    },
    invalid: {
      code: ITEM_REPOSITORY_ERROR_CODE.INVALID_ITEMS_PAYLOAD,
      message: 'Le format des items recus est invalide.',
    },
  });

  return items.map(toDomain);
};
