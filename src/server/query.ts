import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  like,
  lt,
  ne,
  notInArray,
  notLike,
  sql,
  type SQL,
} from "drizzle-orm";
import { type Db } from "@/server/db";
import { barcode } from "@/server/db/schema";
import {
  parseFilterInput,
  parseSelectableFilterInput,
  type FilterOperator,
} from "@/lib/parser";

export const TEXT_COLUMNS = [
  "battery_serial_no",
  "barcode",
  "serial_no",
  "productcode",
] as const;

export type TextColumn = (typeof TEXT_COLUMNS)[number];
export type SelectColumn = "lineno" | "shift" | "status" | "year";

export type TextFilter = {
  column: TextColumn;
  operator: FilterOperator;
  value: string;
};

export type SelectFilter = {
  column: SelectColumn;
  operator: string;
  values: (string | number)[];
};

export type ListFilters = {
  text: TextFilter[];
  select: SelectFilter[];
  range?: { start: Date; endExclusive: Date };
};

export const COUNT_CAP = 100_000;
const RECENT_ROWS = Number(process.env.SEARCH_RECENT_ROWS) || 200_000;

const TEXT_INDEX: Record<TextColumn, string> = {
  battery_serial_no: "barcode_battery_serial_entry_index",
  serial_no: "barcode_serial_no_entry_index",
  barcode: "barcode_formation_entry_index",
  productcode: "barcode_productcode_entry_index",
};

const TEXT_INDEX_PRIORITY: TextColumn[] = [
  "battery_serial_no",
  "serial_no",
  "barcode",
  "productcode",
];

const SORT_COLUMNS = new Map<string, string>([
  ["id", "id"],
  ["lineno", "lineno"],
  ["barcode", "barcode"],
  ["battery_serial_no", "battery_serial_no"],
  ["serial_no", "serial_no"],
  ["entrytime", "entrytime"],
  ["created_at", "entrytime"],
  ["updated_at", "updated_at"],
  ["shift", "shift"],
  ["week", "week"],
  ["year", "year"],
  ["status", "status"],
  ["productcode", "productcode"],
]);

const store = new Map<string, { expires: number; value: unknown }>();
const inflight = new Map<string, Promise<unknown>>();

export async function cached<T>(
  key: string,
  ttlMs: number,
  load: () => Promise<T>,
): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.expires > Date.now()) return hit.value as T;

  const pending = inflight.get(key);
  if (pending) return pending as Promise<T>;

  const promise = load()
    .then((value) => {
      if (store.size > 500) store.delete(store.keys().next().value as string);
      store.set(key, { expires: Date.now() + ttlMs, value });
      return value;
    })
    .finally(() => inflight.delete(key));

  inflight.set(key, promise);
  return promise;
}

const isMidnight = (d: Date) =>
  d.getHours() === 0 &&
  d.getMinutes() === 0 &&
  d.getSeconds() === 0 &&
  d.getMilliseconds() === 0;

export function dayRange(from: string, to: string) {
  const start = new Date(from);
  const end = new Date(to);
  const endExclusive = isMidnight(end)
    ? new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1)
    : new Date(end.getTime() + 1);
  return { start, endExclusive };
}

export function resolveSort(sort?: string) {
  const [field, dir] = (sort ?? "").split(".");
  return {
    column: SORT_COLUMNS.get(field ?? "") ?? "entrytime",
    direction: dir === "asc" ? ("asc" as const) : ("desc" as const),
  };
}

const COLUMNS = {
  id: barcode.id,
  lineno: barcode.lineno,
  barcode: barcode.barcode,
  battery_serial_no: barcode.battery_serial_no,
  serial_no: barcode.serial_no,
  entrytime: barcode.entrytime,
  updated_at: barcode.updated_at,
  shift: barcode.shift,
  week: barcode.week,
  year: barcode.year,
  status: barcode.status,
  productcode: barcode.productcode,
} as const;

type ColumnName = keyof typeof COLUMNS;

