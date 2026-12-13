import { describe, expect, it } from 'vite-plus/test';

import { toDomain } from './implant.mapper';

import type { Implant as ImplantDto } from '@server/feature/catalog/catalog.schema';

describe('implant mapper', () => {
  it('leaves out the internal stats, which are not shown', () => {
    const dto: ImplantDto = {
      id: 16,
      name: "Peau d'acier",
      level_max: 2,
      implant_attribute: [{ attribute: 'protection' }],
      implant_value: [
        { level: 1, value: 2 },
        { level: 2, value: 4 },
      ],
    };

    expect(toDomain(dto)).toMatchObject({
      attributes: [],
      valuePerLevel: [2, 4],
    });
  });
});
