import { z } from "zod";
import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  like,
  ne,
  notInArray,
  notLike,
  type SQL,
} from "drizzle-orm";
import { type MySqlColumn } from "drizzle-orm/mysql-core";

import {
  createTRPCRouter,
  publicProcedure,
} from "@/server/api/trpc";
import { product_code } from "@/server/db/schema";
import {
  parseFilterInput,
  parseSelectableFilterInput,
  type FilterOperator,
} from "@/lib/parser";

const SORT_COLUMNS = {
  id: product_code.id,
  product_code: product_code.product_code,
  fg_code: product_code.fg_code,
  description: product_code.description,
  status: product_code.status,
  product_type: product_code.product_type,
  created_at: product_code.created_at,
  updated_at: product_code.updated_at,
} as const;

const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

function textCondition(
  column: MySqlColumn,
  raw: string | undefined,
): SQL | undefined {
  if (!raw) return undefined;
  const parsed = parseFilterInput(raw);
  if (!parsed?.value) return undefined;

  const value = parsed.value;
  const operator: FilterOperator = parsed.operator;

  switch (operator) {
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

function selectableCondition(
  column: MySqlColumn,
  raw: string | undefined,
): SQL | undefined {
  if (!raw) return undefined;
  const parsed = parseSelectableFilterInput(raw);
  if (!parsed) return undefined;

  const values = parsed.filterValue.split(".").filter(Boolean);

  switch (parsed.filterOperator) {
    case "notEq":
      return values.length ? notInArray(column, values) : undefined;
    case "isNull":
      return isNull(column);
    case "isNotNull":
      return isNotNull(column);
    default:
      return values.length ? inArray(column, values) : undefined;
  }
}

function orderFor(sort: string) {
  const [field, direction] = sort.split(".");
  const column =
    SORT_COLUMNS[field as keyof typeof SORT_COLUMNS] ?? product_code.created_at;
  return direction === "asc" ? asc(column) : desc(column);
}

export const productCodeRouter = createTRPCRouter({
  createProductCode: publicProcedure
    .input(
      z.object({
        product_code: z.string({ required_error: "Product Code Required" }),
        fg_code: z.string({ required_error: "FG Code Required" }),
        description: z.string({ required_error: "Description Required" }),
        product_type: z.string({
          required_error: "Product Type Required",
        }),
        status: z.number({ required_error: "Status Required" }).max(2),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const now = new Date();
        const [inserted] = await ctx.db
          .insert(product_code)
          .values({ ...input, created_at: now, updated_at: now })
          .$returningId();

        const [created] = await ctx.db
          .select()
          .from(product_code)
          .where(eq(product_code.id, inserted!.id))
          .limit(1);
        return created;
      } catch (error: any) {
        throw new Error(`Failed to add product code : ${error}`);
      }
    }),
  updateProductCode: publicProcedure
    .input(
      z.object({
        id: z.number({ required_error: "Id Required" }),
        product_code: z.string().optional(),
        fg_code: z.string().optional(),
        description: z.string().optional(),
        status: z.number().optional(),
        product_type: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { id, product_code: code, fg_code, description, product_type, status } =
        input;
      try {
        await ctx.db
          .update(product_code)
          .set({
            description,
            fg_code,
            product_code: code,
            product_type,
            status,
            updated_at: new Date(),
          })
          .where(eq(product_code.id, id));

        const [updated] = await ctx.db
          .select()
          .from(product_code)
          .where(eq(product_code.id, id))
          .limit(1);
        if (!updated) throw new Error("Record not found");
        return updated;
      } catch (error: any) {
        throw new Error(`Failed to update product code : ${error}`);
      }
    }),
  getProductCode: publicProcedure
    .input(
      z.object({
        page: z.number().default(1),
        per_page: z.number().default(50),
        sort: z.string().default("created_at.desc"),
        product_code: z.string().optional(),
        fg_code: z.string().optional(),
        product_type: z.string().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      try {
        const { page, per_page, sort } = input;

        const where = and(
          textCondition(product_code.product_code, input.product_code),
          textCondition(product_code.fg_code, input.fg_code),
          selectableCondition(product_code.product_type, input.product_type),
        );

        const [data, totals] = await Promise.all([
          ctx.db
            .select()
            .from(product_code)
            .where(where)
            .orderBy(orderFor(sort))
            .limit(per_page)
            .offset((page - 1) * per_page),
          ctx.db.select({ c: count() }).from(product_code).where(where),
        ]);

        return {
          data,
          pageCount: Math.ceil(Number(totals[0]?.c ?? 0) / per_page),
        };
      } catch (error: any) {
        return { data: [], pageCount: 1 };
      }
    }),
});
