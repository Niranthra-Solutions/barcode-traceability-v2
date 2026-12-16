/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-redundant-type-constituents */
import { z } from "zod";
import { and, eq, type SQL } from "drizzle-orm";

import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { barcode } from "@/server/db/schema";
import { type Db } from "@/server/db";
import {
  TEXT_COLUMNS,
  cached,
  dayRange,
  listBarcodes,
  orderByFor,
  periodicSummaryRows,
  selectFilter,
  statusCounts,
  textCondition,
  textFilter,
  type ListFilters,
  type SelectFilter,
  type TextColumn,
} from "@/server/query";

const pageSize = z.number().int().min(1).max(1000);

function textConditions(values: Partial<Record<TextColumn, string>>) {
  return TEXT_COLUMNS.map((column) => textCondition(column, values[column])).filter(
    (c): c is SQL => Boolean(c),
  );
}

function periodicFilters(input: {
  from: string;
  to: string;
  lineno?: string;
  shift?: string;
  status: 0 | 1;
  battery_serial_no?: string;
  barcode?: string;
  serial_no?: string;
  productcode?: string;
}): ListFilters {
  const select: SelectFilter[] = [
    { column: "status", operator: "eq", values: [input.status] },
  ];
  if (input.lineno && !Number.isNaN(Number(input.lineno))) {
    select.push({
      column: "lineno",
      operator: "eq",
      values: [Number(input.lineno)],
    });
  }
  if (input.shift) {
    select.push({ column: "shift", operator: "eq", values: [input.shift] });
  }

  return {
    range: dayRange(input.from, input.to),
    select,
    text: TEXT_COLUMNS.map((column) =>
      textFilter(column, input[column]),
    ).filter((f): f is NonNullable<typeof f> => Boolean(f)),
  };
}

const periodicDetailInput = z.object({
  sort: z.string().default("entrytime.desc"),
  from: z.string().optional(),
  to: z.string().optional(),
  lineno: z.string().optional(),
  shift: z.string().optional(),
  page: z.number().default(1),
  per_page: pageSize.default(50),
  battery_serial_no: z.string().optional(),
  barcode: z.string().optional(),
  serial_no: z.string().optional(),
  productcode: z.string().optional(),
});

const periodicSummaryInput = z.object({
  sort: z.string().default("entrytime.desc"),
  from: z.string().optional(),
  to: z.string().optional(),
  lineno: z.string().optional(),
  shift: z.string().optional(),
  page: z.number().default(1),
  per_page: pageSize.default(50),
});

async function periodicDetail(
  db: Db,
  input: z.infer<typeof periodicDetailInput>,
  status: 0 | 1,
) {
  const { from, to } = input;
  if (!from || !to) {
    return { data: [], pageCount: 1, total: 0, totalCapped: false };
  }

  const result = await listBarcodes(db, {
    filters: periodicFilters({ ...input, from, to, status }),
    sort: input.sort,
    page: input.page,
    perPage: input.per_page,
  });

  return {
    data: result.data,
    pageCount: result.pageCount,
    total: result.total,
    totalCapped: result.totalCapped,
  };
}

async function periodicSummary(
  db: Db,
  input: z.infer<typeof periodicSummaryInput>,
  status: 0 | 1,
) {
  const { from, to, lineno, shift, per_page, page } = input;
  if (!from || !to) return { data: [], pageCount: 1 };

  const offset = (page - 1) * per_page;
  const data = await cached(
    `summary:${JSON.stringify([from, to, lineno, shift, status])}`,
    30_000,
    async () => {
      return periodicSummaryRows(db, { from, to, lineno, shift, status });
    },
  );

  return {
    data: data.slice(offset, offset + per_page),
    pageCount: Math.ceil(data.length / per_page) || 1,
  };
}

