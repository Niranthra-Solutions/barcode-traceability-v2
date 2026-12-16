import { type NextRequest } from "next/server";
import { PassThrough, Readable } from "node:stream";
import { once } from "node:events";
import PDFDocument from "pdfkit";
import {
  DETAIL_COLUMN_HEADERS,
  detailFilename,
  detailRowValues,
  iterateDetailRows,
  resolveDetailExport,
} from "@/server/export/detail-report";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LOGO_URL =
  "https://xewnjhdnjxlaadjthrex.supabase.co/storage/v1/object/public/logos/Screenshot_2025-02-04_at_3.28.12_PM-removebg-preview.png";

const PAGE_WIDTH = 841.89;
const PAGE_HEIGHT = 595.28;
const MARGIN = 20;
const ROW_HEIGHT = 12;
const FONT_SIZE = 7;
const CHAR_WIDTH = 3.6;
const TABLE_TOP = 62;
const BOTTOM_LIMIT = PAGE_HEIGHT - 30;

const COLUMN_WIDTHS = [110, 45, 110, 85, 85, 45, 45, 45, 105, 65];
const TABLE_WIDTH = COLUMN_WIDTHS.reduce((sum, w) => sum + w, 0);
const TABLE_LEFT = (PAGE_WIDTH - TABLE_WIDTH) / 2;

let cachedLogo: Promise<Buffer | null> | null = null;
function getLogo() {
  cachedLogo ??= fetch(LOGO_URL, { signal: AbortSignal.timeout(4000) })
    .then(async (res) => (res.ok ? Buffer.from(await res.arrayBuffer()) : null))
    .catch(() => null);
  return cachedLogo;
}

function fit(value: string | number, width: number): string {
  const text = String(value);
  const max = Math.floor((width - 4) / CHAR_WIDTH);
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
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

  const title =
    params.status === 0
      ? "Periodic Production Error Detail Report"
      : "Periodic Production Detail Report";

  const filterLine = [
    `From: ${params.from}`,
    `To: ${params.to}`,
    params.lineno ? `Line No.: ${params.lineno}` : null,
    params.shift ? `Shift: ${params.shift}` : null,
  ]
    .filter(Boolean)
    .join("   |   ");

  const logo = await getLogo();
  const output = new PassThrough();

  void (async () => {
    const rows = iterateDetailRows(params);
    try {
      const doc = new PDFDocument({
        size: "A4",
        layout: "landscape",
        margins: { top: MARGIN, left: MARGIN, right: MARGIN, bottom: 0 },
        autoFirstPage: false,
        info: { Title: title },
      });
      doc.pipe(output);

      let pageNo = 0;
      let y = 0;
      let totalRows = 0;

      const newPage = () => {
        doc.addPage();
        pageNo++;

        if (logo) {
          try {
            doc.image(logo, MARGIN, 14, { fit: [56, 28] });
          } catch {}
        }

        doc
          .font("Helvetica-Bold")
          .fontSize(14)
          .fillColor("#000000")
          .text(title, MARGIN, 20, {
            width: PAGE_WIDTH - MARGIN * 2,
            align: "center",
            lineBreak: false,
          });
        doc
          .font("Helvetica")
          .fontSize(8)
          .text(`Generated: ${new Date().toLocaleString()}`, MARGIN, 24, {
            width: PAGE_WIDTH - MARGIN * 2,
            align: "right",
            lineBreak: false,
          });
        doc.fontSize(9).text(filterLine, MARGIN, 44, {
          width: PAGE_WIDTH - MARGIN * 2,
          align: "center",
          lineBreak: false,
        });
        doc
          .fontSize(FONT_SIZE)
          .text(`Page ${pageNo}`, MARGIN, PAGE_HEIGHT - 22, {
            width: PAGE_WIDTH - MARGIN * 2,
            align: "right",
            lineBreak: false,
          });

        y = TABLE_TOP;
        doc.rect(TABLE_LEFT, y, TABLE_WIDTH, ROW_HEIGHT + 2).fill("#282828");
        doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(FONT_SIZE);
        let x = TABLE_LEFT;
        DETAIL_COLUMN_HEADERS.forEach((header, i) => {
          doc.text(fit(header, COLUMN_WIDTHS[i]!), x + 2, y + 3, {
            lineBreak: false,
          });
          x += COLUMN_WIDTHS[i]!;
        });
        doc.fillColor("#000000").font("Helvetica").fontSize(FONT_SIZE);
        y += ROW_HEIGHT + 2;
      };

      newPage();

      for await (const batch of rows) {
        if (output.destroyed) return;

        for (const item of batch) {
          if (y + ROW_HEIGHT > BOTTOM_LIMIT) newPage();

          const values = detailRowValues(item);
          let x = TABLE_LEFT;
          for (let i = 0; i < values.length; i++) {
            doc.text(fit(values[i]!, COLUMN_WIDTHS[i]!), x + 2, y + 2, {
              lineBreak: false,
            });
            x += COLUMN_WIDTHS[i]!;
          }

          doc
            .moveTo(TABLE_LEFT, y + ROW_HEIGHT)
            .lineTo(TABLE_LEFT + TABLE_WIDTH, y + ROW_HEIGHT)
            .lineWidth(0.25)
            .strokeColor("#cccccc")
            .stroke();

          y += ROW_HEIGHT;
          totalRows++;
        }

        await new Promise((resolve) => setImmediate(resolve));
        while (output.writableNeedDrain && !output.destroyed) {
          await once(output, "drain");
        }
      }

      if (y + ROW_HEIGHT > BOTTOM_LIMIT) newPage();
      doc
        .font("Helvetica-Bold")
        .fontSize(8)
        .fillColor("#000000")
        .text(`Total rows: ${totalRows.toLocaleString()}`, TABLE_LEFT, y + 6, {
          lineBreak: false,
        });

      doc.end();
    } catch (e) {
      console.error(e);
      output.destroy(e as Error);
    } finally {
      await rows.return(undefined);
    }
  })();

  return new Response(Readable.toWeb(output) as ReadableStream, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${detailFilename(params.status, "pdf")}"`,
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
