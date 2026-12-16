/* eslint-disable @typescript-eslint/dot-notation */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-redundant-type-constituents */
import { z } from "zod";

import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { and, eq, type SQL } from "drizzle-orm";
import { barcode } from "@/server/db/schema";
import { type Db } from "@/server/db";
import {
  TEXT_COLUMNS,
  orderByFor,
  periodicSummaryRows,
  statusCounts,
  textCondition,
  type TextColumn,
} from "@/server/query";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

function exportTextConditions(values: Partial<Record<TextColumn, string>>) {
  return TEXT_COLUMNS.map((column) => textCondition(column, values[column])).filter(
    (c): c is SQL => Boolean(c),
  );
}

async function exportRows(
  db: Db,
  where: SQL | undefined,
  sort: string,
) {
  const [data, counts] = await Promise.all([
    db
      .select()
      .from(barcode)
      .where(where)
      .orderBy(...orderByFor(sort)),
    statusCounts(db, where),
  ]);
  return { data, total: counts.total, actual: counts.actual, error: counts.error };
}

const LOGO_URL =
  "https://xewnjhdnjxlaadjthrex.supabase.co/storage/v1/object/public/logos/Screenshot_2025-02-04_at_3.28.12_PM-removebg-preview.png";

// The logo is fetched once per server process and cached in memory — every
// PDF export after the first one reuses the same base64 string instead of
// re-fetching the image over the network, which would otherwise add
// latency to every single export.
let cachedLogoBase64: Promise<string | null> | null = null;
async function getLogoBase64(): Promise<string | null> {
  if (!cachedLogoBase64) {
    cachedLogoBase64 = fetch(LOGO_URL)
      .then(async (res) => {
        if (!res.ok) return null;
        const buffer = await res.arrayBuffer();
        return Buffer.from(buffer).toString("base64");
      })
      .catch(() => null);
  }
  return cachedLogoBase64;
}

/**
 * Draws a consistent report header — logo top-left, title, a "generated at"
 * timestamp, and a line summarizing whatever filters were applied — then
 * returns the Y position the data table should start at, so the table
 * never overlaps the header no matter how many filter lines it has.
 */
async function drawPdfHeader(
  doc: jsPDF,
  opts: {
    title: string;
    filters?: Record<string, string | number | undefined | null>;
    totalLabel?: string;
  },
): Promise<number> {
  const pageWidth = doc.internal.pageSize.getWidth();
  const logoBase64 = await getLogoBase64();

  const logoWidth = 28;
  const logoHeight = 14;
  const margin = 10;

  if (logoBase64) {
    try {
      doc.addImage(
        `data:image/png;base64,${logoBase64}`,
        "PNG",
        margin,
        8,
        logoWidth,
        logoHeight,
      );
    } catch {
      // A malformed/unreachable logo should never break the export itself.
    }
  }

  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(opts.title, pageWidth / 2, 14, { align: "center" });

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text(
    `Generated: ${new Date().toLocaleString()}`,
    pageWidth - margin,
    10,
    { align: "right" },
  );

  let y = 22;

  const filterEntries = Object.entries(opts.filters ?? {}).filter(
    ([, v]) => v !== undefined && v !== null && v !== "",
  );
  if (filterEntries.length > 0) {
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    const filterLine = filterEntries
      .map(([k, v]) => `${k}: ${v}`)
      .join("   |   ");
    doc.text(filterLine, pageWidth / 2, y, { align: "center" });
    y += 6;
  }

  if (opts.totalLabel) {
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text(opts.totalLabel, pageWidth / 2, y, { align: "center" });
    y += 6;
  }

  doc.setDrawColor(200);
  doc.line(margin, y, pageWidth - margin, y);

  return y + 4;
}