export const barcodeRouter = createTRPCRouter({
  getTotalProductionReport: publicProcedure
    .input(
      z.object({
        page: z.number().default(1),
        per_page: pageSize.default(50),
        sort: z.string().default("entrytime.desc"),
        battery_serial_no: z.string().optional(),
        lineno: z.string().optional(),
        barcode: z.string().optional(),
        serial_no: z.string().optional(),
        productcode: z.string().optional(),
        shift: z.string().optional(),
        year: z.string().optional(),
        status: z.string().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      try {
        const filters: ListFilters = {
          text: TEXT_COLUMNS.map((column) =>
            textFilter(column, input[column]),
          ).filter((f): f is NonNullable<typeof f> => Boolean(f)),
          select: [
            selectFilter("lineno", input.lineno, true),
            selectFilter("shift", input.shift, false),
            selectFilter("status", input.status, true),
            selectFilter("year", input.year, true),
          ].filter((f): f is NonNullable<typeof f> => Boolean(f)),
        };

        const result = await listBarcodes(ctx.db, {
          filters,
          sort: input.sort,
          page: input.page,
          perPage: input.per_page,
        });

        return {
          data: result.data,
          pageCount: result.pageCount,
          total: result.total,
          totalCapped: result.totalCapped,
          searchNote: result.searchNote,
        };
      } catch (error) {
        console.error(error);
        return {
          data: [],
          pageCount: 1,
          total: 0,
          totalCapped: false,
          searchNote: undefined,
        };
      }
    }),

  getBatterySerialNoReport: publicProcedure
    .input(
      z.object({
        page: z.number().default(1),
        per_page: pageSize.default(50),
        sort: z.string().default("entrytime.desc"),
        battery_serial_no: z.string().optional(),
        barcode: z.string().optional(),
        serial_no: z.string().optional(),
        productcode: z.string().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      try {
        const { page, per_page, sort, battery_serial_no } = input;

        if (!battery_serial_no) {
          return { data: [], pageCount: 1, actual: 0, total: 0, error: 0 };
        }

        const where = and(
          eq(barcode.battery_serial_no, battery_serial_no),
          ...textConditions({
            barcode: input.barcode,
            serial_no: input.serial_no,
            productcode: input.productcode,
          }),
        );

        const [data, counts] = await Promise.all([
          ctx.db
            .select()
            .from(barcode)
            .where(where)
            .orderBy(...orderByFor(sort))
            .limit(per_page)
            .offset((page - 1) * per_page),
          statusCounts(ctx.db, where),
        ]);

        return {
          data,
          pageCount: Math.ceil(counts.total / per_page),
          ...counts,
        };
      } catch (e) {
        console.error(e);
        return { data: [], pageCount: 1, actual: 0, total: 0, error: 0 };
      }
    }),

  getBatteryFormationNoReport: publicProcedure
    .input(
      z.object({
        page: z.number().default(1),
        per_page: pageSize.default(50),
        sort: z.string().default("entrytime.desc"),
        battery_serial_no: z.string().optional(),
        barcode: z.string().optional(),
        serial_no: z.string().optional(),
        productcode: z.string().optional(),
        created_at: z.string().optional(),
        shift: z.string().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      try {
        const { page, per_page, sort, barcode: formation, created_at } = input;

        if (!formation) {
          return { data: [], pageCount: 1, actual: 0, total: 0, error: 0 };
        }

        const where = and(
          eq(barcode.barcode, formation),
          ...textConditions({ battery_serial_no: input.battery_serial_no }),
          input.productcode ? eq(barcode.productcode, input.productcode) : undefined,
          input.serial_no ? eq(barcode.serial_no, input.serial_no) : undefined,
          created_at ? eq(barcode.created_at, new Date(created_at)) : undefined,
          input.shift ? eq(barcode.shift, input.shift) : undefined,
        );

        const [data, counts] = await Promise.all([
          ctx.db
            .select()
            .from(barcode)
            .where(where)
            .orderBy(...orderByFor(sort))
            .limit(per_page)
            .offset((page - 1) * per_page),
          statusCounts(ctx.db, where),
        ]);

        return {
          data,
          pageCount: Math.ceil(counts.total / per_page),
          ...counts,
        };
      } catch (e) {
        console.error(e);
        return { data: [], pageCount: 1, actual: 0, total: 0, error: 0 };
      }
    }),

  getPeriodicProductionSummaryReport: publicProcedure
    .input(periodicSummaryInput)
    .query(async ({ ctx, input }) => {
      try {
        return await periodicSummary(ctx.db, input, 1);
      } catch (e) {
        console.error(e);
        return { data: [], pageCount: 1 };
      }
    }),

  getPeriodicProductionDetailReport: publicProcedure
    .input(periodicDetailInput)
    .query(async ({ ctx, input }) => {
      try {
        return await periodicDetail(ctx.db, input, 1);
      } catch (e) {
        console.error(e);
        return { data: [], pageCount: 1, total: 0, totalCapped: false };
      }
    }),

  getPeriodicProductionErrorSummaryReport: publicProcedure
    .input(periodicSummaryInput)
    .query(async ({ ctx, input }) => {
      try {
        return await periodicSummary(ctx.db, input, 0);
      } catch (e) {
        console.error(e);
        return { data: [], pageCount: 1 };
      }
    }),

  getPeriodicProductionErrorDetailReport: publicProcedure
    .input(periodicDetailInput)
    .query(async ({ ctx, input }) => {
      try {
        return await periodicDetail(ctx.db, input, 0);
      } catch (e) {
        console.error(e);
        return { data: [], pageCount: 1, total: 0, totalCapped: false };
      }
    }),
});