export function orderByFor(sort?: string): SQL[] {
  const { column, direction } = resolveSort(sort);
  const order = direction === "asc" ? asc : desc;
  const col = COLUMNS[column as ColumnName];
  return column === "id" ? [order(col)] : [order(col), order(barcode.id)];
}

export function textFilter(
  column: TextColumn,
  raw?: string,
): TextFilter | undefined {
  if (!raw) return undefined;
  const parsed = parseFilterInput(raw);
  if (!parsed?.value) return undefined;
  return { column, operator: parsed.operator, value: parsed.value };
}

export function selectFilter(
  column: SelectColumn,
  raw: string | undefined,
  isInt: boolean,
): SelectFilter | undefined {
  if (!raw) return undefined;
  const parsed = parseSelectableFilterInput(raw);
  if (!parsed) return undefined;

  const values = parsed.filterValue
    .split(".")
    .filter(Boolean)
    .map((value) => (isInt ? Number(value) : value))
    .filter((value) => !(typeof value === "number" && Number.isNaN(value)));

  const nullCheck =
    parsed.filterOperator === "isNull" || parsed.filterOperator === "isNotNull";
  if (!nullCheck && values.length === 0) return undefined;

  return { column, operator: parsed.filterOperator, values };
}

const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

export function textSql(filter: TextFilter): SQL {
  const column = COLUMNS[filter.column];
  const value = filter.value;

  switch (filter.operator) {
    case "startsWith":
      return like(column, `${escapeLike(value)}%`);
    case "endsWith":
      return like(column, `%${escapeLike(value)}`);
    case "eq":
      return eq(column, value);
    case "notEq":
      return ne(column, value);
    case "notIlike":
      return notLike(column, `%${escapeLike(value)}%`);
    case "isNull":
      return isNull(column);
    case "isNotNull":
      return isNotNull(column);
    default:
      return like(column, `%${escapeLike(value)}%`);
  }
}

export function selectSql(filter: SelectFilter): SQL {
  const column = COLUMNS[filter.column] as typeof barcode.status;
  const values = filter.values as number[];

  switch (filter.operator) {
    case "notEq":
      return notInArray(column, values);
    case "isNull":
      return isNull(column);
    case "isNotNull":
      return isNotNull(column);
    default:
      return inArray(column, values);
  }
}

export function conditionsFor(filters: ListFilters): SQL[] {
  const conditions: SQL[] = [];
  if (filters.range) {
    conditions.push(
      gte(barcode.entrytime, filters.range.start),
      lt(barcode.entrytime, filters.range.endExclusive),
    );
  }
  for (const f of filters.text) conditions.push(textSql(f));
  for (const f of filters.select) conditions.push(selectSql(f));
  return conditions;
}

async function recentFrom(db: Db): Promise<Date | null> {
  return cached("recent-from", 5 * 60_000, async () => {
    const rows = await db
      .select({ entrytime: barcode.entrytime })
      .from(barcode)
      .orderBy(desc(barcode.entrytime))
      .limit(1)
      .offset(RECENT_ROWS);
    return rows[0]?.entrytime ?? null;
  });
}

async function approxTableRows(db: Db): Promise<number> {
  return cached("approx-rows", 5 * 60_000, async () => {
    try {
      const [rows] = (await db.execute(
        sql`SELECT TABLE_ROWS AS c FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'barcode'`,
      )) as unknown as [{ c: number | string }[]];
      return Number(rows[0]?.c ?? 0);
    } catch {
      return 0;
    }
  });
}

function pickIndex(filters: ListFilters): string | undefined {
  if (filters.range) return undefined;
  for (const column of TEXT_INDEX_PRIORITY) {
    const usable = filters.text.some(
      (f) =>
        f.column === column &&
        (f.operator === "eq" || f.operator === "startsWith"),
    );
    if (usable) return TEXT_INDEX[column];
  }
  return undefined;
}

export const SEARCH_NOTE =
  "Contains and Ends-with searches cover the most recent records only. Use Starts with or Is to search the full history.";

