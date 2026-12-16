import {
  bigint,
  date,
  index,
  int,
  mysqlTable,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

export const barcode = mysqlTable(
  "barcode",
  {
    id: bigint("id", { mode: "bigint", unsigned: true })
      .primaryKey()
      .autoincrement(),
    lineno: int("lineno").notNull(),
    barcode: varchar("barcode", { length: 200 }).notNull(),
    battery_serial_no: varchar("battery_serial_no", { length: 255 }).notNull(),
    serial_no: varchar("serial_no", { length: 50 }).notNull(),
    entrytime: timestamp("entrytime", { fsp: 6, mode: "date" })
      .notNull()
      .defaultNow(),
    shift: varchar("shift", { length: 20 }).notNull(),
    week: varchar("week", { length: 255 }).notNull(),
    year: int("year").notNull(),
    status: int("status").notNull(),
    created_at: date("created_at", { mode: "date" }).notNull(),
    updated_at: date("updated_at", { mode: "date" }).notNull(),
    productcode: varchar("productcode", { length: 20 }).notNull(),
  },
  (t) => [
    index("barcode_battery_serial_no_index").on(t.battery_serial_no),
    index("barcode_formation_process_no_index").on(t.barcode),
    index("barcode_serial_no_index").on(t.serial_no),
    index("barcode_productcode_index").on(t.productcode),
    index("barcode_created_at_index").on(t.created_at),
    index("barcode_entrytime_index").on(t.entrytime),
    index("barcode_lineno_index").on(t.lineno),
    index("barcode_shift_index").on(t.shift),
    index("barcode_status_index").on(t.status),
    index("barcode_year_index").on(t.year),
    index("barcode_status_entrytime_index").on(t.status, t.entrytime),
    index("barcode_status_lineno_shift_entrytime_index").on(
      t.status,
      t.lineno,
      t.shift,
      t.entrytime,
    ),
    index("barcode_lineno_shift_created_at_index").on(
      t.lineno,
      t.shift,
      t.created_at,
    ),
    index("barcode_report_covering_index").on(
      t.status,
      t.entrytime,
      t.lineno,
      t.shift,
      t.created_at,
    ),
    index("barcode_year_shift_entry_index").on(t.year, t.shift, t.entrytime),
    index("barcode_battery_serial_entry_index").on(
      t.battery_serial_no,
      t.entrytime,
    ),
    index("barcode_formation_entry_index").on(t.barcode, t.entrytime),
    index("barcode_serial_no_entry_index").on(t.serial_no, t.entrytime),
    index("barcode_productcode_entry_index").on(t.productcode, t.entrytime),
  ],
);

export const product_code = mysqlTable("product_code", {
  id: int("id").primaryKey().autoincrement(),
  product_code: varchar("product_code", { length: 255 }).notNull(),
  fg_code: varchar("fg_code", { length: 255 }).notNull(),
  description: varchar("description", { length: 255 }).notNull(),
  status: int("status").notNull().default(1),
  product_type: varchar("product_type", { length: 191 }).default("AMARON"),
  created_at: timestamp("created_at", { fsp: 3, mode: "date" })
    .notNull()
    .defaultNow(),
  updated_at: timestamp("updated_at", { fsp: 3, mode: "date" }).notNull(),
});

export const users = mysqlTable("users", {
  id: int("id").primaryKey().autoincrement(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  email_verified_at: timestamp("email_verified_at", { mode: "date" }),
  password: varchar("password", { length: 255 }).notNull(),
  remember_token: varchar("remember_token", { length: 100 }),
  plant_code: varchar("plant_code", { length: 20 }).notNull(),
  product_code: varchar("product_code", { length: 20 }).notNull(),
  created_at: timestamp("created_at", { mode: "date" }),
  updated_at: timestamp("updated_at", { mode: "date" }),
});

export type Barcode = typeof barcode.$inferSelect;
export type ProductCode = typeof product_code.$inferSelect;
export type User = typeof users.$inferSelect;
