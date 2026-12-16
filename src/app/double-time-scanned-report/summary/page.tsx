/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-argument */

import { Layout } from "../../_components/layout";

import * as React from "react";
import { redirect } from "next/navigation";
import type { SearchParams } from "@/types";

import { api } from "@/trpc/server";
import { DataTableSkeleton } from "@/components/data-table/skeleton";
import { PeriodicProductionTableForm } from "../../_components/forms/periodic-production-tabel-form";
import { PeriodicProductionSummaryErrorReportTabel } from "@/app/_components/tables/peridoic-production-error-summary-tabel";
import { getServerSession } from 'next-auth';
import { authOptions } from "@/server/auth";

export interface IndexPageProps {
  searchParams: SearchParams;
}



async function ErrorSummaryReportContent({ searchParams }: IndexPageProps) {
  const { page, sort, per_page, from, to, shift, lineno } = searchParams;

  const periodicProductionReport = await api.barcode
    .getPeriodicProductionErrorSummaryReport({
      from: from as string,
      to: to as string,
      page: page ? Number(page) : 1,
      sort: sort ? String(sort) : "created_at.desc",
      per_page: per_page ? Number(per_page) : 50,
      shift: shift as string,
      lineno: lineno as string,
    })
    .then((a) => a)
    .catch((error) => {
      if (error.code === "UNAUTHORIZED") {
        redirect("/auth/login");
      }
      throw error;
    });

  return (
    <PeriodicProductionSummaryErrorReportTabel
      data={periodicProductionReport.data}
      pageCount={periodicProductionReport.pageCount}
    />
  );
}

export default function PeriodicProductionErrorSummaryReport({ searchParams }: IndexPageProps) {
  const { from, to } = searchParams;

  return (
    <Layout >
      <div className="pb-5 pt-3 text-black text-center dark:text-white px-10 uppercase font-bold">
        Periodical Production Error Summary Report
      </div>
      <PeriodicProductionTableForm />
      {from && to && (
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
          <ErrorSummaryReportContent searchParams={searchParams} />
        </React.Suspense>
      )}
    </Layout>
  );
}
