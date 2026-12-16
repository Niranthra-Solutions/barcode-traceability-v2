/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-argument */

import { Layout } from "./_components/layout";

import * as React from "react";
import type { SearchParams } from "@/types";

import { api } from "@/trpc/server";
import { DataTableSkeleton } from "@/components/data-table/skeleton";
import { ProductCodeTabel } from "./_components/tables/product-code-table";
import { ProductionReportTabel } from "./_components/tables/production-report-table";
import { redirect } from "next/navigation";
import { toast } from "@/components/ui/use-toast";
import { getServerSession } from 'next-auth';
import { authOptions } from "@/server/auth";

export interface IndexPageProps {
  searchParams: SearchParams;
}


async function ProductionReportContent({ searchParams }: IndexPageProps) {
  const {
    page,
    sort,
    per_page,
    battery_serial_no,
    barcode,
    serial_no,
    year,
    shift,
    lineno,
    productcode,
    status,
  } = searchParams;
  const productionReport = await api.barcode
    .getTotalProductionReport({
      page: page ? Number(page) : 1,
      sort: sort ? String(sort) : "entrytime.desc",
      per_page: per_page ? Number(per_page) : 50,
      barcode: barcode as string,
      battery_serial_no: battery_serial_no as string,
      shift: shift as string,
      year: year as string,
      lineno: lineno as string,
      productcode: productcode as string,
      serial_no: serial_no as string,
      status: status as string,
    })
    .then((a) => a)
    .catch((error) => {
      if (error.code === "UNAUTHORIZED") {
        redirect("/auth/login");
      }
    });

  return productionReport ? (
    <>
      {productionReport.searchNote ? (
        <div className="px-10 pb-2 text-center text-xs text-muted-foreground">
          {productionReport.searchNote}
        </div>
      ) : null}
      <ProductionReportTabel
        data={productionReport.data}
        pageCount={productionReport.pageCount}
      />
    </>
  ) : null;
}

export default function Dashboard({ searchParams }: IndexPageProps) {
  return (
    <Layout >
      <div className="px-10 pb-5 pt-3 text-center font-bold uppercase text-black dark:text-white">
        Production Report
      </div>
      <React.Suspense
        key={JSON.stringify(searchParams)}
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
        <ProductionReportContent searchParams={searchParams} />
      </React.Suspense>
    </Layout>
  );
}
