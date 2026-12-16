/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-argument */

import { Layout } from "../_components/layout";

import * as React from "react";
import type { SearchParams } from "@/types";

import { api } from "@/trpc/server";
import { DataTableSkeleton } from "@/components/data-table/skeleton";
import { ProductCodeTabel } from "../_components/tables/product-code-table";
import { BatterySerialNoReportTable } from "../_components/tables/battery-serial-no-report-table";
import { BatterySerialNoForm } from "../_components/forms/battery-serial-no-form";
import { getServerSession } from 'next-auth';
import { authOptions } from "@/server/auth";

export interface IndexPageProps {
  searchParams: SearchParams;
}



export default async function BatterySerialNoReport({
  searchParams,
}: IndexPageProps) {
  const {
    page,
    sort,
    per_page,
    battery_serial_no,
    barcode,
    serial_no,
    productcode,
  } = searchParams;

  console.log("params",searchParams)

  const batterySerialNoReport = await api.barcode
    .getBatterySerialNoReport({
      page: page ? Number(page) : 1,
      sort: sort ? String(sort) : "created_at.desc",
      per_page: per_page ? Number(per_page) : 50,
      barcode: barcode as string,
      battery_serial_no: battery_serial_no as string,
      productcode: productcode as string,
      serial_no: serial_no as string,
    })
    .then((a) => a);

  return (
    <Layout >
      <div className="px-10 pb-5 pt-3 text-center font-bold uppercase text-black dark:text-white">
        Battery Serial No. Report
      </div>
      <BatterySerialNoForm />
      <React.Suspense
        fallback={
          <DataTableSkeleton
            columnCount={5}
            searchableColumnCount={1}
            filterableColumnCount={2}
            cellWidths={["10rem", "20rem", "12rem", "12rem", "8rem"]}
            shrinkZero
          />
        }
      >
        {/**
         * Passing promises and consuming them using React.use for triggering the suspense fallback.
         * @see https://react.dev/reference/react/use
         */}

        {battery_serial_no && (
          <BatterySerialNoReportTable
            data={batterySerialNoReport.data}
            pageCount={batterySerialNoReport.pageCount}
            total={batterySerialNoReport.total}
            error={batterySerialNoReport.error}
            actual={batterySerialNoReport.actual}
            params = {{
              sort,
              battery_serial_no,
              barcode,
              serial_no,
              productcode
            }}
          />
        )}
      </React.Suspense>
    </Layout>
  );
}
