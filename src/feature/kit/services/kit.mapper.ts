import type { Kit } from '../model';

import { toPrerequisites } from '@/feature/prerequisite';
import type { Kit as KitDto } from '@server/feature/catalog/catalog.schema';

export const toDomain = (dto: KitDto): Kit => {
  const prerequisites = toPrerequisites({
    stats: dto.kit_prerequisite,
    titles: dto.kit_prerequisite_title,
    implants: dto.kit_prerequisite_implant,
    races: dto.kit_prerequisite_race,
  });

  return {
    id: dto.id,
    name: dto.name,
    tech: dto.tech,
    type: dto.type,
    // A catalogue cached from an older API (up to 1 h) lacks the bonuses.
    damageBonus: (dto.damage_bonus as number | undefined) ?? 0,
    integrityBonus: (dto.integrity_bonus as number | undefined) ?? 0,
    reachBonus: (dto.reach_bonus as number | undefined) ?? 0,
    effects: [...dto.kit_effect],
    prerequisites: prerequisites.length > 0 ? prerequisites : undefined,
  };
};
