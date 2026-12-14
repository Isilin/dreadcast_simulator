import { z } from '@hono/zod-openapi';
/**
 * Writes the catalogue of a deployment (production by default) as the seed
 * server/db/seeds/900_catalog_snapshot.sql, from its public API: previews
 * and tests then get the catalogue the admins edit on /admin/catalogue.
 *
 * Usage: vpx scripts/catalog-snapshot.ts [origin]
 * e.g.   vpx scripts/catalog-snapshot.ts http://localhost:3001
 *
 * Run every night by .github/workflows/catalog-sync.yml, which opens a pull
 * request when the catalogue changed.
 */
/* oxlint-disable no-console -- CLI report */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import {
  Implant,
  Item,
  Kit,
  Race,
  Title,
} from '../server/feature/catalog/catalog.schema.js';
import { renderCatalogSnapshot } from './catalog-snapshot.rules.js';

const DEFAULT_ORIGIN = 'https://dc-simulator.isilinbn.fr';
const OUTPUT = fileURLToPath(
  new URL('../server/db/seeds/900_catalog_snapshot.sql', import.meta.url),
);

const origin = (process.argv[2] ?? DEFAULT_ORIGIN).replace(/\/$/u, '');

/** A public catalogue route, checked against the API contract. */
const read = async <S extends z.ZodType>(path: string, schema: S) => {
  // A fresh copy: the catalogue is cached 5 minutes.
  const response = await fetch(`${origin}/api${path}`, {
    headers: { 'Cache-Control': 'no-cache' },
  });
  if (!response.ok) {
    throw new Error(`GET ${path}: ${response.status}`);
  }
  return z.array(schema).parse(await response.json());
};

const [items, kits, races, titles, implants] = await Promise.all([
  read('/items', Item),
  read('/kits', Kit),
  read('/races', Race),
  read('/titles', Title),
  read('/implants', Implant),
]);

if (items.length === 0 || kits.length === 0 || races.length === 0) {
  // An empty answer would delete the whole catalogue of the seeds.
  throw new Error('Empty catalogue: nothing written.');
}

await writeFile(
  OUTPUT,
  renderCatalogSnapshot({ items, kits, races, titles, implants }),
);
console.log(
  `${origin}: ${items.length} items, ${kits.length} kits, ${races.length} races, ${titles.length} titles -> ${OUTPUT}`,
);
