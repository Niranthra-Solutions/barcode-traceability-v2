import { type NextRequest } from "next/server";
import { PassThrough, Readable } from "node:stream";
import { once } from "node:events";
import ExcelJS from "exceljs";
import {
  DETAIL_COLUMN_HEADERS,
  detailFilename,
  detailRowValues,
  iterateDetailRows,
  resolveDetailExport,
} from "@/server/export/detail-report";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_SHEET_ROWS = 1_000_000;
const COLUMN_WIDTHS = [22, 10, 24, 14, 16, 10, 10, 8, 20, 12];

export async function HEAD(req: NextRequest) {
  const resolved = await resolveDetailExport(req);
  if ("response" in resolved) return resolved.response;
  return new Response(null, { status: 200 });
}

export async function GET(req: NextRequest) {
  const resolved = await resolveDetailExport(req);
  if ("response" in resolved) return resolved.response;
  const { params } = resolved;

  const output = new PassThrough();

  void (async () => {
    const rows = iterateDetailRows(params);
    try {
      const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
        stream: output,
        useStyles: true,
        useSharedStrings: false,
      });

      let sheet: ExcelJS.Worksheet | null = null;
      let sheetNo = 0;
      let sheetRows = 0;

      const openSheet = () => {
        sheet?.commit();
        sheetNo++;
        sheet = workbook.addWorksheet(
          sheetNo === 1 ? "Barcode Data" : `Barcode Data ${sheetNo}`,
          { views: [{ state: "frozen", ySplit: 1 }] },
        );
        sheet.columns = COLUMN_WIDTHS.map((width) => ({ width }));
        const headerRow = sheet.addRow(DETAIL_COLUMN_HEADERS);
        headerRow.font = { bold: true };
        headerRow.commit();
        sheetRows = 0;
      };

      openSheet();

      for await (const batch of rows) {
        if (output.destroyed) return;

        for (const item of batch) {
          if (sheetRows >= MAX_SHEET_ROWS) openSheet();
          sheet!.addRow(detailRowValues(item)).commit();
          sheetRows++;
        }

        while (output.writableNeedDrain && !output.destroyed) {
          await once(output, "drain");
        }
      }

      sheet!.commit();
      await workbook.commit();
    } catch (e) {
      console.error(e);
      output.destroy(e as Error);
    } finally {
      await rows.return(undefined);
    }
  })();

  return new Response(Readable.toWeb(output) as ReadableStream, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${detailFilename(params.status, "xlsx")}"`,
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
