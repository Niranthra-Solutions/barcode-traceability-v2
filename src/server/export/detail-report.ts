import { type NextRequest } from "next/server";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import { barcode, type Barcode } from "@/server/db/schema";
import { db } from "@/server/db";
import { getServerAuthSession } from "@/server/auth";
import { dayRange } from "@/server/query";

export const DETAIL_COLUMN_HEADERS = [
  "Battery Serial No.",
  "Line no.",
  "Formation Process No.",
  "Serial No.",
  "Product Code",
  "Shift",
  "Week",
  "Year",
  "Entry Time",
  "Date",
];

const BATCH_SIZE = 5000;
const WINDOW_MS = 6 * 60 * 60 * 1000;

export type DetailExportParams = {
  from: string;
  to: string;
  lineno?: string;
  shift?: string;
  status: 0 | 1;
};

export async function resolveDetailExport(
  req: NextRequest,
): Promise<{ response: Response } | { params: DetailExportParams }> {
  const session = await getServerAuthSession();
  if (!session) {
    return {
      response: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const lineno = searchParams.get("lineno") ?? undefined;
  const shift = searchParams.get("shift") ?? undefined;

  if (!from || !to) {
    return {
      response: Response.json(
        { error: "'from' and 'to' are required" },
        { status: 400 },
      ),
    };
  }

  if (Number.isNaN(new Date(from).getTime()) || Number.isNaN(new Date(to).getTime())) {
    return {
      response: Response.json({ error: "Invalid date range" }, { status: 400 }),
    };
  }

  if (lineno && !Number.isInteger(Number(lineno))) {
    return {
      response: Response.json({ error: "Invalid line no." }, { status: 400 }),
    };
  }

  return {
    params: {
      from,
      to,
      lineno: lineno || undefined,
      shift: shift || undefined,
      status: searchParams.get("status") === "0" ? 0 : 1,
    },
  };
}

function resolveRange(from: string, to: string) {
  const { start, endExclusive } = dayRange(from, to);
  return { start: start.getTime(), end: endExclusive.getTime() };
}

export async function* iterateDetailRows(params: DetailExportParams) {
  const { start, end } = resolveRange(params.from, params.to);

  const filters = [
    eq(barcode.status, params.status),
    params.lineno ? eq(barcode.lineno, Number(params.lineno)) : undefined,
    params.shift ? eq(barcode.shift, params.shift) : undefined,
  ];

  for (let windowStart = start; windowStart < end; windowStart += WINDOW_MS) {
    const windowEnd = Math.min(windowStart + WINDOW_MS, end);
    let offset = 0;

    for (;;) {
      const batch = await db
        .select({
          battery_serial_no: barcode.battery_serial_no,
          lineno: barcode.lineno,
          barcode: barcode.barcode,
          serial_no: barcode.serial_no,
          productcode: barcode.productcode,
          shift: barcode.shift,
          week: barcode.week,
          year: barcode.year,
          entrytime: barcode.entrytime,
          created_at: barcode.created_at,
        })
        .from(barcode)
        .where(
          and(
            ...filters,
            gte(barcode.entrytime, new Date(windowStart)),
            lt(barcode.entrytime, new Date(windowEnd)),
          ),
        )
        .orderBy(asc(barcode.entrytime), asc(barcode.id))
        .limit(BATCH_SIZE)
        .offset(offset);

      if (batch.length === 0) break;
      yield batch;
      if (batch.length < BATCH_SIZE) break;
      offset += BATCH_SIZE;
    }
  }
}

export type DetailRow = Pick<
  Barcode,
  | "battery_serial_no"
  | "lineno"
  | "barcode"
  | "serial_no"
  | "productcode"
  | "shift"
  | "week"
  | "year"
  | "entrytime"
  | "created_at"
>;

export function detailRowValues(item: DetailRow): (string | number)[] {
  return [
    item.battery_serial_no,
    item.lineno,
    item.barcode,
    item.serial_no,
    item.productcode,
    item.shift,
    item.week,
    item.year,
    item.entrytime.toISOString().replace("T", " ").slice(0, 19),
    item.created_at.toISOString().slice(0, 10),
  ];
}

export function detailFilename(
  status: 0 | 1,
  extension: "csv" | "xlsx" | "pdf",
) {
  return `periodic_production_${status === 0 ? "error_" : ""}detail_${Date.now()}.${extension}`;
}
