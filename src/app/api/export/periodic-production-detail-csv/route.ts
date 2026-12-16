import { type NextRequest } from "next/server";
import {
  DETAIL_COLUMN_HEADERS,
  detailFilename,
  detailRowValues,
  iterateDetailRows,
  resolveDetailExport,
} from "@/server/export/detail-report";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export async function HEAD(req: NextRequest) {
  const resolved = await resolveDetailExport(req);
  if ("response" in resolved) return resolved.response;
  return new Response(null, { status: 200 });
}

export async function GET(req: NextRequest) {
  const resolved = await resolveDetailExport(req);
  if ("response" in resolved) return resolved.response;
  const { params } = resolved;

  const encoder = new TextEncoder();
  const rows = iterateDetailRows(params);

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(
        encoder.encode(`﻿${DETAIL_COLUMN_HEADERS.map(csvCell).join(",")}\r\n`),
      );
    },
    async pull(controller) {
      try {
        const { value, done } = await rows.next();
        if (done) {
          controller.close();
          return;
        }
        let chunk = "";
        for (const item of value) {
          chunk += `${detailRowValues(item).map(csvCell).join(",")}\r\n`;
        }
        controller.enqueue(encoder.encode(chunk));
      } catch (e) {
        console.error(e);
        controller.error(e);
      }
    },
    async cancel() {
      await rows.return(undefined);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${detailFilename(params.status, "csv")}"`,
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
