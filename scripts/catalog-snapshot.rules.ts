import type {
  Implant,
  Item,
  Kit,
  Race,
  Title,
} from '../server/feature/catalog/catalog.schema.js';

/** The catalogue as the public API serves it. */
export interface CatalogSnapshot {
  readonly items: ReadonlyArray<Item>;
  readonly kits: ReadonlyArray<Kit>;
  readonly races: ReadonlyArray<Race>;
  readonly titles: ReadonlyArray<Title>;
  /** Only to turn the implant names of the prerequisites into ids. */
  readonly implants: ReadonlyArray<Pick<Implant, 'id' | 'name'>>;
}

type SqlValue = string | number | null;

/** One table of the snapshot, written as an upsert on its key. */
interface TableSpec {
  readonly table: string;
  readonly columns: ReadonlyArray<string>;
  /** Unique key of the table: upserted on, and pruned by. */
  readonly key: ReadonlyArray<string>;
  readonly rows: ReadonlyArray<ReadonlyArray<SqlValue>>;
  /** Delete the rows the snapshot does not hold (titles stay). */
  readonly prune: boolean;
}

export const literal = (value: SqlValue): string => {
  if (value === null) return 'NULL';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error(`Not a finite number: ${value}`);
    }
    return String(value);
  }
  return `'${value.replaceAll("'", "''")}'`;
};

const byId = <E extends { id: string }>(entries: ReadonlyArray<E>) =>
  [...entries].sort((a, b) =>
    a.id.localeCompare(b.id, 'en', { numeric: true }),
  );

/**
 * Writes one table: its rows go to a temporary table shaped like it, then
 * the real table gets the missing rows, the changed values, and loses the
 * rows the snapshot does not hold. Rows already right are left alone, so
 * their generated ids survive a replay.
 */
const renderTable = ({ table, columns, key, rows, prune }: TableSpec) => {
  const staging = `snapshot_${table}`;
  const list = columns.join(', ');
  const updated = columns.filter((column) => !key.includes(column));
  const lines = [
    `-- ${table}: ${rows.length} rows`,
    `CREATE TEMP TABLE ${staging} (LIKE ${table} INCLUDING DEFAULTS) ON COMMIT DROP;`,
  ];
  if (rows.length > 0) {
    lines.push(
      `INSERT INTO ${staging} (${list}) VALUES\n${rows
        .map((row) => `  (${row.map(literal).join(', ')})`)
        .join(',\n')};`,
    );
  }
  if (prune) {
    const match = key
      .map((column) => `s.${column} = t.${column}`)
      .join(' AND ');
    lines.push(
      `DELETE FROM ${table} t\nWHERE NOT EXISTS (SELECT 1 FROM ${staging} s WHERE ${match});`,
    );
  }
  const onConflict =
    updated.length === 0
      ? 'DO NOTHING'
      : `DO UPDATE SET ${updated
          .map((column) => `${column} = EXCLUDED.${column}`)
          .join(', ')}`;
  lines.push(
    `INSERT INTO ${table} (${list})\nSELECT ${list} FROM ${staging}\nON CONFLICT (${key.join(', ')}) ${onConflict};`,
  );
  return lines.join('\n');
};

const ITEM_COLUMNS = [
  'id',
  'name',
  'image',
  'tech',
  'integrity',
  'type',
  'min_damage',
  'max_damage',
  'min_heal',
  'max_heal',
  'damage_bonus',
  'hands',
  'reach',
  'hits_per_round',
] as const satisfies ReadonlyArray<keyof Item>;

const KIT_COLUMNS = [
  'id',
  'name',
  'tech',
  'type',
  'damage_bonus',
  'integrity_bonus',
  'reach_bonus',
] as const satisfies ReadonlyArray<keyof Kit>;

const RACE_COLUMNS = [
  'type',
  'strength',
  'agility',
  'robustness',
  'perception',
  'stealth',
  'computing',
  'medicine',
  'engineering',
  'health',
  'stamina',
] as const satisfies ReadonlyArray<keyof Race>;

interface Lists {
  readonly id: string;
  readonly effects: ReadonlyArray<{ property: string; value: number }>;
  readonly stats: ReadonlyArray<{ property: string; value: number }>;
  readonly titles: ReadonlyArray<{ title_id: string }>;
  readonly implants: ReadonlyArray<{ implant: { name: string } | null }>;
  readonly races: ReadonlyArray<{ race: string }>;
}

