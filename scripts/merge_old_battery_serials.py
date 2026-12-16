import json
import os
import sys
import time
from urllib.parse import unquote, urlparse

import pymysql
from pymysql.constants import FIELD_TYPE
from pymysql.converters import conversions

OLD_URL = os.environ.get("OLD_DATABASE_URL")
NEW_URL = os.environ.get("NEW_DATABASE_URL") or os.environ.get("DATABASE_URL")
BATCH = int(os.environ.get("BATCH", "5000"))
DRY_RUN = "--dry-run" in sys.argv
PROGRESS_FILE = ".merge-progress.json"

COLUMNS = [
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
]

if not OLD_URL or not NEW_URL:
    sys.exit("Set OLD_DATABASE_URL and NEW_DATABASE_URL (or DATABASE_URL)")

conv = dict(conversions)
conv[FIELD_TYPE.DATETIME] = lambda value: value
conv[FIELD_TYPE.DATE] = lambda value: value


def connect(url):
    u = urlparse(url)
    return pymysql.connect(
        host=u.hostname,
        port=u.port or 3306,
        user=unquote(u.username or ""),
        password=unquote(u.password or ""),
        database=u.path.lstrip("/"),
        charset="utf8mb4",
        conv=conv,
        cursorclass=pymysql.cursors.DictCursor,
        autocommit=False,
    )


old_db = connect(OLD_URL)
new_db = connect(NEW_URL)
old_cur = old_db.cursor()
new_cur = new_db.cursor()

new_cur.execute("SELECT COALESCE(MAX(id), 0) AS max_id FROM barcode")
offset = int(new_cur.fetchone()["max_id"])
old_cur.execute("SELECT COUNT(*) AS rows_count, COALESCE(MAX(id), 0) AS max_id FROM barcode")
info = old_cur.fetchone()
old_rows = int(info["rows_count"])

last_id = 0
inserted = 0
skipped = 0
scanned = 0

if not DRY_RUN and os.path.exists(PROGRESS_FILE):
    with open(PROGRESS_FILE) as f:
        saved = json.load(f)
    offset = saved["offset"]
    last_id = saved["last_id"]
    inserted = saved["inserted"]
    skipped = saved["skipped"]
    scanned = saved["scanned"]
    print(f"Resuming after old id {last_id} ({inserted} inserted so far)")

print(
    f"Old rows: {old_rows}, old max id: {info['max_id']}, id offset: {offset}"
    + (" (dry run)" if DRY_RUN else "")
)

insert_sql = f"INSERT INTO barcode ({', '.join(COLUMNS)}) VALUES ({', '.join(['%s'] * len(COLUMNS))})"
started = time.time()

while True:
    old_cur.execute(
        f"SELECT {', '.join(COLUMNS)} FROM barcode WHERE id > %s ORDER BY id LIMIT %s",
        (last_id, BATCH),
    )
    rows = old_cur.fetchall()
    if not rows:
        break

    serials = list({r["battery_serial_no"] for r in rows if r["battery_serial_no"]})
    existing = set()
    if serials:
        placeholders = ", ".join(["%s"] * len(serials))
        new_cur.execute(
            f"SELECT DISTINCT battery_serial_no FROM barcode WHERE battery_serial_no IN ({placeholders}) AND id <= %s",
            (*serials, offset),
        )
        existing = {r["battery_serial_no"] for r in new_cur.fetchall()}

    fresh = [r for r in rows if r["battery_serial_no"] and r["battery_serial_no"] not in existing]

    if not DRY_RUN and fresh:
        values = [
            tuple(r["id"] + offset if c == "id" else r[c] for c in COLUMNS) for r in fresh
        ]
        new_cur.executemany(insert_sql, values)
        new_db.commit()

    inserted += len(fresh)
    skipped += len(rows) - len(fresh)
    scanned += len(rows)
    last_id = int(rows[-1]["id"])

    if not DRY_RUN:
        with open(PROGRESS_FILE, "w") as f:
            json.dump(
                {
                    "offset": offset,
                    "last_id": last_id,
                    "inserted": inserted,
                    "skipped": skipped,
                    "scanned": scanned,
                },
                f,
            )

    pct = scanned / old_rows * 100 if old_rows else 100
    print(
        f"{pct:.1f}%  scanned {scanned}  {'would insert' if DRY_RUN else 'inserted'} {inserted}  skipped {skipped}  {int(time.time() - started)}s"
    )

print(f"Done. {'Would insert' if DRY_RUN else 'Inserted'} {inserted}, skipped {skipped}.")
if not DRY_RUN and os.path.exists(PROGRESS_FILE):
    os.remove(PROGRESS_FILE)

old_db.close()
new_db.close()
