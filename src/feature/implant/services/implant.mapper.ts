import type { Implant } from '../model/implant.types';

import { StatValues, type Stat } from '@/domain';
import type { Implant as ImplantDto } from '@server/feature/catalog/catalog.schema';

/** Internal stats (protection) are stored, not shown: the app leaves them. */
const isShownStat = (attribute: string): attribute is Stat =>
  attribute in StatValues;

export const toDomain = (dto: ImplantDto): Implant => ({
  id: dto.id,
  name: dto.name,
  levelMax: dto.level_max,
  attributes: dto.implant_attribute
    .map((item) => item.attribute)
    .filter(isShownStat),
  valuePerLevel: Array.from({ length: dto.level_max }, (_, index) => {
    const level = index + 1;
    const valueForLevel = dto.implant_value.find(
      (item) => item.level === level,
    );
    return valueForLevel?.value ?? 0;
  }),
});