export async function listBarcodes(
  db: Db,
  opts: {
    filters: ListFilters;
    sort?: string;
    page: number;
    perPage: number;
  },
) {
  const { filters, page, perPage } = opts;

  const wide =
    !filters.range &&
    filters.text.some(
      (f) => f.operator === "ilike" || f.operator === "endsWith",
    );
  const windowFrom = wide ? await recentFrom(db) : null;

  const conditions = conditionsFor(filters);
  if (windowFrom) conditions.push(gte(barcode.entrytime, windowFrom));
  const where = conditions.length ? and(...conditions) : undefined;

  const order = orderByFor(opts.sort);
  const offset = (page - 1) * perPage;
  const countKey = JSON.stringify([filters, windowFrom?.getTime() ?? null]);

  const run = async (index?: string) => {
    const hint = index ? { forceIndex: index } : undefined;

    const [idRows, total] = await Promise.all([
      db
        .select({ id: barcode.id })
        .from(barcode, hint)
        .where(where)
        .orderBy(...order)
        .limit(perPage)
        .offset(offset),
      conditions.length
        ? cached(`count:${countKey}`, 10_000, async () => {
            const capped = db
              .select({ one: sql<number>`1`.as("one") })
              .from(barcode, hint)
              .where(where)
              .limit(COUNT_CAP + 1)
              .as("t");
            const rows = await db.select({ c: count() }).from(capped);
            return Number(rows[0]?.c ?? 0);
          })
        : approxTableRows(db),
    ]);

    return { ids: idRows.map((r) => r.id), total };
  };

  const index = pickIndex(filters);
  let result: Awaited<ReturnType<typeof run>>;
  try {
    result = await run(index);
  } catch (error) {
    if (!index) throw error;
    result = await run(undefined);
  }

  const rows = result.ids.length
    ? await db.select().from(barcode).where(inArray(barcode.id, result.ids))
    : [];
  const byId = new Map(rows.map((row) => [String(row.id), row]));
  const data = result.ids
    .map((id) => byId.get(String(id)))
    .filter((row): row is NonNullable<typeof row> => Boolean(row));

  const totalCapped = conditions.length > 0 && result.total > COUNT_CAP;
  const total = totalCapped ? COUNT_CAP : result.total;

  return {
    data,
    total,
    totalCapped,
    pageCount: Math.max(1, Math.ceil(total / perPage)),
    searchNote: windowFrom ? SEARCH_NOTE : undefined,
  };
}

export function textCondition(
  column: TextColumn,
  raw?: string,
): SQL | undefined {
  const filter = textFilter(column, raw);
  return filter ? textSql(filter) : undefined;
}

export async function statusCounts(db: Db, where: SQL | undefined) {
  const groups = await db
    .select({ status: barcode.status, c: count() })
    .from(barcode)
    .where(where)
    .groupBy(barcode.status);

  const actual = Number(groups.find((g) => g.status === 1)?.c ?? 0);
  const error = Number(groups.find((g) => g.status === 0)?.c ?? 0);
  return {
    actual,
    error,
    total: groups.reduce((sum, g) => sum + Number(g.c), 0),
  };
}

export async function periodicSummaryRows(
  db: Db,
  input: {
    from: string;
    to: string;
    lineno?: string;
    shift?: string;
    status: 0 | 1;
  },
) {
  const { start, endExclusive } = dayRange(input.from, input.to);

  const grouped = await db
    .select({
      shift: barcode.shift,
      lineno: barcode.lineno,
      created_at: barcode.created_at,
      total: count(),
    })
    .from(barcode)
    .where(
      and(
        gte(barcode.entrytime, start),
        lt(barcode.entrytime, endExclusive),
        eq(barcode.status, input.status),
        input.lineno ? eq(barcode.lineno, Number(input.lineno)) : undefined,
        input.shift ? eq(barcode.shift, input.shift) : undefined,
      ),
    )
    .groupBy(barcode.shift, barcode.lineno, barcode.created_at)
    .orderBy(desc(barcode.created_at));

  return grouped.map((g) => ({
    shift: g.shift,
    lineno: g.lineno,
    created_at: new Date(g.created_at).toISOString().slice(0, 10),
    total: Number(g.total),
  }));
}