export const exportRouter = createTRPCRouter({
  exportBatterySerialNoReportExcel: publicProcedure
    .input(
      z.object({
        sort: z.string().default("entrytime.desc"),
        battery_serial_no: z.string().optional(),
        barcode: z.string().optional(),
        serial_no: z.string().optional(),
        productcode: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const {
          sort,
          battery_serial_no,
          barcode: barcodeValue,
          serial_no,
          productcode,
        } = input;

        if (!battery_serial_no) {
          return { data: [], pageCount: 1, actual: 0, total: 0, error: 0 };
        }
        const where = and(
          eq(barcode.battery_serial_no, battery_serial_no),
          ...exportTextConditions({ barcode: barcodeValue, serial_no, productcode }),
        );
        const { data, total, actual, error } = await exportRows(ctx.db, where, sort);
        const wb = XLSX.utils.book_new();
        const wsData = [
          ["Battery Serial No. Report"], // Title
          [
            "Total Count",
            total,
            "",
            "Actual Count",
            actual,
            "",
            "Error Count",
            error,
          ],
          [],
          [
            "Battery Serial No.",
            "Line no.",
            "Fromation Process No.",
            "Serial No.",
            "Product Code",
            "Shift",
            "Week",
            "Year",
            "EntryTime",
            "Status",
          ], // Replace "Other Fields" with your actual field names
          ...data.map((item) => [
            item.battery_serial_no,
            item.lineno,
            item.barcode,
            item.serial_no,
            item.productcode,
            item.shift,
            item.week,
            item.year,
            item.entrytime,
            item.status === 1 ? "Actual" : "Error",
          ]), // Adjust this line to map your actual fields
        ];

        const ws = XLSX.utils.aoa_to_sheet(wsData);

        // Merge cells for the title
        ws["!merges"] = [
          { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } }, // Merge first row across 10 columns
        ];

        // Style the title to be bold and centered
        ws["A1"].s = {
          font: { bold: true, sz: 14 },
          alignment: { horizontal: "center" },
        };

        XLSX.utils.book_append_sheet(wb, ws, "Barcode Data");

        // Generate a binary string representation of the workbook
        const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });

        const buffer = Buffer.from(wbout);

        return { blob: buffer.toString("base64") };
      } catch (e) {
        console.log(e);
        return { data: [], pageCount: 1, actual: 0, total: 0, error: 0 };
      }
    }),

  exportBatterySerialNoReportPdf: publicProcedure
    .input(
      z.object({
        sort: z.string().default("entrytime.desc"),
        battery_serial_no: z.string().optional(),
        barcode: z.string().optional(),
        serial_no: z.string().optional(),
        productcode: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const {
          sort,
          battery_serial_no,
          barcode: barcodeValue,
          serial_no,
          productcode,
        } = input;

        if (!battery_serial_no) {
          return { data: [], pageCount: 1, actual: 0, total: 0, error: 0 };
        }
        const where = and(
          eq(barcode.battery_serial_no, battery_serial_no),
          ...exportTextConditions({ barcode: barcodeValue, serial_no, productcode }),
        );
        const { data, total, actual, error } = await exportRows(ctx.db, where, sort);
        const doc = new jsPDF({ orientation: "landscape" });

        const tableStartY = await drawPdfHeader(doc, {
          title: "Battery Serial No. Report",
          filters: {
            "Battery Serial No.": battery_serial_no,
            Barcode: barcodeValue,
            "Serial No.": serial_no,
            "Product Code": productcode,
          },
          totalLabel: `Total: ${total.toLocaleString()}   |   Actual: ${actual.toLocaleString()}   |   Error: ${error.toLocaleString()}`,
        });

        // Table Header
        const headers = [
          [
            "Battery Serial No.",
            "Line no.",
            "Formation Process No.",
            "Serial No.",
            "Product Code",
            "Shift",
            "Week",
            "Year",
            "EntryTime",
            "Status",
          ],
        ];

        // Table Data
        const tableData: any = data.map((item) => [
          item.battery_serial_no,
          item.lineno,
          item.barcode,
          item.serial_no,
          item.productcode,
          item.shift,
          item.week,
          item.year,
          item.entrytime.toISOString().replace("T", " "),
          item.status === 1 ? "Actual" : "Error",
        ]);

        // Explicit column widths (summing to well within the landscape
        // page width) so long values wrap instead of overlapping
        // neighboring columns or running off the page.
        autoTable(doc, {
          startY: tableStartY,
          head: headers,
          body: tableData,
          margin: { left: 10, right: 10 },
          styles: { fontSize: 7, cellPadding: 1.5, overflow: "linebreak" },
          headStyles: { fillColor: [40, 40, 40], fontSize: 7.5 },
          columnStyles: {
            0: { cellWidth: 32 },
            1: { cellWidth: 18 },
            2: { cellWidth: 32 },
            3: { cellWidth: 25 },
            4: { cellWidth: 25 },
            5: { cellWidth: 18 },
            6: { cellWidth: 25 },
            7: { cellWidth: 16 },
            8: { cellWidth: 32 },
            9: { cellWidth: 18 },
          },
          didDrawPage: () => {
            const pageCount = (doc as any).internal.getNumberOfPages();
            doc.setFontSize(7);
            doc.text(
              `Page ${doc.internal.pages.length - 1} of ${pageCount}`,
              doc.internal.pageSize.getWidth() - 20,
              doc.internal.pageSize.getHeight() - 6,
            );
          },
        });

        // Generate base64 string
        const base64String = doc.output("datauristring").split(",")[1];

        return { blob: base64String };
      } catch (e) {
        console.log(e);
        return { data: [], pageCount: 1, actual: 0, total: 0, error: 0 };
      }
    }),

  exportBatteryFormationProcessNoReportExcel: publicProcedure
    .input(
      z.object({
        sort: z.string().default("entrytime.desc"),
        battery_serial_no: z.string().optional(),
        barcode: z.string().optional(),
        serial_no: z.string().optional(),
        productcode: z.string().optional(),
        created_at: z.string().optional(),
        shift: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const {
          sort,
          battery_serial_no,
          barcode: barcodeValue,
          serial_no,
          productcode,
          created_at,
          shift,
        } = input;

        if (!barcodeValue) {
          return { data: [], pageCount: 1, actual: 0, total: 0, error: 0 };
        }
        const where = and(
          eq(barcode.barcode, barcodeValue),
          ...exportTextConditions({ battery_serial_no }),
          productcode ? eq(barcode.productcode, productcode) : undefined,
          serial_no ? eq(barcode.serial_no, serial_no) : undefined,
          created_at ? eq(barcode.created_at, new Date(created_at)) : undefined,
          shift ? eq(barcode.shift, shift) : undefined,
        );
        const { data, total, actual, error } = await exportRows(ctx.db, where, sort);
        const wb = XLSX.utils.book_new();
        const wsData = [
          ["Battery Formation Process No. Report"], // Title
          [
            "Total Count",
            total,
            "",
            "Actual Count",
            actual,
            "",
            "Error Count",
            error,
          ],
          [],
          [
            "Battery Serial No.",
            "Line no.",
            "Fromation Process No.",
            "Serial No.",
            "Product Code",
            "Shift",
            "Week",
            "Year",
            "EntryTime",
            "Status",
          ], // Replace "Other Fields" with your actual field names
          ...data.map((item) => [
            item.battery_serial_no,
            item.lineno,
            item.barcode,
            item.serial_no,
            item.productcode,
            item.shift,
            item.week,
            item.year,
            item.entrytime,
            item.status === 1 ? "Actual" : "Error",
          ]), // Adjust this line to map your actual fields
        ];

        const ws = XLSX.utils.aoa_to_sheet(wsData);

        // Merge cells for the title
        ws["!merges"] = [
          { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } }, // Merge first row across 10 columns
        ];

        // Style the title to be bold and centered
        ws["A1"].s = {
          font: { bold: true, sz: 14 },
          alignment: { horizontal: "center" },
        };

        XLSX.utils.book_append_sheet(wb, ws, "Barcode Data");

        // Generate a binary string representation of the workbook
        const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });

        // Trigger a download of the Excel file

        const buffer = Buffer.from(wbout);

        return { blob: buffer.toString("base64") };
      } catch (e) {
        console.log(e);
        return { data: [], pageCount: 1, actual: 0, total: 0, error: 0 };
      }
    }),
  exportBatteryFormationProcessNoReportPdf: publicProcedure
    .input(
      z.object({
        sort: z.string().default("entrytime.desc"),
        battery_serial_no: z.string().optional(),
        barcode: z.string().optional(),
        serial_no: z.string().optional(),
        productcode: z.string().optional(),
        created_at: z.string().optional(),
        shift: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const {
          sort,
          battery_serial_no,
          barcode: barcodeValue,
          serial_no,
          productcode,
          created_at,
          shift,
        } = input;

        if (!barcodeValue) {
          return { data: [], pageCount: 1, actual: 0, total: 0, error: 0 };
        }
        const where = and(
          eq(barcode.barcode, barcodeValue),
          ...exportTextConditions({ battery_serial_no }),
          productcode ? eq(barcode.productcode, productcode) : undefined,
          serial_no ? eq(barcode.serial_no, serial_no) : undefined,
          created_at ? eq(barcode.created_at, new Date(created_at)) : undefined,
          shift ? eq(barcode.shift, shift) : undefined,
        );
        const { data, total, actual, error } = await exportRows(ctx.db, where, sort);
        const doc = new jsPDF({ orientation: "landscape" });

        const tableStartY = await drawPdfHeader(doc, {
          title: "Battery Formation Process No. Report",
          filters: {
            "Formation Process No.": barcodeValue,
            "Battery Serial No.": battery_serial_no,
            "Serial No.": serial_no,
            "Product Code": productcode,
            Shift: shift,
            "Created At": created_at,
          },
          totalLabel: `Total: ${total.toLocaleString()}   |   Actual: ${actual.toLocaleString()}   |   Error: ${error.toLocaleString()}`,
        });

        // Table Header
        const headers = [
          [
            "Battery Serial No.",
            "Line no.",
            "Formation Process No.",
            "Serial No.",
            "Product Code",
            "Shift",
            "Week",
            "Year",
            "EntryTime",
            "Status",
          ],
        ];

        // Table Data
        const tableData: any = data.map((item) => [
          item.battery_serial_no,
          item.lineno,
          item.barcode,
          item.serial_no,
          item.productcode,
          item.shift,
          item.week,
          item.year,
          item.entrytime.toISOString().replace("T", " "),
          item.status === 1 ? "Actual" : "Error",
        ]);

        autoTable(doc, {
          startY: tableStartY,
          head: headers,
          body: tableData,
          margin: { left: 10, right: 10 },
          styles: { fontSize: 7, cellPadding: 1.5, overflow: "linebreak" },
          headStyles: { fillColor: [40, 40, 40], fontSize: 7.5 },
          columnStyles: {
            0: { cellWidth: 32 },
            1: { cellWidth: 18 },
            2: { cellWidth: 32 },
            3: { cellWidth: 25 },
            4: { cellWidth: 25 },
            5: { cellWidth: 18 },
            6: { cellWidth: 25 },
            7: { cellWidth: 16 },
            8: { cellWidth: 32 },
            9: { cellWidth: 18 },
          },
          didDrawPage: () => {
            const pageCount = (doc as any).internal.getNumberOfPages();
            doc.setFontSize(7);
            doc.text(
              `Page ${doc.internal.pages.length - 1} of ${pageCount}`,
              doc.internal.pageSize.getWidth() - 20,
              doc.internal.pageSize.getHeight() - 6,
            );
          },
        });

        // Generate base64 string
        const base64String = doc.output("datauristring").split(",")[1];

        return { blob: base64String };
      } catch (e) {
        console.log(e);
        return { data: [], pageCount: 1, actual: 0, total: 0, error: 0 };
      }
    }),

  exportPeriodicProductionReportExcel: publicProcedure
    .input(
      z.object({
        sort: z.string().default("entrytime.desc"),
        from: z.string().optional(),
        to: z.string().optional(),
        lineno: z.string().optional(),
        shift: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const { from, to, lineno, shift } = input;

        if (!from) {
          return { blob: null };
        }

        if (!to) {
          return { blob: null };
        }

        const data = await periodicSummaryRows(ctx.db, { from, to, lineno, shift, status: 1 });

        const wb = XLSX.utils.book_new();
        const wsData = [
          ["Periodical Production Summary Report"], // Title

          [],
          ["Total No. of Production", "Shift", "Line No.", "Date"], // Replace "Other Fields" with your actual field names
          ...data.map((i) => [i.total, i.shift, i.lineno, i.created_at]),
          // Adjust this line to map your actual fields
        ];

        const ws = XLSX.utils.aoa_to_sheet(wsData);

        // Merge cells for the title
        ws["!merges"] = [
          { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } }, // Merge first row across 10 columns
        ];

        // Style the title to be bold and centered
        ws["A1"].s = {
          font: { bold: true, sz: 14 },
          alignment: { horizontal: "center" },
        };

        XLSX.utils.book_append_sheet(wb, ws, "Barcode Data");

        // Generate a binary string representation of the workbook
        const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });

        // Trigger a download of the Excel file

        const buffer = Buffer.from(wbout);

        return { blob: buffer.toString("base64") };
      } catch (e) {
        console.log(e);
        return { data: [], pageCount: 1, actual: 0, total: 0, error: 0 };
      }
    }),

  exportPeriodicProductionReportPdf: publicProcedure
    .input(
      z.object({
        sort: z.string().default("entrytime.desc"),
        from: z.string().optional(),
        to: z.string().optional(),
        lineno: z.string().optional(),
        shift: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const { from, to, lineno, shift } = input;

        if (!from) {
          return { blob: null };
        }

        if (!to) {
          return { blob: null };
        }

        const data = await periodicSummaryRows(ctx.db, { from, to, lineno, shift, status: 1 });

        const doc = new jsPDF();

        const tableStartY = await drawPdfHeader(doc, {
          title: "Periodic Production Summary Report",
          filters: { From: from, To: to, "Line No.": lineno, Shift: shift },
          totalLabel: `${data.length.toLocaleString()} groups`,
        });

        const headers = [
          ["Total No. of Production", "Shift", "Line No.", "Date"],
        ];

        const tableData = data.map((i) => [
          i.total,
          i.shift,
          i.lineno,
          i.created_at,
        ]);

        autoTable(doc, {
          startY: tableStartY,
          head: headers,
          body: tableData,
          margin: { left: 10, right: 10 },
          styles: { fontSize: 8, cellPadding: 2, overflow: "linebreak" },
          headStyles: { fillColor: [40, 40, 40] },
        });

        const base64String = doc.output("datauristring").split(",")[1];

        return { blob: base64String };
      } catch (e) {
        console.log(e);
        return { data: [], pageCount: 1, actual: 0, total: 0, error: 0 };
      }
    }),

  exportPeriodicProductionErrorReportExcel: publicProcedure
    .input(
      z.object({
        sort: z.string().default("entrytime.desc"),
        from: z.string().optional(),
        to: z.string().optional(),
        lineno: z.string().optional(),
        shift: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const { from, to, lineno, shift } = input;

        if (!from) {
          return { blob: null };
        }

        if (!to) {
          return { blob: null };
        }

        const data = await periodicSummaryRows(ctx.db, { from, to, lineno, shift, status: 0 });

        const wb = XLSX.utils.book_new();
        const wsData = [
          ["Periodical Production  Error Summary Report"], // Title

          [],
          ["Total No. of Production", "Shift", "Line No.", "Date"], // Replace "Other Fields" with your actual field names
          ...data.map((i) => [i.total, i.shift, i.lineno, i.created_at]),
          // Adjust this line to map your actual fields
        ];

        const ws = XLSX.utils.aoa_to_sheet(wsData);

        // Merge cells for the title
        ws["!merges"] = [
          { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } }, // Merge first row across 10 columns
        ];

        // Style the title to be bold and centered
        ws["A1"].s = {
          font: { bold: true, sz: 14 },
          alignment: { horizontal: "center" },
        };

        XLSX.utils.book_append_sheet(wb, ws, "Barcode Data");

        // Generate a binary string representation of the workbook
        const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });

        // Trigger a download of the Excel file

        const buffer = Buffer.from(wbout);

        return { blob: buffer.toString("base64") };
      } catch (e) {
        console.log(e);
        return { data: [], pageCount: 1, actual: 0, total: 0, error: 0 };
      }
    }),

  exportPeriodicProductionErrorReportPdf: publicProcedure
    .input(
      z.object({
        sort: z.string().default("entrytime.desc"),
        from: z.string().optional(),
        to: z.string().optional(),
        lineno: z.string().optional(),
        shift: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const { from, to, lineno, shift } = input;

        if (!from) {
          return { blob: null };
        }

        if (!to) {
          return { blob: null };
        }

        const data = await periodicSummaryRows(ctx.db, { from, to, lineno, shift, status: 0 });

        const doc = new jsPDF();

        const tableStartY = await drawPdfHeader(doc, {
          title: "Periodic Production Error Summary Report",
          filters: { From: from, To: to, "Line No.": lineno, Shift: shift },
          totalLabel: `${data.length.toLocaleString()} groups`,
        });

        const headers = [
          ["Total No. of Production", "Shift", "Line No.", "Date"],
        ];

        const tableData = data.map((i) => [
          i.total,
          i.shift,
          i.lineno,
          i.created_at,
        ]);

        autoTable(doc, {
          startY: tableStartY,
          head: headers,
          body: tableData,
          margin: { left: 10, right: 10 },
          styles: { fontSize: 8, cellPadding: 2, overflow: "linebreak" },
          headStyles: { fillColor: [40, 40, 40] },
        });

        const base64String = doc.output("datauristring").split(",")[1];

        return { blob: base64String };
      } catch (e) {
        console.log(e);
        return { data: [], pageCount: 1, actual: 0, total: 0, error: 0 };
      }
    }),




});
