import { describe, expect, it } from 'vite-plus/test';

import { toDomain } from './kit.mapper';

import type { Kit as KitDto } from '@server/feature/catalog/catalog.schema';

const dto: KitDto = {
  id: '514',
  name: 'Orc',
  tech: 122,
  type: '2handsMelee',
  damage_bonus: 3,
  integrity_bonus: 0,
  reach_bonus: 0,
  kit_effect: [{ property: 'strength', value: 15 }],
  kit_prerequisite: [],
  kit_prerequisite_title: [],
  kit_prerequisite_implant: [],
  kit_prerequisite_race: [],
};

describe('kit mapper', () => {
  it('maps the damage bonus', () => {
    expect(toDomain(dto)).toMatchObject({ id: '514', damageBonus: 3 });
  });

  it('defaults the damage bonus of a catalogue cached from an older API', () => {
    const { damage_bonus: _, ...older } = dto;
    expect(toDomain(older as KitDto).damageBonus).toBe(0);
  });
});
