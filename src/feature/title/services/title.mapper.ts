import type { Title } from '../model/title.types';

import type { Title as TitleDto } from '@server/feature/catalog/catalog.schema';

export const toDomain = (dto: TitleDto): Title => ({
  id: dto.id,
  name: dto.name,
});
