import fs from "node:fs";
import mysql from "mysql2/promise";

const OLD_URL = process.env.OLD_DATABASE_URL;
const NEW_URL = process.env.NEW_DATABASE_URL ?? process.env.DATABASE_URL;
const BATCH = Number(process.env.BATCH ?? 5000);
const DRY_RUN = process.argv.includes("--dry-run");
const PROGRESS_FILE = ".merge-progress.json";

if (!OLD_URL || !NEW_URL) {
  console.error("Set OLD_DATABASE_URL and NEW_DATABASE_URL (or DATABASE_URL)");
  process.exit(1);
}

const connect = (uri) =>
  mysql.createConnection({
    uri,
    dateStrings: true,
    supportBigNumbers: true,
    bigNumberStrings: true,
    allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === "true",
  });

const COLUMNS = [
  "id",
  "lineno",
  "barcode",
  "battery_serial_no",
  "serial_no",
  "entrytime",
  "shift",
  "week",
  "year",
  "status",
  "created_at",
  "updated_at",
  "productcode",
];

const oldDb = await connect(OLD_URL).catch((e) => {
  console.error("OLD server failed:", e.message);
  process.exit(1);
});
const newDb = await connect(NEW_URL).catch((e) => {
  console.error("NEW server failed:", e.message);
  process.exit(1);
});

const [[{ maxId }]] = await newDb.query("SELECT COALESCE(MAX(id), 0) AS maxId FROM barcode");
const [[{ oldRows, oldMax }]] = await oldDb.query(
  "SELECT COUNT(*) AS oldRows, COALESCE(MAX(id), 0) AS oldMax FROM barcode",
);

let offset = BigInt(maxId);
let lastId = "0";
let inserted = 0;
let skipped = 0;
let scanned = 0;

if (!DRY_RUN && fs.existsSync(PROGRESS_FILE)) {
  const saved = JSON.parse(fs.readFileSync(PROGRESS_FILE, "utf8"));
  offset = BigInt(saved.offset);
  lastId = saved.lastId;
  inserted = saved.inserted;
  skipped = saved.skipped;
  scanned = saved.scanned;
  console.log(`Resuming after old id ${lastId} (${inserted} inserted so far)`);
}

console.log(`Old rows: ${oldRows}, old max id: ${oldMax}, id offset: ${offset}${DRY_RUN ? " (dry run)" : ""}`);

const startedAt = Date.now();

for (;;) {
  const [rows] = await oldDb.query(
    `SELECT ${COLUMNS.join(", ")} FROM barcode WHERE id > ? ORDER BY id LIMIT ?`,
    [lastId, BATCH],
  );
  if (rows.length === 0) break;

  const serials = [...new Set(rows.map((r) => r.battery_serial_no).filter(Boolean))];
  const existing = new Set();
  if (serials.length > 0) {
    const [found] = await newDb.query(
      "SELECT DISTINCT battery_serial_no FROM barcode WHERE battery_serial_no IN (?) AND id <= ?",
      [serials, offset.toString()],
    );
    for (const f of found) existing.add(f.battery_serial_no);
  }

  const fresh = rows.filter((r) => r.battery_serial_no && !existing.has(r.battery_serial_no));

  if (!DRY_RUN && fresh.length > 0) {
    const values = fresh.map((r) =>
      COLUMNS.map((c) => (c === "id" ? (BigInt(r.id) + offset).toString() : r[c])),
    );
    await newDb.query(`INSERT INTO barcode (${COLUMNS.join(", ")}) VALUES ?`, [values]);
  }

  inserted += fresh.length;
  skipped += rows.length - fresh.length;
  scanned += rows.length;
  lastId = rows[rows.length - 1].id;

  if (!DRY_RUN) {
    fs.writeFileSync(
      PROGRESS_FILE,
      JSON.stringify({ offset: offset.toString(), lastId, inserted, skipped, scanned }),
    );
  }

  const pct = ((scanned / oldRows) * 100).toFixed(1);
  const secs = Math.round((Date.now() - startedAt) / 1000);
  console.log(`${pct}%  scanned ${scanned}  ${DRY_RUN ? "would insert" : "inserted"} ${inserted}  skipped ${skipped}  ${secs}s`);
}

console.log(`Done. ${DRY_RUN ? "Would insert" : "Inserted"} ${inserted}, skipped ${skipped}.`);
if (!DRY_RUN && fs.existsSync(PROGRESS_FILE)) fs.unlinkSync(PROGRESS_FILE);

await oldDb.end();
await newDb.end();