# Prisma to Drizzle migration

The database is not changed by this migration. Drizzle maps the existing `barcode`, `product_code` and `users` tables as they are (see `src/server/db/schema.ts`). Do not run `drizzle-kit push` or `generate`; there is no drizzle config in the project on purpose.

## Deploy
1. `pnpm install` (or `npm install --legacy-peer-deps`). This removes Prisma and installs `drizzle-orm` and `mysql2`.
2. Run `db/sql/001-performance-indexes.sql` once during a quiet period. It only adds indexes (online, no table lock).
3. Optional: run `db/sql/002-optional-drop-redundant-indexes.sql` to drop single-column indexes that the new composite indexes replace.
4. `pnpm build` and deploy as before. No `prisma generate` step is needed.

## Settings
- `DB_POOL_SIZE` (default 20): MySQL connection pool size.
- `SEARCH_RECENT_ROWS` (default 200000): how many recent rows "Contains" and "Ends with" searches cover when no date range is set.

## Merging an older database
`db/sql/003-merge-old-battery-serials.sql` (same server) or `scripts/merge-old-battery-serials.mjs` / `scripts/merge_old_battery_serials.py` (different server).