/** The effect and prerequisite tables of items (prefix item) or kits. */
const listTables = (
  prefix: 'item' | 'kit',
  owners: ReadonlyArray<Lists>,
  implantId: (name: string) => number,
): Array<TableSpec> => {
  const owner = `${prefix}_id`;
  return [
    {
      table: `${prefix}_effect`,
      columns: [owner, 'property', 'value'],
      key: [owner, 'property'],
      rows: owners.flatMap(({ id, effects }) =>
        effects.map(({ property, value }) => [id, property, value]),
      ),
      prune: true,
    },
    {
      table: `${prefix}_prerequisite`,
      columns: [owner, 'property', 'value'],
      key: [owner, 'property'],
      rows: owners.flatMap(({ id, stats }) =>
        stats.map(({ property, value }) => [id, property, value]),
      ),
      prune: true,
    },
    {
      table: `${prefix}_prerequisite_title`,
      columns: [owner, 'title_id'],
      key: [owner, 'title_id'],
      rows: owners.flatMap(({ id, titles }) =>
        titles.map(({ title_id }) => [id, title_id]),
      ),
      prune: true,
    },
    {
      table: `${prefix}_prerequisite_implant`,
      columns: [owner, 'implant_id'],
      key: [owner, 'implant_id'],
      rows: owners.flatMap(({ id, implants }) =>
        implants.flatMap(({ implant }) =>
          implant ? [[id, implantId(implant.name)]] : [],
        ),
      ),
      prune: true,
    },
    {
      table: `${prefix}_prerequisite_race`,
      columns: [owner, 'race'],
      key: [owner, 'race'],
      rows: owners.flatMap(({ id, races }) =>
        races.map(({ race }) => [id, race]),
      ),
      prune: true,
    },
  ];
};

export const SNAPSHOT_HEADER = `-- Catalogue of production: items, kits, races and the titles they require.
-- GENERATED by scripts/catalog-snapshot.ts (workflow catalog-sync): do not
-- edit by hand, change the catalogue on /admin/catalogue instead.
--
-- Played after the older seeds, it sets the catalogue as production has it,
-- removed items and kits included. Replayable: each table is upserted on its
-- key, so the rows already right keep their generated ids.`;

/** The snapshot as a replayable seed. */
export const renderCatalogSnapshot = (snapshot: CatalogSnapshot): string => {
  const implantIds = new Map<string, number>(
    snapshot.implants.map(({ id, name }) => [name, id]),
  );
  const implantId = (name: string) => {
    const id = implantIds.get(name);
    if (id === undefined) {
      throw new Error(`Unknown implant: ${name}`);
    }
    return id;
  };

  const items = byId(snapshot.items);
  const kits = byId(snapshot.kits);

  const tables: Array<TableSpec> = [
    {
      table: 'title',
      columns: ['id', 'name'],
      key: ['id'],
      rows: byId(snapshot.titles).map(({ id, name }) => [id, name]),
      prune: false,
    },
    {
      table: 'race',
      columns: RACE_COLUMNS,
      key: ['type'],
      rows: snapshot.races.map((race) =>
        RACE_COLUMNS.map((column) => race[column]),
      ),
      prune: false,
    },
    {
      table: 'item',
      columns: ITEM_COLUMNS,
      key: ['id'],
      rows: items.map((item) => ITEM_COLUMNS.map((column) => item[column])),
      prune: true,
    },
    ...listTables(
      'item',
      items.map((item) => ({
        id: item.id,
        effects: item.item_effect,
        stats: item.item_prerequisite,
        titles: item.item_prerequisite_title,
        implants: item.item_prerequisite_implant,
        races: item.item_prerequisite_race,
      })),
      implantId,
    ),
    {
      table: 'kit',
      columns: KIT_COLUMNS,
      key: ['id'],
      rows: kits.map((kit) => KIT_COLUMNS.map((column) => kit[column])),
      prune: true,
    },
    ...listTables(
      'kit',
      kits.map((kit) => ({
        id: kit.id,
        effects: kit.kit_effect,
        stats: kit.kit_prerequisite,
        titles: kit.kit_prerequisite_title,
        implants: kit.kit_prerequisite_implant,
        races: kit.kit_prerequisite_race,
      })),
      implantId,
    ),
  ];

  return `${SNAPSHOT_HEADER}\n\nBEGIN;\n\n${tables
    .map(renderTable)
    .join('\n\n')}\n\nCOMMIT;\n`;
};
