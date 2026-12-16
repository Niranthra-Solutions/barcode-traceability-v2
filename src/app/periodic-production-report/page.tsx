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
import { BatteryFormationNoForm } from "../_components/forms/battery-formation-no-report-form";
import { BatteryFormationNoReportTable } from "../_components/tables/battery-formation-no-report-tabel";
import { PeriodicProductionTableForm } from "../_components/forms/periodic-production-tabel-form";
import { getServerSession } from 'next-auth';
import { authOptions } from "@/server/auth";

export interface IndexPageProps {
  searchParams: SearchParams;
}


export default async function PeriodicProductionTableReport({
  searchParams,
}: IndexPageProps) {
  const { page, sort, per_page, from, to } = searchParams;



  return (
    <Layout >
      <div className="px-10 pb-5 pt-3 text-center font-bold uppercase text-black dark:text-white">
        Periodical Production Report
      </div>
      <PeriodicProductionTableForm />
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
        {/* 
        {barcode && (
          <BatteryFormationNoReportTable
            data={batterySerialNoReport.data}
            pageCount={batterySerialNoReport.pageCount}
            total={batterySerialNoReport.total}
            error={batterySerialNoReport.error}
            actual={batterySerialNoReport.actual}
          />
        )} */}
      </React.Suspense>
    </Layout>
  );
}
